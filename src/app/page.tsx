'use client';

import React, { useState, useEffect } from 'react';
import { Shield, Globe, HardDrive, AlertTriangle, CheckCircle, Activity, MapPin, Zap } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function Home() {
  const [loading, setLoading] = useState(true);
  const [ipData, setIpData] = useState<any>(null);

  useEffect(() => {
    // 模拟加载过程，实际开发中这里将调用 /api/analyze
    const timer = setTimeout(() => {
      setIpData({
        ip: '104.28.147.221',
        location: 'California, US',
        isp: 'Cloudflare, Inc.',
        asn: 'AS13335',
        type: 'Hosting',
        fraudScore: 45,
        status: 'Fair',
        tags: ['Proxy Detected', 'Datacenter', 'Global Network'],
        details: {
          residential: false,
          blacklist: 0,
          proxy: true,
          vpn: false
        }
      });
      setLoading(false);
    }, 2500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <main className="max-w-7xl mx-auto px-6 py-16 md:py-24">
      {/* Header */}
      <header className="text-center mb-20">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 mb-8"
        >
          <Zap size={14} className="fill-blue-500/20" />
          <span className="text-[10px] sm:text-xs font-bold tracking-[0.2em] uppercase">Next-Gen IP Intelligence</span>
        </motion.div>

        <h1 className="text-6xl md:text-8xl font-black mb-8 tracking-tighter leading-none">
          IP <span className="gradient-text">Inspector</span>
        </h1>

        <p className="text-gray-400 text-lg md:text-xl max-w-2xl mx-auto font-light leading-relaxed">
          专业级 IP 纯净度评估系统。为您揭示 IP 背后隐藏的身份特征、风险系数与地理轨迹。
        </p>
      </header>

      {/* Main Analysis Section */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">

        {/* Left: Main Dashboard */}
        <div className="xl:col-span-8 space-y-8">
          <AnimatePresence mode="wait">
            {loading ? (
              <motion.div
                key="loader"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="glass-card p-32 flex flex-col items-center justify-center space-y-8"
              >
                <div className="relative">
                  <div className="w-24 h-24 border-2 border-blue-500/10 border-t-blue-500 rounded-full animate-spin"></div>
                  <Shield size={32} className="absolute inset-0 m-auto text-blue-500 animate-pulse" />
                </div>
                <div className="text-center">
                  <p className="text-blue-500 font-bold tracking-[0.3em] uppercase text-[10px] mb-2">Deep Scanning</p>
                  <p className="text-gray-500 text-sm">正在检索全球 100+ 数据源与分布式节点...</p>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="result"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-8"
              >
                {/* Result Card */}
                <div className="glass-card p-10 md:p-16 relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/10 rounded-full blur-[100px] -mr-48 -mt-48 transition-all group-hover:bg-blue-500/15"></div>

                  <div className="flex flex-col items-center text-center gap-8 relative z-10">
                    <div className="space-y-4">
                      <div className="flex items-center justify-center gap-2 text-gray-400">
                        <Globe size={14} className="animate-pulse" />
                        <span className="text-[10px] font-bold uppercase tracking-[0.3em]">Current Scanned IP</span>
                      </div>
                      <h2 className="text-5xl md:text-7xl font-mono font-bold tracking-tighter text-white drop-shadow-2xl">
                        {ipData.ip}
                      </h2>
                    </div>

                    <div className="flex flex-wrap justify-center gap-3">
                      {ipData.tags.map((tag: string) => (
                        <span key={tag} className="badge bg-white/5 text-blue-100/70 border-white/10 hover:bg-white/10 transition-all hover:scale-105 cursor-default">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 md:gap-16 mt-20 pt-16 border-t border-white/5 relative z-10">
                    <div className="space-y-4 text-center sm:text-left">
                      <div className="flex items-center justify-center sm:justify-start gap-2 text-blue-400/60 font-black">
                        <MapPin size={16} />
                        <span className="text-[10px] uppercase tracking-widest">Geolocation</span>
                      </div>
                      <p className="text-xl font-bold text-white/90">{ipData.location}</p>
                    </div>
                    <div className="space-y-4 text-center sm:text-left">
                      <div className="flex items-center justify-center sm:justify-start gap-2 text-indigo-400/60 font-black">
                        <Activity size={16} />
                        <span className="text-[10px] uppercase tracking-widest">ISP Operator</span>
                      </div>
                      <p className="text-xl font-bold text-white/90">{ipData.isp}</p>
                    </div>
                    <div className="space-y-4 text-center sm:text-left">
                      <div className="flex items-center justify-center sm:justify-start gap-2 text-purple-400/60 font-black">
                        <HardDrive size={16} />
                        <span className="text-[10px] uppercase tracking-widest">AS Number</span>
                      </div>
                      <p className="text-xl font-bold text-white/90">{ipData.asn}</p>
                    </div>
                  </div>
                </div>

                {/* Info Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="glass-card p-10 flex items-start gap-6 group">
                    <div className="p-4 bg-blue-500/10 rounded-2xl text-blue-400 group-hover:scale-110 transition-transform">
                      <HardDrive size={28} />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-white/90">IP 类型深度识别</h3>
                      <p className="text-gray-400 mt-2 leading-relaxed">
                        检测结果为 <span className="text-blue-400 font-bold">{ipData.type}</span>。
                        该 IP 分配自大型基础设施组网，非普通家用 DSL/Fiber。
                      </p>
                    </div>
                  </div>
                  <div className="glass-card p-10 flex items-start gap-6 group text-white/90">
                    <div className="p-4 bg-orange-500/10 rounded-2xl text-orange-400 group-hover:scale-110 transition-transform">
                      <Shield size={28} />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold">反欺诈防御分析</h3>
                      <p className="text-gray-400 mt-2 leading-relaxed">
                        在主流 RBL/DNSBL 库中发现 <span className="text-orange-400 font-bold">{ipData.details.blacklist}</span> 项标记。
                        风险主要集中在 <span className="text-white/70">Proxy</span> 识别。
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right: Side Panel */}
        <div className="xl:col-span-4 space-y-8">
          {/* Score Card */}
          <div className="glass-card p-10 relative overflow-hidden group">
            <h3 className="text-sm font-bold text-gray-500 uppercase tracking-[0.2em] mb-10 text-center">Security Rating</h3>

            <div className="relative flex items-center justify-center py-4">
              <svg className="w-56 h-56 -rotate-90 transform">
                {/* Background Circle */}
                <circle
                  cx="112" cy="112" r="92"
                  className="stroke-white/5 fill-none"
                  strokeWidth="10"
                />

                {/* Progress Circle */}
                {!loading && (
                  <motion.circle
                    cx="112" cy="112" r="92"
                    className="stroke-blue-500 fill-none"
                    strokeWidth="10"
                    strokeDasharray="578"
                    initial={{ strokeDashoffset: 578 }}
                    animate={{ strokeDashoffset: 578 - (578 * (100 - ipData.fraudScore)) / 100 }}
                    transition={{ duration: 2, ease: "easeOut", delay: 0.2 }}
                    strokeLinecap="round"
                    style={{ filter: 'drop-shadow(0 0 8px rgba(59, 130, 246, 0.5))' }}
                  />
                )}
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-6xl font-black tracking-tighter text-white">
                  {loading ? '--' : 100 - ipData.fraudScore}
                </span>
                <span className="text-gray-500 text-[10px] font-black uppercase tracking-widest mt-2">Quality Index</span>
              </div>
            </div>

            {!loading && (
              <div className="mt-10 text-center">
                <div className={`inline-flex items-center gap-2 px-5 py-2 rounded-full text-[10px] font-black uppercase tracking-widest border ${ipData.status === 'Safe'
                  ? 'bg-green-500/10 border-green-500/20 text-green-400'
                  : 'bg-yellow-500/10 border-yellow-500/20 text-yellow-400'
                  }`}>
                  <div className={`w-1.5 h-1.5 rounded-full animate-pulse ${ipData.status === 'Safe' ? 'bg-green-400' : 'bg-yellow-400'
                    }`} />
                  {ipData.status} Reliability
                </div>
              </div>
            )}
          </div>

          {/* Usage Scenarios */}
          <div className="glass-card p-10">
            <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-8">Business Eligibility</h3>
            <div className="space-y-4">
              {[
                { name: '日常网页浏览 / Email', ok: true },
                { name: 'OpenAI / Claude 访问', ok: true },
                { name: 'TikTok / 社媒矩阵运营', ok: false },
                { name: '亚马逊 / 电商平台管理', ok: false },
              ].map((item) => (
                <div key={item.name} className="flex items-center justify-between p-4 rounded-xl bg-white/[0.02] border border-white/5 hover:bg-white/[0.04] transition-colors">
                  <span className="text-sm font-medium text-gray-300">{item.name}</span>
                  {item.ok ? (
                    <CheckCircle size={18} className="text-green-500" />
                  ) : (
                    <AlertTriangle size={18} className="text-orange-500/80" />
                  )}
                </div>
              ))}
            </div>
            <p className="mt-8 text-[10px] text-gray-600 leading-relaxed text-center font-medium uppercase tracking-wider">
              Note: 评估结论基于实时网络指纹与历史信用库
            </p>
          </div>
        </div>
      </div>


      {/* Footer */}
      <footer className="mt-24 pt-8 border-t border-white/5 text-center text-gray-600 text-sm">
        <p>&copy; 2024 IP Inspector. Built for privacy and transparency.</p>
        <p className="mt-2 font-mono text-xs">Based on Distributed Intelligence Network</p>
      </footer>
    </main>
  );
}
