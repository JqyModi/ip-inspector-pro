# IP Inspect - 专业级 IP 纯净度检测工具 (Ping0 Clone)

本项目是一个受 Ping0.cc 启发的开源 IP 智能分析工具，旨在提供更简洁、无广告、更专业的用户体验。

## API 密钥配置指南

为了运行此项目，您需要从以下平台获取免费的 API 密钥，并将它们填入 `.env.local` 文件中。

| 平台 | 获取地址 | 用途 | 免费额度 |
| :--- | :--- | :--- | :--- |
| **IPInfo.io** | [点击前往](https://ipinfo.io/signup) | 地理位置、ISP 识别、IDC 识别 | 50,000 次/月 |
| **IPQualityScore** | [点击前往](https://www.ipqualityscore.com/create-account) | 核心：住宅 IP 检测、欺诈分计算 | 1,000 次/月 |
| **AbuseIPDB** | [点击前往](https://www.abuseipdb.com/register) | 历史滥用/攻击记录检测 | 1,000 次/天 |
| **Scamalytics** | [点击前往](https://scamalytics.com/ip/api/pricing/free) | 风险等级评分 | 5,000 次/月 |

## 🚀 Quick Deployment

Click the button below to deploy your own instance of IP Inspector to Vercel:

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FJqyModi%2Fip-inspector-pro&env=IPINFO_TOKEN,IPQS_API_KEY,ABUSEIPDB_API_KEY,SCAMALYTICS_API_KEY)

### Deployment Steps
1. Fork this repository or click the button above.
2. During the Vercel setup, add the environment variables listed in the configuration section.
3. Deploy! Your site will be live on a secure HTTPS domain instantly.

## 🌟 核心功能 (Features)

- **核心情报矩阵 (Core Intelligence Matrix)**: 
  - **风控评分**: 聚合多源 API 的高精度欺诈检测（3% - 100%）。
  - **IP 类型深度识别**: 自动区分 `家庭宽带IP`、`IDC机房IP`、`移动网络IP`、`商业专线IP`。
  - **原生/广播检测**: 基于注册地与实际路由的交叉验证。
  - **共享人数估算**: 结合风控得分与滥用记录的动态估算（适配中国 NAT 环境）。
- **多源数据聚合**: 集成 IPInfo, IPQS, AbuseIPDB, Scamalytics。
- **极致视觉体验**: 采用玻璃拟态 (Glassmorphism) 设计，丝滑的 Framer Motion 动画。
- **性能优化**: 10分钟 TTL 内存缓存，内置 API 频率保护逻辑。
- **一键分享**: 全景报告生成，支持 PNG 导出。

## 🧠 技术亮点 (Logic Highlights)

- **零举报压制逻辑**: 针对日本等地的固定 IP，若 AbuseIPDB 记录为 0，自动压制 IPQS 的激进评分，减少误杀。
- **类型兜底算法**: 当 API 无法返回具体连线类型时，通过风控得分（<15%）智能推断家庭宽带属性。
- **NAT 环境适配**: 自动识别中国大陆 IP，并针对 NAT 环境优化共享人数显示。
- **HMR 状态保持**: 在开发环境下，缓存与限流状态在热更新时得以保持，提升开发效率。

## 🛠 配置指南

1. 将项目根目录下的 `.env.example` 重命名为 `.env.local`。
2. 填入以下 Key（全部可免费申请）：

```env
IPINFO_TOKEN=YOUR_KEY_HERE      # 50,000 次/月
IPQS_API_KEY=YOUR_KEY_HERE      # 1,000 次/月
ABUSEIPDB_API_KEY=YOUR_KEY_HERE # 1,000 次/天
SCAMALYTICS_API_KEY=YOUR_KEY_HERE # 5,000 次/月
```

## 🚀 启动与部署

### 本地开发
```bash
npm install
npm run dev # 访问 http://localhost:3000
```

### Vercel 部署
[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FJqyModi%2Fip-inspector-pro&env=IPINFO_TOKEN,IPQS_API_KEY,ABUSEIPDB_API_KEY,SCAMALYTICS_API_KEY)

## 🗺 路线图 (Roadmap)

- [x] 多维评分系统与风控矩阵。
- [x] 智能建议引擎（业务适用性分析）。
- [x] 跨设备适配与响应式布局。
- [ ] 离线数据库集成（MaxMind/GeoIP2）。
- [ ] 历史查询记录。
- [ ] 指纹浏览器指纹检测。
