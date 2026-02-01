'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Shield, ChevronLeft } from 'lucide-react';
import Link from 'next/link';

export default function PrivacyPage() {
    return (
        <main className="max-w-4xl mx-auto px-6 py-20 min-h-screen">
            <Link
                href="/"
                className="inline-flex items-center gap-2 text-gray-500 hover:text-white transition-colors mb-12 group"
            >
                <ChevronLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
                <span className="text-sm font-medium">Back to Inspector</span>
            </Link>

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-card p-12 md:p-16"
            >
                <div className="flex items-center gap-4 mb-10">
                    <div className="p-3 bg-blue-500/10 rounded-xl text-blue-400">
                        <Shield size={32} />
                    </div>
                    <h1 className="text-4xl font-bold text-white tracking-tight">Privacy Policy</h1>
                </div>

                <div className="space-y-8 text-gray-400 leading-relaxed">
                    <section>
                        <h2 className="text-xl font-bold text-white mb-4">1. Data Collection</h2>
                        <p>
                            IP Inspector is built with a "Privacy First" philosophy. We do not store, log, or share your search history. All IP analysis requests are processed in real-time.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-xl font-bold text-white mb-4">2. Third-Party Data Sources</h2>
                        <p>
                            To provide comprehensive intelligence, we aggregate data from trusted industry partners:
                        </p>
                        <ul className="list-disc pl-6 mt-4 space-y-2">
                            <li>IPInfo.io (Geolocation & ISP)</li>
                            <li>IPQualityScore (Fraud Analysis)</li>
                            <li>AbuseIPDB (Blacklist Monitoring)</li>
                            <li>Scamalytics (Risk Scoring)</li>
                        </ul>
                    </section>

                    <section>
                        <h2 className="text-xl font-bold text-white mb-4">3. Cookies & Tracking</h2>
                        <p>
                            We do not use tracking cookies or personalized advertising. We use basic session information solely to enforce rate limits and prevent API abuse.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-xl font-bold text-white mb-4">4. Usage Disclaimer</h2>
                        <p>
                            The intelligence provided is for informational purposes only. While we strive for accuracy, the results represent a statistical probability and should not be used as the sole basis for critical security decisions.
                        </p>
                    </section>
                </div>

                <div className="mt-16 pt-8 border-t border-white/5 text-gray-500 text-sm">
                    Last Updated: February 2026
                </div>
            </motion.div>
        </main>
    );
}
