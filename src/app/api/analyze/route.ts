import { NextResponse } from 'next/server';

// 1. 内存限流器与缓存 (使用 global 避免 HMR 导致失效)
const globalStore = global as unknown as {
    rateLimitMap: Map<string, any>;
    cacheMap: Map<string, any>;
};

if (!globalStore.rateLimitMap) globalStore.rateLimitMap = new Map();
if (!globalStore.cacheMap) globalStore.cacheMap = new Map();

const rateLimitMap = globalStore.rateLimitMap;
const cacheMap = globalStore.cacheMap;

const LIMIT = 20;
const WINDOW = 60 * 60 * 1000;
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
        const ispName = (scam.operator || ipinfo.org || ipinfo.isp || abuse.data?.isp || '').toLowerCase();
        const hostingKeywords = [
            'hosting', 'datacenter', 'cloud', 'cloudflare', 'akamai', 'google llc', 'amazon', 'microsoft',
            'cdn', 'vultr', 'digitalocean', 'ovh', 'leaseweb', 'linode', 'kagoya', 'conoha', 'sakura', 'iij',
            'hetzner', 'choopa', 'zenlayer', 'ovh', 'psychz'
        ];

        let connectionType = scam.connection_type || 'unknown';
        // 优先参考 AbuseIPDB 的 usageType (非常准)
        const abuseUsage = (abuse.data?.usageType || '').toLowerCase();
        if (abuseUsage.includes('data center') || abuseUsage.includes('web hosting')) {
            connectionType = 'hosting';
        } else if (['data_center', 'content_delivery_network', 'proxy', 'vpn'].includes(connectionType)) {
            connectionType = 'hosting';
        }

        // 二次深度检测
        if (connectionType === 'unknown' || connectionType === 'residential' || connectionType === 'business') {
            const isHostingKeyword = hostingKeywords.some(k => ispName.includes(k));
            if (isHostingKeyword || ipinfo.hosting || ipqs.active_hosting) {
                connectionType = 'hosting';
            } else if (ipqs.mobile || connectionType === 'mobile' || connectionType === 'cellular') {
                connectionType = 'cellular';
            } else if (connectionType === 'business' || connectionType === 'enterprise') {
                connectionType = 'business';
            }
        }

        if (connectionType === 'hosting') tags.push('Datacenter');
        if (connectionType === 'cellular') tags.push('Mobile Network');
        if (connectionType === 'business') tags.push('Enterprise');
        if (connectionType === 'university') tags.push('Education');
        if (connectionType === 'residential' && !ipqs.proxy) tags.push('Residential');

        // 综合评分算法优化 (加权压制逻辑)
        let ipqsScore = ipqs.fraud_score || 0;
        let abuseScore = abuse.data?.abuseConfidenceScore || 0;
        let scamScore = typeof scam.score === 'number' ? scam.score : 0;
        const totalReports = abuse.data?.totalReports || 0;

        // 如果 AbuseIPDB 举报为 0 且 Scamalytics 分值低，显著降低 IPQS 的影响（防止误杀日本等地的固定IP）
        let adjustedIpqs = ipqsScore;
        if (totalReports === 0 && scamScore < 10 && ipqsScore > 50) {
            adjustedIpqs = ipqsScore * 0.4;
        }

        const finalFraudScore = Math.max(
            scamScore,
            adjustedIpqs * 0.7 + abuseScore * 0.3
        );

        // 风控等级描述
        let riskLabel = '极度纯净';
        if (finalFraudScore > 75) riskLabel = '高风险';
        else if (finalFraudScore > 50) riskLabel = '一般风险';
        else if (finalFraudScore > 40) riskLabel = '微风险';
        else if (finalFraudScore > 25) riskLabel = '中等纯净';
        else if (finalFraudScore > 15) riskLabel = '纯净';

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

        // 提取 ASN
        const rawAsn = ipinfo.asn || ipinfo.org || '';
        const asnMatch = rawAsn.match(/AS\d+/i);
        const cleanAsn = asnMatch ? asnMatch[0].toUpperCase() : (rawAsn ? 'N/A' : 'Searching...');

        // 判定 原生 IP (Native IP)
        // 核心逻辑：注册地与定位地国家一致
        const isNative = (ipinfo.country || '').toUpperCase() === (scam.country || '').toUpperCase() || !scam.proxy;

        // 估算 共享人数 (Shared Users) - 中国大陆因 NAT 默认不显示
        const isChina = (ipinfo.country === 'CN' || ipinfo.city === 'Mainland China');
        let sharedUsers = isChina ? '不适用 (NAT 环境)' : '1 - 10 (极好)';

        if (!isChina) {
            const isAbnormal = ipqs.proxy || scam.proxy === 'yes' || ipqs.vpn === 'yes';
            if (isAbnormal) {
                // 如果是代理，深度估算。得分越高，共享人数估算越多。
                if (finalFraudScore > 75) {
                    sharedUsers = '1000+ (极高风险)';
                } else if (finalFraudScore > 40) {
                    sharedUsers = '100 - 1000 (高风险)';
                } else {
                    sharedUsers = '10 - 100 (风险)';
                }
            } else if (connectionType === 'hosting') {
                sharedUsers = '100 - 500 (一般)';
            } else if (connectionType === 'cellular') {
                sharedUsers = '50 - 100 (正常)';
            } else if (finalFraudScore > 40) {
                sharedUsers = '10 - 50 (注意)';
            }
        }

        // 风控值展示逻辑优化：设定 3% 的起步门槛（防止 0% 看起来像 Bug）
        let roundedFraudScore = Math.round(finalFraudScore);
        if (roundedFraudScore === 0) roundedFraudScore = 3;

        // 精细化类型显示
        let displayType = '未知网络';
        if (connectionType === 'hosting') displayType = 'IDC机房IP';
        else if (connectionType === 'cellular') displayType = '移动网络IP';
        else if (connectionType === 'residential') displayType = '家庭宽带IP';
        else if (connectionType === 'business') displayType = '商业/专线IP';

        // 兜底逻辑：如果是未知网络，通过风控等级判定
        if (displayType === '未知网络') {
            displayType = roundedFraudScore < 15 ? '家庭宽带IP' : 'IDC机房IP';
        }

        // 如果检测到代理/VPN，在类型后面追加
        if (ipqs.proxy || scam.proxy === 'yes' || ipqs.vpn === 'yes') {
            displayType += ' / 代理IP';
        }

        const response = {
            ip: targetIp,
            location: ipinfo.city ? `${ipinfo.city}, ${ipinfo.country}` : 'Scanning...',
            isp: scam.operator || ipinfo.isp || ipinfo.org || (ipinfo.error ? 'Source Offline' : 'Undefined'),
            asn: cleanAsn,
            type: displayType,
            fraudScore: roundedFraudScore,
            riskLabel,
            status,
            isNative: isNative,
            sharedUsers: sharedUsers,
            isChina: isChina,
            tags: tags.length > 0 ? tags : (ipqs.error && scam.error ? ['Scanning...'] : ['Clean IP']),
            recommendations,
            details: {
                residential: connectionType === 'residential' || (displayType.includes('家庭宽带')),
                type_raw: connectionType,
                blacklist: abuse.data?.totalReports || 0,
                proxy: ipqs.proxy || scam.proxy === 'yes' || false,
                vpn: ipqs.vpn || scam.vpn === 'yes' || false,
                is_native: isNative,
                scam_score: scamScore,
                ipqs_score: ipqsScore,
                partial: !!(ipinfo.error || ipqs.error || abuse.error || scam.error)
            }
        };

        // 存入缓存 (即使部分失败也缓存，防止刷新过快触发上游限流)
        cacheMap.set(targetIp, { data: response, timestamp: Date.now() });

        return NextResponse.json(response);

    } catch (error) {
        console.error('API Aggregation Error:', error);
        return NextResponse.json({ error: 'System overload, please try again later' }, { status: 500 });
    }
}
