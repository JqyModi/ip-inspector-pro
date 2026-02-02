import { NextResponse } from 'next/server';

// 1. 简易内存限流器
const rateLimitMap = new Map();
const LIMIT = 20;
const WINDOW = 60 * 60 * 1000;

// 2. 结果缓存器 (TTL: 10分钟)
const cacheMap = new Map();
const CACHE_TTL = 10 * 60 * 1000;

function checkRateLimit(ip: string) {
    const now = Date.now();
    const userData = rateLimitMap.get(ip) || { count: 0, resetTime: now + WINDOW };
    if (now > userData.resetTime) {
        userData.count = 1;
        userData.resetTime = now + WINDOW;
    } else {
        userData.count++;
    }
    rateLimitMap.set(ip, userData);
    return userData.count <= LIMIT;
}

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const queryIp = searchParams.get('ip');

    // 获取访客原始 IP
    const forwarded = request.headers.get('x-forwarded-for');
    let clientIp = request.headers.get('x-real-ip') || forwarded?.split(',')[0] || '';

    // 开发环境回退
    if (!clientIp || clientIp === '::1' || clientIp === '127.0.0.1' || clientIp.startsWith('192.168.')) {
        try {
            const publicIpRes = await fetch('https://api.ipify.org?format=json');
            const publicIpData = await publicIpRes.json();
            clientIp = publicIpData.ip;
        } catch {
            clientIp = '8.8.8.8';
        }
    }

    // 执行限流
    if (!checkRateLimit(clientIp)) {
        return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
    }

    const targetIp = queryIp || clientIp;

    // 格式校验
    if (queryIp && !/^(?:[0-9]{1,3}\.){3}[0-9]{1,3}$/.test(queryIp) && !queryIp.includes(':')) {
        return NextResponse.json({ error: 'Invalid IP format' }, { status: 400 });
    }

    // 检查缓存
    const cached = cacheMap.get(targetIp);
    if (cached && (Date.now() - cached.timestamp < CACHE_TTL)) {
        return NextResponse.json({ ...cached.data, _cached: true });
    }

    try {
        // 并行请求情报源，使用超时控制或容错处理
        const fetchWithTimeout = (url: string, options: any = {}) =>
            Promise.race([
                fetch(url, options).then(res => res.json()),
                new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 5000))
            ]);

        const results = await Promise.allSettled([
            // 0. IPInfo
            fetchWithTimeout(`https://ipinfo.io/${targetIp}/json?token=${process.env.IPINFO_TOKEN}`),
            // 1. IPQS
            fetchWithTimeout(`https://www.ipqualityscore.com/api/json/ip/${process.env.IPQS_API_KEY}/${targetIp}`),
            // 2. AbuseIPDB
            fetchWithTimeout(`https://api.abuseipdb.com/api/v2/check?ipAddress=${targetIp}`, {
                headers: { 'Key': process.env.ABUSEIPDB_API_KEY || '', 'Accept': 'application/json' }
            }),
            // 3. Scamalytics
            fetchWithTimeout(`https://api11.scamalytics.com/scamalytics-api/${process.env.SCAMALYTICS_API_KEY}/?ip=${targetIp}`).then(data => {
                if (data.status === 'ok') return data;
                throw new Error('Scamalytics Error');
            }).catch(() => ({ error: true }))
        ]);

        const ipinfo = results[0].status === 'fulfilled' ? results[0].value : { error: true };
        const ipqs = results[1].status === 'fulfilled' ? results[1].value : { error: true };
        const abuse = results[2].status === 'fulfilled' ? results[2].value : { error: true };
        const scam = results[3].status === 'fulfilled' ? results[3].value : { error: true };

        const tags = [];
        if (ipqs.proxy || scam.proxy === 'yes') tags.push('Proxy Detected');
        if (ipqs.vpn || scam.vpn === 'yes') tags.push('VPN');
        if (ipqs.tor || scam.tor === 'yes') tags.push('Tor Node');
        if (ipqs.is_crawler) tags.push('Crawler');

        // 增强型连接类型检测
        const ispName = (scam.operator || ipinfo.org || ipinfo.isp || '').toLowerCase();
        const hostingKeywords = ['hosting', 'datacenter', 'cloud', 'cloudflare', 'akamai', 'google llc', 'amazon', 'microsoft', 'cdn', 'vultr', 'digitalocean'];

        let connectionType = scam.connection_type || 'unknown';
        if (connectionType === 'unknown' || connectionType === 'residential') {
            const isHostingKeyword = hostingKeywords.some(k => ispName.includes(k));
            if (isHostingKeyword || ipinfo.hosting || ipqs.active_hosting) {
                connectionType = 'hosting';
            } else if (ipqs.mobile) {
                connectionType = 'cellular';
            } else {
                connectionType = 'residential';
            }
        }

        if (connectionType === 'hosting') tags.push('Datacenter');
        if (connectionType === 'cellular') tags.push('Mobile Network');
        if (connectionType === 'business') tags.push('Enterprise');
        if (connectionType === 'university') tags.push('Education');
        if (connectionType === 'residential' && !ipqs.proxy) tags.push('Residential');

        // 综合评分算法优化：采用权重与阈值组合
        let ipqsScore = ipqs.fraud_score || 0;
        let abuseScore = abuse.data?.abuseConfidenceScore || 0;
        let scamScore = typeof scam.score === 'number' ? scam.score : 0;

        const finalFraudScore = Math.max(
            scamScore,
            ipqsScore * 0.8 + abuseScore * 0.2
        );

        let status = 'Safe';
        if (finalFraudScore > 75) status = 'Dangerous';
        else if (finalFraudScore > 35) status = 'Medium Risk';

        // 动态业务建议引擎
        const recommendations = [
            { name: '日常网页浏览 / Email', ok: finalFraudScore < 85 },
            { name: 'OpenAI / Claude 访问', ok: finalFraudScore < 60 && connectionType !== 'hosting' && !ipqs.vpn && !ipqs.proxy },
            { name: 'TikTok / 社媒矩阵运营', ok: finalFraudScore < 20 && connectionType === 'residential' && !ipqs.proxy },
            { name: '亚马逊 / 电商平台管理', ok: finalFraudScore < 15 && connectionType === 'residential' && !ipqs.proxy }
        ];

        // 提取 ASN (兼容 ipinfo 的 'AS1234 Google LLC' 格式)
        const rawAsn = ipinfo.asn || ipinfo.org || '';
        const asnMatch = rawAsn.match(/AS\d+/i);
        const cleanAsn = asnMatch ? asnMatch[0].toUpperCase() : (rawAsn ? 'N/A' : 'Searching...');

        const response = {
            ip: targetIp,
            location: ipinfo.city ? `${ipinfo.city}, ${ipinfo.country}` : 'Scanning...',
            isp: scam.operator || ipinfo.isp || ipinfo.org || (ipinfo.error ? 'Source Offline' : 'Undefined'),
            asn: cleanAsn,
            type: connectionType.charAt(0).toUpperCase() + connectionType.slice(1),
            fraudScore: Math.round(finalFraudScore),
            status: status,
            tags: tags.length > 0 ? tags : (ipqs.error && scam.error ? ['Scanning...'] : ['Clean IP']),
            recommendations,
            details: {
                residential: connectionType === 'residential',
                type_raw: connectionType,
                blacklist: abuse.data?.totalReports || 0,
                proxy: ipqs.proxy || scam.proxy === 'yes' || false,
                vpn: ipqs.vpn || scam.vpn === 'yes' || false,
                scam_score: scamScore,
                ipqs_score: ipqsScore,
                partial: !!(ipinfo.error || ipqs.error || abuse.error || scam.error)
            }
        };

        // 存入缓存
        if (!response.details.partial) {
            cacheMap.set(targetIp, { data: response, timestamp: Date.now() });
        }

        return NextResponse.json(response);

    } catch (error) {
        console.error('API Aggregation Error:', error);
        return NextResponse.json({ error: 'System overload, please try again later' }, { status: 500 });
    }
}
