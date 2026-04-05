# 部署文档

## 环境要求

- Node.js 20+
- npm 10+
- Nginx 1.20+
- Linux 服务器（推荐 Ubuntu 22.04）
- 可选：Redis 7+、PostgreSQL 15+

## 本地开发

1. `npm install`
2. `npm run dev:api`
3. `npm run dev:web`

## GitHub Pages

### 一键发布

- 先确保当前项目已经是 Git 仓库，并已配置 GitHub 远端仓库。
- 默认小版本发布：`npm run deploy`
- 中版本发布：`npm run deploy:minor`
- 不更新版本号发布：`npm run deploy:none`

### 版本管理规则

- 默认模式：`v0.0.1 -> v0.0.2`
- 中版本模式：`v0.0.2 -> v0.1.0`
- 不更新版本号：保留原版本，但仍写入 `docs/CHANGELOG.md`

## 生产部署脚本

`deploy.sh` 已实现以下能力：

- 自动环境检查
- 本地构建
- 通过 SSH Connection Multiplexing 建立复用通道
- 上传 `apps/web/dist` 和 `apps/api/dist`
- 智能检测 HTTPS 证书是否存在
- 更新 Nginx 配置
- 为 React 路由设置 `try_files $uri $uri/ /index.html`

### 使用方式

```bash
chmod +x deploy.sh
REMOTE_HOST=your.server.com \
REMOTE_USER=deploy \
REMOTE_ROOT=/var/www/second-hand-platform \
DOMAIN=shop.example.com \
./deploy.sh
```

## 域名与 SSL

- 域名解析到服务器公网 IP
- 证书目录默认读取 `/etc/letsencrypt/live/<DOMAIN>`
- 如果证书存在，脚本会自动写入 Nginx SSL 配置

## 推荐生产配置

- 2 核 4G：开发或小流量环境
- 4 核 8G：正式环境起步配置
- PostgreSQL 独立部署
- Redis 独立部署
- 使用 `pm2` 或 `systemd` 托管 API 服务
