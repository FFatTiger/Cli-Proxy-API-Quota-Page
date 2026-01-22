"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ProviderTabs } from "@/components/quota/ProviderTabs";
import { ProviderCard } from "@/components/quota/ProviderCard";
import { QuotaIcons } from "@/components/quota/QuotaIcons";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { useQuota } from "@/hooks/useQuota";
import { getProviderType } from "@/services/quota/providers";
import { ProviderFilter } from "@/types/quota";
import { cn } from "@/utils/classnames";

const PROVIDER_TABS: { key: ProviderFilter; label: string }[] = [
  { key: "all", label: "全部" },
  { key: "antigravity", label: "Antigravity" },
  { key: "codex", label: "Codex" },
  { key: "gemini-cli", label: "Gemini CLI" },
];

export default function QuotaPage() {
  const { authFiles, quotas, globalLoading, globalError, autoRefresh, setAutoRefresh, loadAuthFiles } = useQuota();
  const [selectedProvider, setSelectedProvider] = useState<ProviderFilter>("all");

  const sortedFiles = useMemo(() => {
    const filtered = selectedProvider === "all"
      ? authFiles
      : authFiles.filter((f) => getProviderType(f) === selectedProvider);
    return [...filtered].sort((a, b) => {
      const pA = getProviderType(a);
      const pB = getProviderType(b);
      if (pA !== pB) return pA.localeCompare(pB);
      return a.displayName.localeCompare(b.displayName);
    });
  }, [authFiles, selectedProvider]);

  const providerCounts = useMemo(() => {
    const counts: Record<ProviderFilter, number> = {
      all: authFiles.length,
      antigravity: 0,
      codex: 0,
      "gemini-cli": 0,
    };
    authFiles.forEach((f) => {
      const p = getProviderType(f);
      if (p === "antigravity" || p === "codex" || p === "gemini-cli") {
        counts[p] += 1;
      }
    });
    return counts;
  }, [authFiles]);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-slate-100 font-sans selection:bg-blue-100 dark:selection:bg-blue-900">
      <div className="px-4 sm:px-6 py-4">
        <div className="flex flex-wrap justify-between items-center gap-2 sm:gap-4 mb-4">
          <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
            配额管理
          </h1>

          <div className="flex items-center gap-1 sm:gap-2">
            <Link
              href="/oauth"
              className="p-1.5 sm:p-2 text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded transition-all"
              title="OAuth 登录"
            >
              <QuotaIcons.Key className="w-4 h-4" />
            </Link>

            <ThemeToggle
              className="p-1.5 sm:p-2 text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded transition-all"
            />

            <button
              onClick={() => setAutoRefresh(!autoRefresh)}
              className={cn(
                "hidden sm:block px-3 py-1.5 text-xs font-medium rounded border transition-all",
                autoRefresh
                  ? "bg-blue-50 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-700"
                  : "text-slate-500 dark:text-slate-400 border-slate-200 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-slate-800",
              )}
            >
              自动刷新 {autoRefresh ? "开" : "关"}
            </button>

            <button
              onClick={() => loadAuthFiles(true)}
              disabled={globalLoading}
              className="p-1.5 sm:p-2 text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded transition-all"
              title="刷新"
            >
              <QuotaIcons.Refresh
                className={cn("w-4 h-4", globalLoading && "animate-spin")}
              />
            </button>
          </div>
        </div>

        <ProviderTabs
          tabs={PROVIDER_TABS}
          selected={selectedProvider}
          counts={providerCounts}
          onSelect={setSelectedProvider}
        />

        {globalError && (
          <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/30 border border-red-100 dark:border-red-800 rounded-lg flex items-start gap-2 text-red-800 dark:text-red-300 text-sm">
            <QuotaIcons.Alert className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <span className="font-medium">加载失败:</span> {globalError}
            </div>
          </div>
        )}

        {!globalLoading && authFiles.length === 0 && !globalError && (
          <div className="text-center py-12">
            <QuotaIcons.Server className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
            <p className="text-sm text-slate-500 dark:text-slate-400">未找到服务，请检查配置</p>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-5">
          {sortedFiles.map((file) => {
            const provider = getProviderType(file);
            const quota = quotas[file.authIndex] || { loading: true };

            return (
              <ProviderCard
                key={file.authIndex}
                file={file}
                provider={provider}
                quota={quota}
                selectedProvider={selectedProvider}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
