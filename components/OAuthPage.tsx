"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { Notification } from "@/components/shared/Notification";
import { useNotifications } from "@/hooks/useNotifications";
import { clearQuotaCache } from "@/utils/quotaCache";
import { cn } from "@/utils/classnames";

type OAuthProvider = "codex" | "anthropic" | "antigravity" | "gemini-cli" | "qwen";
type CallbackProvider = "codex" | "anthropic" | "antigravity" | "gemini-cli";

interface ProviderState {
  url?: string;
  state?: string;
  status?: "idle" | "waiting" | "success" | "error";
  error?: string;
  polling?: boolean;
  projectId?: string;
  callbackUrl?: string;
  callbackSubmitting?: boolean;
  callbackStatus?: "success" | "error";
  callbackError?: string;
}

interface IFlowCookieState {
  cookie: string;
  loading: boolean;
  result?: {
    status: "ok" | "error";
    error?: string;
    saved_path?: string;
    email?: string;
    expired?: string;
    type?: string;
  };
  error?: string;
  isDuplicate?: boolean;
}

interface VertexImportState {
  file?: File;
  fileName: string;
  location: string;
  loading: boolean;
  error?: string;
  result?: {
    projectId?: string;
    email?: string;
    location?: string;
    authFile?: string;
  };
}

