# CLI Proxy API Management Center - 重构方案

## 目标
- 解耦 UI、业务逻辑、数据访问层
- 降低 `QuotaPage` / `OAuthPage` 体积
- 提升新增 Provider 的可扩展性
- 统一主题/通知/缓存等跨页面逻辑
- 统一 API route 与后端通信的错误处理

## 现状问题
1. **超大组件**：`components/QuotaPage.tsx` (~1200 行), `components/OAuthPage.tsx` (~800 行)
2. **职责混合**：UI、状态、Provider 逻辑、缓存、轮询、主题切换集中在单文件
3. **重复逻辑**：主题切换、Icons、API route boilerplate
4. **扩展困难**：新增 Provider 需修改大段逻辑

## 目标结构（按职责拆分）
```
/app
  /api
  /oauth
  /page.tsx
/components
  /quota
    QuotaPage.tsx
    ProviderCard.tsx
    ProviderTabs.tsx
    GlobalControls.tsx
    QuotaContent.tsx
  /oauth
    OAuthPage.tsx
    ProviderCard.tsx
    CallbackForm.tsx
  /shared
    Icons.tsx
    ThemeToggle.tsx
    Notification.tsx
/hooks
  useTheme.ts
  useQuota.ts
  usePolling.ts
  useNotifications.ts
/services
  apiClient.ts
  quota/
    providers.ts
    antigravity.ts
    codex.ts
    geminiCli.ts
  oauth/
    startAuth.ts
    status.ts
    callback.ts
/utils
  cache.ts
  normalize.ts
  parseIdToken.ts
  time.ts
/types
  auth.ts
  quota.ts
  oauth.ts
```

## 重构分阶段计划

### Phase 1 - 基础工具与重复逻辑抽离（低风险）
- 抽 `useTheme`（localStorage + matchMedia）
- 抽 `Notification` + `useNotifications`
- 抽 `cache` / `parseIdToken` / `normalizeFraction` / `formatTime`
- 将 Icon 集中到 `components/shared/Icons.tsx`

### Phase 2 - QuotaPage 结构化
- Provider 逻辑按策略拆分：`services/quota/*`
- `useQuota` 统一处理：加载、缓存、自动刷新、错误
- UI 拆分：ProviderCard / ProviderTabs / GlobalControls / QuotaContent

### Phase 3 - OAuthPage 结构化
- 抽 `useOAuth`：状态管理、轮询、请求
- UI 拆分：ProviderCard / CallbackForm / 其它表单组件
- 引入 `ThemeToggle` + `Notification`

### Phase 4 - API route 统一
- `services/apiClient.ts` 统一：
  - env 校验
  - header 注入
  - 错误响应包装
- 各 route 简化为参数校验 + 调用 apiClient

### Phase 5 - 校验与部署
- 运行 TypeScript/LSP diagnostics
- `npm run build`
- 使用 PM2 重启部署

## 风险控制
- 每阶段只做结构拆分，不改视觉样式
- 保持 props/接口稳定，避免行为变化
- 引入 hook 后先跑最小范围验证

## 交付标准
- 页面功能不变
- 所有 TypeScript/ESLint 无新增错误
- 构建通过并完成 PM2 重启
