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

### 配置步骤

1. 将项目根目录下的 `.env.example` 重命名为 `.env.local`。
2. 填入以下 Key：

```env
IPINFO_TOKEN=YOUR_KEY_HERE
IPQS_API_KEY=YOUR_KEY_HERE
ABUSEIPDB_API_KEY=YOUR_KEY_HERE
SCAMALYTICS_API_KEY=YOUR_KEY_HERE
```

## 功能规划

- [ ] **多维评分系统**：聚合多个 API 计算出的“纯净度得分”。
- [ ] **全景视图**：地理位置、ISP、ASN、黑名单状态、Proxy 检测。
- [ ] **极简 UI**：采用现代视觉驱动，无干扰使用。
- [ ] **智能建议**：基于 IP 类型给出的使用建议（如：适合注册 TikTok、适合跨境电商等）。

## 启动开发

```bash
npm install
npm run dev
```
