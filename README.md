# 二手交易平台

一个前后端分离的二手交易平台单仓项目，包含买家端、卖家端、即时聊天、消息通知、RBAC、审核与部署脚本。

## 技术栈

- 前端：React + TypeScript + Vite + React Router
- 后端：Express + TypeScript + Socket.IO + JWT
- 数据建模：Prisma Schema（可切换 MySQL / PostgreSQL）
- 测试：Vitest
- 部署：GitHub Pages + Nginx + SSH Multiplexing

## 目录结构

```text
apps/
  api/   REST API、Socket.IO、服务层、Prisma schema
  web/   买家端/卖家端响应式前端
docs/    数据库、API、部署、用户与管理员文档
scripts/ 版本管理与发布脚本
tests/   压测脚本
```

## 启动

1. 安装 Node.js 20+ 与 npm 10+
2. 安装依赖：`npm install`
3. 启动 API：`npm run dev:api`
4. 启动 Web：`npm run dev:web`

## 发布

- GitHub Pages：`npm run deploy`
- GitHub Pages 小版本以外的模式：
  - `npm run deploy:minor`
  - `npm run deploy:none`
- 生产部署脚本：`./deploy.sh`

## 文档

- 数据库设计：[docs/database-design.md](/Users/tangligong/Desktop/shop_web/docs/database-design.md)
- API 文档：[docs/api.md](/Users/tangligong/Desktop/shop_web/docs/api.md)
- 部署文档：[docs/deployment.md](/Users/tangligong/Desktop/shop_web/docs/deployment.md)
- 用户手册：[docs/user-manual.md](/Users/tangligong/Desktop/shop_web/docs/user-manual.md)
- 管理员指南：[docs/admin-guide.md](/Users/tangligong/Desktop/shop_web/docs/admin-guide.md)