const Icons = {
  Refresh: (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
      <path d="M21 3v5h-5" />
      <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
      <path d="M3 21v-5h5" />
    </svg>
  ),
  Check: (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  Alert: (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  ),
  Copy: (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
      <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
    </svg>
  ),
  ExternalLink: (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <polyline points="15 3 21 3 21 9" />
      <line x1="10" y1="14" x2="21" y2="3" />
    </svg>
  ),
  Upload: (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  ),
  Key: (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="m21 2-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0 3 3L22 7l-3-3m-3.5 3.5L19 4" />
    </svg>
  ),
  Cookie: (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M12 2a10 10 0 1 0 10 10 4 4 0 0 1-5-5 4 4 0 0 1-5-5" />
      <path d="M8.5 8.5v.01" />
      <path d="M16 15.5v.01" />
      <path d="M12 12v.01" />
      <path d="M11 17v.01" />
      <path d="M7 14v.01" />
    </svg>
  ),
  Send: (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="m22 2-7 20-4-9-9-4Z" />
      <path d="M22 2 11 13" />
    </svg>
  ),
  Cloud: (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />
    </svg>
  ),
  ArrowLeft: (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="m12 19-7-7 7-7" />
      <path d="M19 12H5" />
    </svg>
  ),
  Sun: (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2" />
      <path d="M12 20v2" />
      <path d="m4.93 4.93 1.41 1.41" />
      <path d="m17.66 17.66 1.41 1.41" />
      <path d="M2 12h2" />
      <path d="M20 12h2" />
      <path d="m6.34 17.66-1.41 1.41" />
      <path d="m19.07 4.93-1.41 1.41" />
    </svg>
  ),
  Moon: (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
    </svg>
  ),
  System: (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <rect x="2" y="3" width="20" height="14" rx="2" />
      <line x1="8" y1="21" x2="16" y2="21" />
      <line x1="12" y1="17" x2="12" y2="21" />
    </svg>
  ),
};

const PROVIDERS: { id: OAuthProvider; title: string; hint: string; icon: keyof typeof Icons; colorClass: string }[] = [
  { id: "codex", title: "Codex OAuth", hint: "通过 OAuth 流程登录 Codex 服务，自动获取并保存认证文件。", icon: "Key", colorClass: "text-emerald-500" },
  { id: "anthropic", title: "Anthropic OAuth", hint: "通过 OAuth 流程登录 Anthropic (Claude) 服务，自动获取并保存认证文件。", icon: "Key", colorClass: "text-orange-500" },
  { id: "antigravity", title: "Antigravity OAuth", hint: "通过 OAuth 流程登录 Antigravity（Google 账号）服务，自动获取并保存认证文件。", icon: "Key", colorClass: "text-amber-500" },
  { id: "gemini-cli", title: "Gemini CLI OAuth", hint: "通过 OAuth 流程登录 Google Gemini CLI 服务，自动获取并保存认证文件。", icon: "Cloud", colorClass: "text-blue-500" },
  { id: "qwen", title: "Qwen OAuth", hint: "通过设备授权流程登录 Qwen 服务，自动获取并保存认证文件。", icon: "Key", colorClass: "text-purple-500" },
];

const CALLBACK_SUPPORTED: CallbackProvider[] = ["codex", "anthropic", "antigravity", "gemini-cli"];

export default function OAuthPage() {
  const [states, setStates] = useState<Record<OAuthProvider, ProviderState>>({} as Record<OAuthProvider, ProviderState>);
  const [iflowCookie, setIflowCookie] = useState<IFlowCookieState>({ cookie: "", loading: false });
  const [vertexState, setVertexState] = useState<VertexImportState>({ fileName: "", location: "", loading: false });
  const { notification, showNotification } = useNotifications();
  const timers = useRef<Record<string, ReturnType<typeof setInterval>>>({});
  const vertexFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      Object.values(timers.current).forEach((timer) => clearInterval(timer));
    };
  }, []);


  const updateProviderState = (provider: OAuthProvider, next: Partial<ProviderState>) => {
    setStates((prev) => ({
      ...prev,
      [provider]: { ...(prev[provider] ?? {}), ...next },
    }));
  };

  const startPolling = (provider: OAuthProvider, stateParam: string) => {
    if (timers.current[provider]) {
      clearInterval(timers.current[provider]);
    }
    const timer = setInterval(async () => {
      try {
        const res = await fetch(`/api/oauth/status?state=${encodeURIComponent(stateParam)}`);
        const data = await res.json();
        if (data.status === "ok") {
          updateProviderState(provider, { status: "success", polling: false });
          clearQuotaCache();
          showNotification(`${provider} 认证成功！`, "success");
          clearInterval(timer);
          delete timers.current[provider];
        } else if (data.status === "error") {
          updateProviderState(provider, { status: "error", error: data.error, polling: false });
          showNotification(`${provider} 认证失败: ${data.error || ""}`, "error");
          clearInterval(timer);
          delete timers.current[provider];
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        updateProviderState(provider, { status: "error", error: message, polling: false });
        clearInterval(timer);
        delete timers.current[provider];
      }
    }, 3000);
    timers.current[provider] = timer;
  };

  const startAuth = async (provider: OAuthProvider) => {
    const projectId = provider === "gemini-cli" ? (states[provider]?.projectId || "").trim() : undefined;
    updateProviderState(provider, {
      status: "waiting",
      polling: true,
      error: undefined,
      callbackStatus: undefined,
      callbackError: undefined,
      callbackUrl: "",
    });
    try {
      const res = await fetch("/api/oauth/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider, projectId: projectId || undefined }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to start auth");
      }
      updateProviderState(provider, { url: data.url, state: data.state, status: "waiting", polling: true });
      if (data.state) {
        startPolling(provider, data.state);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      updateProviderState(provider, { status: "error", error: message, polling: false });
      showNotification(`启动 ${provider} OAuth 失败: ${message}`, "error");
    }
  };

  const copyLink = async (url?: string) => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      showNotification("链接已复制", "success");
    } catch {
      showNotification("复制失败", "error");
    }
  };

  const submitCallback = async (provider: CallbackProvider) => {
    const redirectUrl = (states[provider]?.callbackUrl || "").trim();
    if (!redirectUrl) {
      showNotification("请先粘贴完整的回调 URL", "warning");
      return;
    }
    updateProviderState(provider, { callbackSubmitting: true, callbackStatus: undefined, callbackError: undefined });
    try {
      const res = await fetch("/api/oauth/callback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider, redirectUrl }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Callback submission failed");
      }
      updateProviderState(provider, { callbackSubmitting: false, callbackStatus: "success" });
      showNotification("回调 URL 已提交，等待认证中...", "success");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      updateProviderState(provider, { callbackSubmitting: false, callbackStatus: "error", callbackError: message });
      showNotification(`提交回调 URL 失败: ${message}`, "error");
    }
  };

  const submitIflowCookie = async () => {
    const cookie = iflowCookie.cookie.trim();
    if (!cookie) {
      showNotification("请先填写 Cookie 内容", "warning");
      return;
    }
    setIflowCookie((prev) => ({ ...prev, loading: true, error: undefined, isDuplicate: undefined, result: undefined }));
    try {
      const res = await fetch("/api/oauth/iflow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cookie }),
      });
      const data = await res.json();
      if (res.status === 409) {
        setIflowCookie((prev) => ({ ...prev, loading: false, error: "配置文件已存在（重复）", isDuplicate: true }));
        showNotification("配置文件已存在（重复），如需重新保存请先删除原文件", "warning");
        return;
      }
      if (!res.ok) {
        throw new Error(data.error || "iFlow auth failed");
      }
      if (data.status === "ok") {
        setIflowCookie((prev) => ({ ...prev, loading: false, result: data }));
        clearQuotaCache();
        showNotification("Cookie 登录成功，凭据已保存", "success");
      } else {
        setIflowCookie((prev) => ({ ...prev, loading: false, error: data.error }));
        showNotification(`Cookie 登录失败: ${data.error || ""}`, "error");
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      setIflowCookie((prev) => ({ ...prev, loading: false, error: message }));
      showNotification(`提交 Cookie 登录失败: ${message}`, "error");
    }
  };

  const handleVertexFilePick = () => {
    vertexFileInputRef.current?.click();
  };

  const handleVertexFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.name.endsWith(".json")) {
      showNotification("只支持 JSON 文件", "warning");
      event.target.value = "";
      return;
    }
    setVertexState((prev) => ({ ...prev, file, fileName: file.name, error: undefined, result: undefined }));
    event.target.value = "";
  };

  const handleVertexImport = async () => {
    if (!vertexState.file) {
      showNotification("请先选择 .json 凭证文件", "warning");
      return;
    }
    const location = vertexState.location.trim();
    setVertexState((prev) => ({ ...prev, loading: true, error: undefined, result: undefined }));
    try {
      const formData = new FormData();
      formData.append("file", vertexState.file);
      if (location) {
        formData.append("location", location);
      }
      const res = await fetch("/api/vertex/import", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Vertex import failed");
      }
      setVertexState((prev) => ({
        ...prev,
        loading: false,
        result: {
          projectId: data.projectId,
          email: data.email,
          location: data.location,
          authFile: data.authFile,
        },
      }));
      clearQuotaCache();
      showNotification("Vertex 凭证导入成功", "success");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      setVertexState((prev) => ({ ...prev, loading: false, error: message }));
      showNotification(`上传失败: ${message}`, "error");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-slate-100 font-sans selection:bg-blue-100 dark:selection:bg-blue-900">
      <Notification notification={notification} />

      <div className="px-6 py-4">
        <div className="flex justify-between items-center gap-4 mb-6">
          <div className="flex items-center gap-3">
            <a
              href="/"
              className="p-2 text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded transition-all"
              title="返回配额管理"
            >
              <Icons.ArrowLeft className="w-4 h-4" />
            </a>
            <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">OAuth 登录</h1>
          </div>

          <ThemeToggle
            className="p-2 text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded transition-all"
          />
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {PROVIDERS.map((provider) => {
            const state = states[provider.id] || {};
            const IconComponent = Icons[provider.icon];
            const canSubmitCallback = CALLBACK_SUPPORTED.includes(provider.id as CallbackProvider) && Boolean(state.url);

            return (
              <div
                key={provider.id}
                className="bg-white dark:bg-zinc-900 rounded-lg border border-slate-200 dark:border-zinc-800 p-4 shadow-sm"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className={cn("p-2 bg-slate-50 dark:bg-slate-700 rounded-lg", provider.colorClass)}>
                      <IconComponent className="w-5 h-5" />
                    </div>
                    <h3 className="font-semibold text-slate-900 dark:text-slate-100">{provider.title}</h3>
                  </div>
                  <button
                    onClick={() => startAuth(provider.id)}
                    disabled={state.polling}
                    className={cn(
                      "px-4 py-2 text-sm font-medium rounded-lg transition-all shadow-sm",
                      state.polling
                        ? "bg-zinc-200 dark:bg-zinc-700 text-zinc-400 dark:text-zinc-500 cursor-not-allowed"
                        : "bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white shadow-violet-500/25 hover:shadow-lg hover:shadow-violet-500/30"
                    )}
                  >
                    {state.polling ? (
                      <span className="flex items-center gap-1.5">
                        <Icons.Refresh className="w-3.5 h-3.5 animate-spin" />
                        等待中
                      </span>
                    ) : (
                      <span className="flex items-center gap-1.5">
                        <Icons.Key className="w-3.5 h-3.5" />
                        开始认证
                      </span>
                    )}
                  </button>
                </div>

                <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">{provider.hint}</p>

                {provider.id === "gemini-cli" && (
                  <div className="mb-3">
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      项目 ID (可选)
                    </label>
                    <input
                      type="text"
                      value={state.projectId || ""}
                      onChange={(e) => updateProviderState(provider.id, { projectId: e.target.value })}
                      placeholder="留空将自动选择第一个可用项目"
                      className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
                    />
                  </div>
                )}

                {state.url && (
                  <div className="mb-3 p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg border border-dashed border-slate-200 dark:border-slate-600">
                    <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">授权链接:</div>
                    <div className="text-xs font-medium text-slate-700 dark:text-slate-300 break-all mb-2">{state.url}</div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => copyLink(state.url)}
                        className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-600 dark:text-slate-400 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded hover:bg-slate-50 dark:hover:bg-slate-600 transition-all"
                      >
                        <Icons.Copy className="w-3 h-3" />
                        复制
                      </button>
                      <button
                        onClick={() => window.open(state.url, "_blank", "noopener,noreferrer")}
                        className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-600 dark:text-slate-400 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded hover:bg-slate-50 dark:hover:bg-slate-600 transition-all"
                      >
                        <Icons.ExternalLink className="w-3 h-3" />
                        打开
                      </button>
                    </div>
                  </div>
                )}

                {canSubmitCallback && (
                  <div className="mb-3">
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      回调 URL (远程模式)
                    </label>
                    <input
                      type="text"
                      value={state.callbackUrl || ""}
                      onChange={(e) => updateProviderState(provider.id, { callbackUrl: e.target.value, callbackStatus: undefined, callbackError: undefined })}
                      placeholder="http://localhost:1455/auth/callback?code=...&state=..."
                      className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 mb-2"
                    />
                    <button
                      onClick={() => submitCallback(provider.id as CallbackProvider)}
                      disabled={state.callbackSubmitting}
                      className={cn(
                        "px-3 py-1.5 text-xs font-medium rounded-lg transition-all",
                        state.callbackSubmitting
                          ? "bg-slate-100 dark:bg-slate-700 text-slate-400 cursor-not-allowed"
                          : "bg-slate-200 dark:bg-slate-600 hover:bg-slate-300 dark:hover:bg-slate-500 text-slate-700 dark:text-slate-200"
                      )}
                    >
                      {state.callbackSubmitting ? "提交中..." : "提交回调"}
                    </button>
                    {state.callbackStatus === "success" && (
                      <div className="mt-2 text-xs text-emerald-600 dark:text-emerald-400">回调已提交，等待认证...</div>
                    )}
                    {state.callbackStatus === "error" && (
                      <div className="mt-2 text-xs text-red-600 dark:text-red-400">提交失败: {state.callbackError}</div>
                    )}
                  </div>
                )}

                {state.status && state.status !== "idle" && (
                  <div className={cn(
                    "text-xs font-medium px-2 py-1 rounded",
                    state.status === "success" && "bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400",
                    state.status === "error" && "bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400",
                    state.status === "waiting" && "bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400",
                  )}>
                    {state.status === "success" && "认证成功！"}
                    {state.status === "error" && `认证失败: ${state.error || ""}`}
                    {state.status === "waiting" && "等待认证中..."}
                  </div>
                )}
              </div>
            );
          })}

          {/* Vertex JSON Import */}
          <div className="bg-white dark:bg-zinc-900 rounded-lg border border-slate-200 dark:border-zinc-800 p-4 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-slate-50 dark:bg-slate-700 rounded-lg text-indigo-500">
                  <Icons.Upload className="w-5 h-5" />
                </div>
                <h3 className="font-semibold text-slate-900 dark:text-slate-100">Vertex JSON 登录</h3>
              </div>
              <button
                onClick={handleVertexImport}
                disabled={vertexState.loading}
                className={cn(
                  "px-4 py-2 text-sm font-medium rounded-lg transition-all shadow-sm",
                  vertexState.loading
                    ? "bg-zinc-200 dark:bg-zinc-700 text-zinc-400 cursor-not-allowed"
                    : "bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-emerald-500/25 hover:shadow-lg hover:shadow-emerald-500/30"
                )}
              >
                {vertexState.loading ? (
                  <span className="flex items-center gap-1.5">
                    <Icons.Refresh className="w-3.5 h-3.5 animate-spin" />
                    导入中
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5">
                    <Icons.Upload className="w-3.5 h-3.5" />
                    导入
                  </span>
                )}
              </button>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
              上传 Google 服务账号 JSON，自动写入认证文件。
            </p>

            <div className="mb-3">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                目标区域 (可选)
              </label>
              <input
                type="text"
                value={vertexState.location}
                onChange={(e) => setVertexState((prev) => ({ ...prev, location: e.target.value }))}
                placeholder="us-central1"
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="mb-3">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                服务账号密钥 JSON
              </label>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleVertexFilePick}
                  className="px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-600 transition-all"
                >
                  选择文件
                </button>
                <span className={cn(
                  "flex-1 px-3 py-2 text-xs border border-slate-200 dark:border-slate-600 rounded-lg bg-slate-50 dark:bg-slate-700 truncate",
                  vertexState.fileName ? "text-slate-700 dark:text-slate-300" : "text-slate-400 dark:text-slate-500"
                )}>
                  {vertexState.fileName || "尚未选择文件"}
                </span>
              </div>
              <input
                ref={vertexFileInputRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={handleVertexFileChange}
              />
            </div>

            {vertexState.error && (
              <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/30 px-2 py-1 rounded mb-2">
                {vertexState.error}
              </div>
            )}

            {vertexState.result && (
              <div className="p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg border border-slate-200 dark:border-slate-600">
                <div className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">凭证已保存</div>
                <div className="space-y-1 text-xs">
                  {vertexState.result.projectId && (
                    <div className="flex justify-between">
                      <span className="text-slate-500 dark:text-slate-400">项目 ID:</span>
                      <span className="text-slate-700 dark:text-slate-300">{vertexState.result.projectId}</span>
                    </div>
                  )}
                  {vertexState.result.email && (
                    <div className="flex justify-between">
                      <span className="text-slate-500 dark:text-slate-400">服务账号:</span>
                      <span className="text-slate-700 dark:text-slate-300">{vertexState.result.email}</span>
                    </div>
                  )}
                  {vertexState.result.location && (
                    <div className="flex justify-between">
                      <span className="text-slate-500 dark:text-slate-400">区域:</span>
                      <span className="text-slate-700 dark:text-slate-300">{vertexState.result.location}</span>
                    </div>
                  )}
                  {vertexState.result.authFile && (
                    <div className="flex justify-between">
                      <span className="text-slate-500 dark:text-slate-400">存储状态:</span>
                      <span className="text-emerald-600 dark:text-emerald-400">{vertexState.result.authFile}</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* iFlow Cookie Login */}
          <div className="bg-white dark:bg-zinc-900 rounded-lg border border-slate-200 dark:border-zinc-800 p-4 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-slate-50 dark:bg-slate-700 rounded-lg text-pink-500">
                  <Icons.Cookie className="w-5 h-5" />
                </div>
                <h3 className="font-semibold text-slate-900 dark:text-slate-100">iFlow Cookie 登录</h3>
              </div>
              <button
                onClick={submitIflowCookie}
                disabled={iflowCookie.loading}
                className={cn(
                  "px-4 py-2 text-sm font-medium rounded-lg transition-all shadow-sm",
                  iflowCookie.loading
                    ? "bg-zinc-200 dark:bg-zinc-700 text-zinc-400 cursor-not-allowed"
                    : "bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white shadow-amber-500/25 hover:shadow-lg hover:shadow-amber-500/30"
                )}
              >
                {iflowCookie.loading ? (
                  <span className="flex items-center gap-1.5">
                    <Icons.Refresh className="w-3.5 h-3.5 animate-spin" />
                    提交中
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5">
                    <Icons.Send className="w-3.5 h-3.5" />
                    提交
                  </span>
                )}
              </button>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">
              直接提交 Cookie 以完成登录（无需打开授权链接）。
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
              提示：需在平台上先创建 Key。
            </p>

            <div className="mb-3">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Cookie 内容
              </label>
              <input
                type="text"
                value={iflowCookie.cookie}
                onChange={(e) => setIflowCookie((prev) => ({ ...prev, cookie: e.target.value }))}
                placeholder="填入BXAuth值 以BXAuth=开头"
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {iflowCookie.error && (
              <div className={cn(
                "text-xs px-2 py-1 rounded mb-2",
                iflowCookie.isDuplicate
                  ? "text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/30"
                  : "text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/30"
              )}>
                {iflowCookie.isDuplicate ? "配置文件重复: " : "登录失败: "}{iflowCookie.error}
              </div>
            )}

            {iflowCookie.result && iflowCookie.result.status === "ok" && (
              <div className="p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg border border-slate-200 dark:border-slate-600">
                <div className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">Cookie 登录结果</div>
                <div className="space-y-1 text-xs">
                  {iflowCookie.result.email && (
                    <div className="flex justify-between">
                      <span className="text-slate-500 dark:text-slate-400">账号:</span>
                      <span className="text-slate-700 dark:text-slate-300">{iflowCookie.result.email}</span>
                    </div>
                  )}
                  {iflowCookie.result.expired && (
                    <div className="flex justify-between">
                      <span className="text-slate-500 dark:text-slate-400">过期时间:</span>
                      <span className="text-slate-700 dark:text-slate-300">{iflowCookie.result.expired}</span>
                    </div>
                  )}
                  {iflowCookie.result.type && (
                    <div className="flex justify-between">
                      <span className="text-slate-500 dark:text-slate-400">类型:</span>
                      <span className="text-slate-700 dark:text-slate-300">{iflowCookie.result.type}</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
