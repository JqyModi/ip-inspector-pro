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
            // IPInfo
            fetchWithTimeout(`https://ipinfo.io/${targetIp}/json?token=${process.env.IPINFO_TOKEN}`),
            // IPQS
            fetchWithTimeout(`https://www.ipqualityscore.com/api/json/ip/${process.env.IPQS_API_KEY}/${targetIp}`),
            // AbuseIPDB
            fetchWithTimeout(`https://api.abuseipdb.com/api/v2/check?ipAddress=${targetIp}`, {
                headers: { 'Key': process.env.ABUSEIPDB_API_KEY || '', 'Accept': 'application/json' }
            }),
        ]);

        const ipinfo = results[0].status === 'fulfilled' ? results[0].value : { error: true };
        const ipqs = results[1].status === 'fulfilled' ? results[1].value : { error: true };
        const abuse = results[2].status === 'fulfilled' ? results[2].value : { error: true };

        const tags = [];
        if (ipqs.proxy) tags.push('Proxy Detected');
        if (ipqs.vpn) tags.push('VPN');
        if (ipqs.tor) tags.push('Tor Node');
        if (ipqs.is_crawler) tags.push('Crawler');
        if (ipinfo.hosting || ipqs.active_hosting) tags.push('Datacenter');
        if (ipqs.mobile) tags.push('Mobile Network');
        if (!ipinfo.hosting && !ipqs.active_hosting && !ipqs.proxy) tags.push('Residential');

        let baseScore = ipqs.fraud_score || 0;
        const abuseScore = abuse.data?.abuseConfidenceScore || 0;
        const finalFraudScore = Math.min(100, Math.max(baseScore, abuseScore));

        let status = 'Safe';
        if (finalFraudScore > 75) status = 'Dangerous';
        else if (finalFraudScore > 40) status = 'Medium Risk';

        const response = {
            ip: targetIp,
            location: ipinfo.city ? `${ipinfo.city}, ${ipinfo.country}` : 'Scanning...',
            isp: ipinfo.org || ipinfo.isp || (ipinfo.error ? 'Source Offline' : 'Undefined'),
            asn: ipinfo.asn || (ipinfo.error ? 'N/A' : 'Searching...'),
            type: (ipinfo.hosting || ipqs.active_hosting) ? 'Hosting/IDC' : (ipqs.mobile ? 'Mobile' : 'Residential'),
            fraudScore: finalFraudScore,
            status: status,
            tags: tags.length > 0 ? tags : (ipqs.error ? ['Scanning...'] : ['Clean IP']),
            details: {
                residential: !ipinfo.hosting && !ipqs.active_hosting,
                blacklist: abuse.data?.totalReports || 0,
                proxy: ipqs.proxy || false,
                vpn: ipqs.vpn || false,
                partial: !!(ipinfo.error || ipqs.error || abuse.error)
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
