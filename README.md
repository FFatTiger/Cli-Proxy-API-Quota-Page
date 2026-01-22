# CLI Proxy API Management Center - Quota Page

用于监控 Antigravity、Codex、Gemini CLI 等服务配额的管理页面，基于 **Next.js App Router** 构建。

## 技术栈

- Next.js 14
- React 18
- TypeScript
- Tailwind CSS

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 配置后端连接

创建 `.env.local`：

```bash
API_BASE_URL=http://localhost:8080/v0/management
API_MANAGEMENT_KEY=your-management-key-here
```

- `API_BASE_URL`：后端管理接口地址（格式：`http://<host>:<port>/v0/management`）
- `API_MANAGEMENT_KEY`：管理密钥，不需要加 `Bearer` 前缀

### 3. 启动开发服务器

```bash
npm run dev
```

访问 http://localhost:3000

## 功能特性

- ✅ 多 Provider 支持（Antigravity / Codex / Gemini CLI）
- ✅ 配额进度条展示
- ✅ 自动刷新（60s）& 手动刷新
- ✅ OAuth 登录管理页
- ✅ 运行时文件过滤与错误提示

## 支持的 Provider

### Antigravity
- 显示 `remaining_fraction` 与 `reset_time`
- 自动解析 `projectId`
- 调用：`https://daily-cloudcode-pa.googleapis.com/v1internal:fetchAvailableModels`

### Codex
- 显示套餐类型与窗口配额
- 自动解析 `Chatgpt-Account-Id`
- 调用：`https://chatgpt.com/backend-api/wham/usage`

### Gemini CLI
- 显示配额桶（buckets）
- 跳过 runtime_only 文件
- 调用：`https://cloudcode-pa.googleapis.com/v1internal:retrieveUserQuota`

## 项目结构（核心目录）

```
app/                # Next.js App Router
components/         # UI 组件
components/quota    # Quota 页面拆分组件
components/shared   # 复用组件（ThemeToggle/Notification）
hooks/              # 复用 hooks（useQuota/useTheme/useNotifications）
services/           # provider 逻辑与 API 封装
types/              # 共享类型定义
utils/              # 通用工具（parseIdToken/cache/normalize）
```

## 构建与部署

```bash
npm run build
npm run start
```

如果使用 PM2：

```bash
pm2 start npm --name quota-page -- start
pm2 restart quota-page
```

## API 路由（前端代理）

前端通过 `/app/api/*` 代理后端管理接口，统一注入 `Authorization: Bearer <API_MANAGEMENT_KEY>`。

支持接口：

1. `GET /v0/management/auth-files`
2. `GET /v0/management/auth-files/download?name=xxx`
3. `POST /v0/management/api-call`
