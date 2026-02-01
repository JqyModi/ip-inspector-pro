import { NextResponse } from 'next/server';

// 简易内存限流器 (生产环境建议换成 Redis/Upstash)
const rateLimitMap = new Map();
const LIMIT = 20; // 每个 IP 每小时限额
const WINDOW = 60 * 60 * 1000;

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

    // 获取客户端真实 IP 用于限流 (针对开发环境使用 ipify 兜底)
    const forwarded = request.headers.get('x-forwarded-for');
    let clientIp = request.headers.get('x-real-ip') || forwarded?.split(',')[0] || '';

    if (!clientIp || clientIp === '::1' || clientIp === '127.0.0.1' || clientIp.startsWith('192.168.')) {
        try {
            const publicIpRes = await fetch('https://api.ipify.org?format=json');
            const publicIpData = await publicIpRes.json();
            clientIp = publicIpData.ip;
        } catch {
            clientIp = '8.8.8.8';
        }
    }

    // 1. 执行限流检查
    if (!checkRateLimit(clientIp)) {
        return NextResponse.json({ error: 'Rate limit exceeded. Try again in an hour.' }, { status: 429 });
    }

    // 2. 确定查询目标：如果 URL 传了 IP 则查询该 IP，否则查询客户端 IP
    const targetIp = queryIp || clientIp;

    // 简单的 IP 格式验证 (仅对手动输入的 IP)
    if (queryIp && !/^(?:[0-9]{1,3}\.){3}[0-9]{1,3}$/.test(queryIp) && !queryIp.includes(':')) {
        return NextResponse.json({ error: 'Invalid IP format' }, { status: 400 });
    }

    try {
        // 并行请求多个情报源
        const results = await Promise.allSettled([
            // 1. IPInfo.io - 地理位置与 ISP
            fetch(`https://ipinfo.io/${targetIp}/json?token=${process.env.IPINFO_TOKEN}`).then(res => res.json()),

            // 2. IPQualityScore - 核心风控与住宅检测
            fetch(`https://www.ipqualityscore.com/api/json/ip/${process.env.IPQS_API_KEY}/${targetIp}`).then(res => res.json()),

            // 3. AbuseIPDB - 历史黑名单记录
            fetch(`https://api.abuseipdb.com/api/v2/check?ipAddress=${targetIp}`, {
                headers: { 'Key': process.env.ABUSEIPDB_API_KEY || '', 'Accept': 'application/json' }
            }).then(res => res.json()),
        ]);

        const ipinfo = results[0].status === 'fulfilled' ? results[0].value : {};
        const ipqs = results[1].status === 'fulfilled' ? results[1].value : {};
        const abuse = results[2].status === 'fulfilled' ? results[2].value : {};

        // --- 数据聚合算法 ---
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

        return NextResponse.json({
            ip: targetIp,
            location: `${ipinfo.city || 'Unknown'}, ${ipinfo.country || 'Global'}`,
            isp: ipinfo.org || ipinfo.isp || 'Undefined',
            asn: ipinfo.asn || 'N/A',
            type: (ipinfo.hosting || ipqs.active_hosting) ? 'Hosting/IDC' : (ipqs.mobile ? 'Mobile' : 'Residential'),
            fraudScore: finalFraudScore,
            status: status,
            tags: tags.length > 0 ? tags : ['Clean IP'],
            details: {
                residential: !ipinfo.hosting && !ipqs.active_hosting,
                blacklist: abuse.data?.totalReports || 0,
                proxy: ipqs.proxy || false,
                vpn: ipqs.vpn || false
            }
        });

    } catch (error) {
        console.error('API Error:', error);
        return NextResponse.json({ error: 'Failed to aggregate IP intelligence' }, { status: 500 });
    }
}
