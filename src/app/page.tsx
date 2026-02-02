'use client';

import React, { useState, useEffect } from 'react';
import { Shield, Globe, HardDrive, AlertTriangle, CheckCircle, Activity, MapPin, Zap, Search, RotateCcw, Share2, Download, ExternalLink } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toPng } from 'html-to-image';
import Link from 'next/link';

export default function Home() {
  const [loading, setLoading] = useState(true);
  const [ipData, setIpData] = useState<any>(null);
  const [searchVal, setSearchVal] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [exporting, setExporting] = useState(false);

  const exportReport = async () => {
    const node = document.getElementById('analysis-card');
    if (!node) return;

    setExporting(true);
    try {
      // 优化图片生成质量
      const dataUrl = await toPng(node, {
        cacheBust: true,
        backgroundColor: '#020617',
        pixelRatio: 2,
        style: {
          borderRadius: '0px' // 导出时背景拉满
        }
      });
      const link = document.createElement('a');
      link.download = `IP-Inspector-${ipData.ip}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Export failed:', err);
    } finally {
      setExporting(false);
    }
  };

  const analyzeIp = async (target?: string) => {
    setLoading(true);
    setErrorMsg('');
    try {
      const url = target ? `/api/analyze?ip=${target}` : '/api/analyze';
      const res = await fetch(url);
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || 'Request failed');
      setIpData(data);
    } catch (err: any) {
      console.error('Analysis failed:', err);
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    analyzeIp();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchVal.trim()) return;
    analyzeIp(searchVal.trim());
  };

  const handleReset = () => {
    setSearchVal('');
    analyzeIp();
  };

  return (
    <main className="max-w-7xl mx-auto px-6 py-16 md:py-24">
      {/* Header */}
      <header className="text-center mb-16">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 mb-8"
        >
          <Zap size={14} className="fill-blue-500/20" />
          <span className="text-[10px] sm:text-xs font-bold tracking-[0.2em] uppercase">Next-Gen IP Intelligence</span>
        </motion.div>

        <h1 className="text-6xl md:text-8xl font-black mb-12 tracking-tighter leading-none">
          IP <span className="gradient-text">Inspector</span>
        </h1>

        {/* Search Bar */}
        <div className="max-w-xl mx-auto relative group">
          <form onSubmit={handleSearch} className="relative z-10 flex gap-3">
            <div className="relative flex-1">
              <div className="absolute inset-y-0 left-5 flex items-center pointer-events-none text-gray-500">
                <Search size={18} />
              </div>
              <input
                type="text"
                placeholder="Search any IPv4 or IPv6..."
                value={searchVal}
                onChange={(e) => setSearchVal(e.target.value)}
                className="w-full h-14 pl-14 pr-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:border-blue-500/50 focus:bg-white/[0.08] transition-all font-mono"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-8 h-14 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded-2xl transition-all shadow-lg shadow-blue-500/20"
            >
              Analyze
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="w-14 h-14 flex items-center justify-center bg-white/5 border border-white/10 rounded-2xl text-gray-400 hover:text-white hover:bg-white/10 transition-all"
              title="Reset to my IP"
            >
              <RotateCcw size={20} />
            </button>
          </form>
          {errorMsg && (
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute -bottom-8 left-4 text-orange-500 text-xs font-medium">
              Error: {errorMsg}
            </motion.p>
          )}
          {/* Subtle Glow */}
          <div className="absolute -inset-4 bg-blue-500/10 blur-3xl opacity-0 group-hover:opacity-100 transition-opacity rounded-3xl pointer-events-none"></div>
        </div>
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
            ) : ipData ? (
              <motion.div
                key="result"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-8"
              >
                {/* Result Card */}
                <div id="analysis-card" className="glass-card p-10 md:p-16 relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/10 rounded-full blur-[100px] -mr-48 -mt-48 transition-all group-hover:bg-blue-500/15"></div>

                  <div className="flex flex-col md:flex-row justify-between items-start gap-8 relative z-10">
                    <div className="flex flex-col items-center md:items-start text-center md:text-left gap-6">
                      <div className="space-y-4">
                        <div className="flex items-center justify-center md:justify-start gap-2 text-gray-400">
                          <Globe size={14} className="animate-pulse" />
                          <span className="text-[10px] font-bold uppercase tracking-[0.3em]">{ipData.ip === '::1' || ipData.ip === '127.0.0.1' ? 'Local Development IP' : 'Currently Scanned IP'}</span>
                        </div>
                        <h2 className="text-5xl md:text-7xl font-mono font-bold tracking-tighter text-white drop-shadow-2xl break-all">
                          {ipData.ip}
                        </h2>
                      </div>

                      <div className="flex flex-wrap justify-center md:justify-start gap-3">
                        {ipData._cached && (
                          <span className="badge bg-green-500/10 text-green-400 border-green-500/20 px-3 py-1 flex items-center gap-1.5" title="Data served from local cache (10m TTL)">
                            <Zap size={10} className="fill-current" />
                            <span className="text-[9px] font-bold uppercase tracking-wider">Cache Hit</span>
                          </span>
                        )}
                        {ipData.details?.partial && (
                          <span className="badge bg-orange-500/10 text-orange-400 border-orange-500/20 px-3 py-1 flex items-center gap-1.5" title="Some data sources timed out or failed">
                            <AlertTriangle size={10} />
                            <span className="text-[9px] font-bold uppercase tracking-wider">Partial Data</span>
                          </span>
                        )}
                        {ipData.tags.map((tag: string) => (
                          <span key={tag} className="badge bg-white/5 text-blue-100/70 border-white/10 hover:bg-white/10 transition-all hover:scale-105 cursor-default">
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>

                    <button
                      onClick={exportReport}
                      disabled={exporting}
                      className="hidden md:flex items-center gap-3 px-6 py-3 rounded-2xl bg-white/5 border border-white/10 text-white/70 hover:text-white hover:bg-white/10 hover:border-white/20 transition-all group/btn"
                    >
                      {exporting ? (
                        <RotateCcw size={18} className="animate-spin" />
                      ) : (
                        <Download size={18} className="group-hover/btn:translate-y-0.5 transition-transform" />
                      )}
                      <span className="text-xs font-bold uppercase tracking-widest">Generate Report</span>
                    </button>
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

                {/* Core Intelligence Matrix - 新增高优指标展示 */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8"
                >
                  {/* 风控值 */}
                  <div className="glass-card p-6 flex flex-col items-center justify-center text-center relative overflow-hidden group">
                    <div className="absolute inset-0 bg-gradient-to-br from-white/[0.02] to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                    <span className="text-[10px] text-gray-500 uppercase tracking-widest mb-3 font-bold">风控值</span>
                    <div className={`text-xl font-black px-4 py-2 rounded-xl ring-1 ring-inset ${ipData.fraudScore < 15 ? 'bg-emerald-500/20 text-emerald-400 ring-emerald-500/30' :
                        ipData.fraudScore < 25 ? 'bg-green-500/10 text-green-400 ring-green-500/20' :
                          ipData.fraudScore < 50 ? 'bg-orange-500/10 text-orange-400 ring-orange-500/20' :
                            'bg-red-500/10 text-red-500 ring-red-500/20'
                      }`}>
                      {ipData.fraudScore}% {ipData.riskLabel}
                    </div>
                  </div>

                  {/* IP 类型 */}
                  <div className="glass-card p-6 flex flex-col items-center justify-center text-center relative overflow-hidden group">
                    <div className="absolute inset-0 bg-gradient-to-br from-white/[0.02] to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                    <span className="text-[10px] text-gray-500 uppercase tracking-widest mb-3 font-bold">IP 类型</span>
                    <div className={`text-xl font-black px-4 py-2 rounded-xl ring-1 ring-inset ${ipData.type.includes('家庭') ? 'bg-green-500/10 text-green-400 ring-green-500/20' : 'bg-red-500/10 text-red-500 ring-red-500/20'
                      }`}>
                      {ipData.type}
                    </div>
                  </div>

                  {/* 原生 IP */}
                  <div className="glass-card p-6 flex flex-col items-center justify-center text-center relative overflow-hidden group">
                    <div className="absolute inset-0 bg-gradient-to-br from-white/[0.02] to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                    <span className="text-[10px] text-gray-500 uppercase tracking-widest mb-3 font-bold">原生 IP</span>
                    <div className={`text-xl font-black px-4 py-2 rounded-xl ring-1 ring-inset ${ipData.isNative ? 'bg-green-500/10 text-green-400 ring-green-500/20' : 'bg-orange-500/10 text-orange-400 ring-orange-500/20'
                      }`}>
                      {ipData.isNative ? '原生 IP' : '广播 IP'}
                    </div>
                  </div>

                  {/* 共享人数 */}
                  <div className="glass-card p-6 flex flex-col items-center justify-center text-center relative overflow-hidden group">
                    <div className="absolute inset-0 bg-gradient-to-br from-white/[0.02] to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                    <span className="text-[10px] text-gray-500 uppercase tracking-widest mb-3 font-bold">共享人数</span>
                    <div className={`text-sm font-black px-4 py-2 rounded-xl ring-1 ring-inset ${ipData.isChina ? 'bg-white/5 text-gray-500 ring-white/10' :
                        ipData.sharedUsers.includes('极好') ? 'bg-green-500/10 text-green-400 ring-green-500/20' :
                          ipData.sharedUsers.includes('极高风险') ? 'bg-red-500/10 text-red-500 ring-red-500/20' :
                            'bg-orange-500/10 text-orange-400 ring-orange-500/20'
                      }`}>
                      {ipData.sharedUsers}
                    </div>
                  </div>
                </motion.div>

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
                        {ipData.details.residential
                          ? '该 IP 属于标准住宅宽带，具有极高的访问权重与业务兼容性。'
                          : '该 IP 识别为非家用网络，可能起源于数据中心、企业专线或云服务商。'}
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
                        Scamalytics 评估风险值为 <span className="text-orange-400 font-bold">{ipData.details.scam_score}</span>。
                        在主流滥用库中发现 <span className="text-white/70">{ipData.details.blacklist}</span> 项标记。
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>

        {/* Right: Side Panel */}
        <div className="xl:col-span-4 space-y-8">
          {/* Score Card */}
          <div className="glass-card p-10 relative overflow-hidden group">
            <h3 className="text-sm font-bold text-gray-500 uppercase tracking-[0.2em] mb-10 text-center">Security Rating</h3>

            <div className="relative flex items-center justify-center py-4">
              <svg className="w-56 h-56 -rotate-90 transform">
                <circle
                  cx="112" cy="112" r="92"
                  className="stroke-white/5 fill-none"
                  strokeWidth="10"
                />

                {!loading && ipData && (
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
                  {loading || !ipData ? '--' : 100 - ipData.fraudScore}
                </span>
                <span className="text-gray-500 text-[10px] font-black uppercase tracking-widest mt-2">Quality Index</span>
              </div>
            </div>

            {!loading && ipData && (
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
              {(!loading && ipData?.recommendations ? ipData.recommendations : [
                { name: '日常网页浏览 / Email', ok: true },
                { name: 'OpenAI / Claude 访问', ok: true },
                { name: 'TikTok / 社媒矩阵运营', ok: false },
                { name: '亚马逊 / 电商平台管理', ok: false },
              ]).map((item: any) => (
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
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="mt-24 pb-12 pt-8 border-t border-white/5 text-center space-y-4">
        <div className="flex justify-center gap-8 mb-4">
          <Link href="/privacy" className="text-gray-500 hover:text-blue-400 text-xs transition-colors font-medium">Privacy Policy</Link>
          <a href="#" className="text-gray-500 hover:text-blue-400 text-xs transition-colors font-medium">Terms of Use</a>
          <a href="mailto:support@ip-inspector.cc" className="text-gray-500 hover:text-blue-400 text-xs transition-colors font-medium">Contact Support</a>
        </div>
        <div className="max-w-xl mx-auto text-[10px] text-gray-600 leading-relaxed px-4">
          Data Intelligence aggregated from <span className="text-gray-500">IPInfo</span>, <span className="text-gray-500">IPQS</span>, <span className="text-gray-500">AbuseIPDB</span> & <span className="text-gray-500">Scamalytics</span>.
          Results are updated every 10 minutes. &copy; 2026 IP Inspector Platform.
        </div>
        <p className="font-mono text-[9px] text-blue-500/30 uppercase tracking-[0.2em] font-bold">Distributed Intelligence Network</p>
      </footer>
    </main>
  );
}
