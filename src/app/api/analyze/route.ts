import { NextResponse } from 'next/server';

export async function GET(request: Request) {
    // 获取客户端 IP
    const forwarded = request.headers.get('x-forwarded-for');
    let ip = request.headers.get('x-real-ip') || forwarded?.split(',')[0] || '';

    // 针对本地开发环境的优化：如果检测到是回环地址，则尝试抓取公网地址以便展示真实数据
    if (!ip || ip === '::1' || ip === '127.0.0.1' || ip.startsWith('192.168.')) {
        try {
            const publicIpRes = await fetch('https://api.ipify.org?format=json');
            const publicIpData = await publicIpRes.json();
            ip = publicIpData.ip;
        } catch {
            ip = '8.8.8.8'; // 最终兜底
        }
    }

    try {
        // 并行请求多个情报源
        const results = await Promise.allSettled([
            // 1. IPInfo.io - 地理位置与 ISP
            fetch(`https://ipinfo.io/${ip}/json?token=${process.env.IPINFO_TOKEN}`).then(res => res.json()),

            // 2. IPQualityScore - 核心风控与住宅检测
            fetch(`https://www.ipqualityscore.com/api/json/ip/${process.env.IPQS_API_KEY}/${ip}`).then(res => res.json()),

            // 3. AbuseIPDB - 历史黑名单记录
            fetch(`https://api.abuseipdb.com/api/v2/check?ipAddress=${ip}`, {
                headers: { 'Key': process.env.ABUSEIPDB_API_KEY || '', 'Accept': 'application/json' }
            }).then(res => res.json()),
        ]);

        const ipinfo = results[0].status === 'fulfilled' ? results[0].value : {};
        const ipqs = results[1].status === 'fulfilled' ? results[1].value : {};
        const abuse = results[2].status === 'fulfilled' ? results[2].value : {};

        // --- 数据聚合算法 ---

        // 1. 确定标签
        const tags = [];
        if (ipqs.proxy) tags.push('Proxy Detected');
        if (ipqs.vpn) tags.push('VPN');
        if (ipqs.tor) tags.push('Tor Node');
        if (ipqs.is_crawler) tags.push('Crawler');
        if (ipinfo.hosting || ipqs.active_hosting) tags.push('Datacenter');
        if (ipqs.mobile) tags.push('Mobile Network');
        if (!ipinfo.hosting && !ipqs.active_hosting && !ipqs.proxy) tags.push('Residential');

        // 2. 计算综合风控分数 (0-100)
        // 这里的逻辑：IPQS 的 fraud_score 是最权威的参考
        let baseScore = ipqs.fraud_score || 0;

        // 如果 AbuseIPDB 有记录，加权重
        const abuseScore = abuse.data?.abuseConfidenceScore || 0;
        const finalFraudScore = Math.min(100, Math.max(baseScore, abuseScore));

        // 状态判断
        let status = 'Safe';
        if (finalFraudScore > 75) status = 'Dangerous';
        else if (finalFraudScore > 40) status = 'Medium Risk';

        return NextResponse.json({
            ip: ip,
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
