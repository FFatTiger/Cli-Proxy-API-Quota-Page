"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ProviderTabs } from "@/components/quota/ProviderTabs";
import { ProviderCard } from "@/components/quota/ProviderCard";
import { QuotaIcons } from "@/components/quota/QuotaIcons";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { useQuota } from "@/hooks/useQuota";
import { getProviderType } from "@/services/quota/providers";
import { ProviderFilter, QuotaState } from "@/types/quota";
import { cn } from "@/utils/classnames";
import { normalizeFraction } from "@/utils/normalize";

const PROVIDER_TABS: { key: ProviderFilter; label: string }[] = [
  { key: "all", label: "全部" },
  { key: "antigravity", label: "Antigravity" },
  { key: "codex", label: "Codex" },
  { key: "gemini-cli", label: "Gemini CLI" },
];

type SortOption =
  | "default"
  | "ag_claude_quota"
  | "ag_claude_refresh"
  | "ag_gemini_quota"
  | "ag_gemini_refresh"
  | "codex_5h_quota"
  | "codex_5h_refresh"
  | "codex_week_quota"
  | "codex_week_refresh";

const ANTIGRAVITY_SORT_OPTIONS: { key: SortOption; label: string }[] = [
  { key: "default", label: "默认排序" },
  { key: "ag_claude_quota", label: "Claude 总额度" },
  { key: "ag_claude_refresh", label: "Claude 刷新时间" },
  { key: "ag_gemini_quota", label: "Gemini 总额度" },
  { key: "ag_gemini_refresh", label: "Gemini 刷新时间" },
];

const CODEX_SORT_OPTIONS: { key: SortOption; label: string }[] = [
  { key: "default", label: "默认排序" },
  { key: "codex_5h_quota", label: "5小时额度" },
  { key: "codex_5h_refresh", label: "5小时刷新时间" },
  { key: "codex_week_quota", label: "周额度" },
  { key: "codex_week_refresh", label: "周刷新时间" },
];

const ANTIGRAVITY_MODEL_GROUPS = {
  claude: {
    patterns: ["claude", "gpt-oss"],
  },
  gemini: {
    patterns: ["gemini-3", "gemini-2.5"],
  },
} as const;

type AntigravityGroup = keyof typeof ANTIGRAVITY_MODEL_GROUPS;

const parseResetTime = (value?: string | number) => {
  if (value === undefined || value === null) return undefined;
  if (typeof value === "number") return value * 1000;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (/^\d+(\.\d+)?$/.test(trimmed)) {
    return Number(trimmed) * 1000;
  }
  const parsed = new Date(trimmed).getTime();
  return Number.isNaN(parsed) ? undefined : parsed;
};

export default function QuotaPage() {
  const { authFiles, quotas, globalLoading, globalError, autoRefresh, setAutoRefresh, loadAuthFiles } = useQuota();
  const [selectedProvider, setSelectedProvider] = useState<ProviderFilter>("all");
  const [sortOption, setSortOption] = useState<SortOption>("default");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

  const getAntigravityMetrics = (quota: QuotaState | undefined, group: AntigravityGroup) => {
    const models = quota?.data?.models;
    if (!models) return null;

    const patterns = ANTIGRAVITY_MODEL_GROUPS[group].patterns;
    let minFraction = Infinity;
    let selectedResetTime: number | undefined;
    let hasMatch = false;

    for (const [modelId, model] of Object.entries(models)) {
      const matches = patterns.some((pattern) =>
        modelId.toLowerCase().includes(pattern)
      );
      if (!matches) continue;

      const info = model.quotaInfo || model.quota_info;
      if (!info) continue;

      const remaining = info.remaining_fraction ?? info.remainingFraction ?? info.remaining;
      if (remaining === undefined || remaining === null) continue;
      const fraction = normalizeFraction(remaining);
      if (Number.isNaN(fraction)) continue;

      hasMatch = true;
      if (fraction < minFraction) {
        minFraction = fraction;
        selectedResetTime = parseResetTime(info.resetTime ?? info.reset_time);
      }
    }

    if (!hasMatch) return null;
    return { fraction: minFraction, resetTime: selectedResetTime };
  };

  const getCodexMetrics = (quota: QuotaState | undefined, window: "primary" | "secondary") => {
    const rateLimit = quota?.data?.rate_limit || quota?.data?.rateLimit;
    if (!rateLimit) return null;

    const win = window === "primary"
      ? (rateLimit.primary_window || rateLimit.primaryWindow)
      : (rateLimit.secondary_window || rateLimit.secondaryWindow);

    if (!win) return null;

    const used = win.used_percent ?? win.usedPercent;
    const remaining = used === undefined || used === null
      ? undefined
      : Math.max(0, 100 - used);
    const resetTime = parseResetTime(win.reset_at ?? win.resetAt);

    if (remaining === undefined && resetTime === undefined) return null;

    return {
      remaining,
      resetTime,
    };
  };

  const handleSortOptionChange = (option: SortOption) => {
    setSortOption(option);
    // Default directions: refresh time -> asc, quota -> desc
    if (option.includes("refresh")) {
      setSortDirection("asc");
    } else {
      setSortDirection("desc");
    }
  };

  const sortedFiles = useMemo(() => {
    const filtered = selectedProvider === "all"
      ? authFiles
      : authFiles.filter((f) => getProviderType(f) === selectedProvider);
    
    if (selectedProvider === "all" || selectedProvider === "gemini-cli" || sortOption === "default") {
       return [...filtered].sort((a, b) => {
        const pA = getProviderType(a);
        const pB = getProviderType(b);
        if (pA !== pB) return pA.localeCompare(pB);
        return a.displayName.localeCompare(b.displayName);
      });
    }

    return [...filtered].sort((a, b) => {
      const quotaA = quotas[a.authIndex];
      const quotaB = quotas[b.authIndex];

      const compareWithMissing = (valA: number | null | undefined, valB: number | null | undefined, asc: boolean) => {
        if ((valA === null || valA === undefined) && (valB === null || valB === undefined)) return 0;
        if (valA === null || valA === undefined) return 1;
        if (valB === null || valB === undefined) return -1;
        return asc ? valA - valB : valB - valA;
      };

      let result = 0;
      const isAsc = sortDirection === "asc";

      if (selectedProvider === "antigravity") {
        const metricsA_Claude = getAntigravityMetrics(quotaA, "claude");
        const metricsB_Claude = getAntigravityMetrics(quotaB, "claude");
        const metricsA_Gemini = getAntigravityMetrics(quotaA, "gemini");
        const metricsB_Gemini = getAntigravityMetrics(quotaB, "gemini");

        switch (sortOption) {
          case "ag_claude_quota":
            result = compareWithMissing(metricsA_Claude?.fraction, metricsB_Claude?.fraction, isAsc);
            break;
          case "ag_claude_refresh":
            result = compareWithMissing(metricsA_Claude?.resetTime, metricsB_Claude?.resetTime, isAsc);
            break;
          case "ag_gemini_quota":
            result = compareWithMissing(metricsA_Gemini?.fraction, metricsB_Gemini?.fraction, isAsc);
            break;
          case "ag_gemini_refresh":
            result = compareWithMissing(metricsA_Gemini?.resetTime, metricsB_Gemini?.resetTime, isAsc);
            break;
        }
      } else if (selectedProvider === "codex") {
        const metricsA_Pri = getCodexMetrics(quotaA, "primary");
        const metricsB_Pri = getCodexMetrics(quotaB, "primary");
        const metricsA_Sec = getCodexMetrics(quotaA, "secondary");
        const metricsB_Sec = getCodexMetrics(quotaB, "secondary");

        switch (sortOption) {
          case "codex_5h_quota":
            result = compareWithMissing(metricsA_Pri?.remaining, metricsB_Pri?.remaining, isAsc);
            break;
          case "codex_5h_refresh":
            result = compareWithMissing(metricsA_Pri?.resetTime, metricsB_Pri?.resetTime, isAsc);
            break;
          case "codex_week_quota":
            result = compareWithMissing(metricsA_Sec?.remaining, metricsB_Sec?.remaining, isAsc);
            break;
          case "codex_week_refresh":
            result = compareWithMissing(metricsA_Sec?.resetTime, metricsB_Sec?.resetTime, isAsc);
            break;
        }
      }

      if (result !== 0) return result;
      return a.displayName.localeCompare(b.displayName);
    });
  }, [authFiles, selectedProvider, sortOption, sortDirection, quotas]);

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

          <div className="flex flex-wrap items-center gap-1 sm:gap-2">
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

            {(selectedProvider === "antigravity" || selectedProvider === "codex") && (
              <>
                <select
                  value={sortOption}
                  onChange={(e) => handleSortOptionChange(e.target.value as SortOption)}
                  className="p-1.5 sm:p-2 text-xs font-medium text-slate-500 dark:text-slate-400 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded transition-all hover:text-blue-600 dark:hover:text-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
                >
                  {(selectedProvider === "antigravity" ? ANTIGRAVITY_SORT_OPTIONS : CODEX_SORT_OPTIONS).map((opt) => (
                    <option key={opt.key} value={opt.key}>
                      {opt.label}
                    </option>
                  ))}
                </select>

                <button
                  onClick={() => setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"))}
                  disabled={sortOption === "default"}
                  className={cn(
                    "p-1.5 sm:p-2 text-slate-500 dark:text-slate-400 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded transition-all",
                    sortOption === "default"
                      ? "opacity-50 cursor-not-allowed"
                      : "hover:text-blue-600 dark:hover:text-blue-400"
                  )}
                  title={sortDirection === "asc" ? "升序" : "降序"}
                >
                  {sortDirection === "asc" ? (
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                      <path d="m3 8 4-4 4 4"/>
                      <path d="M7 4v16"/>
                      <path d="M11 12h10"/>
                      <path d="M11 16h10"/>
                      <path d="M11 20h10"/>
                    </svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                      <path d="m3 16 4 4 4-4"/>
                      <path d="M7 20V4"/>
                      <path d="M11 5h10"/>
                      <path d="M11 9h10"/>
                      <path d="M11 13h10"/>
                    </svg>
                  )}
                </button>
              </>
            )}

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
          onSelect={(p) => {
            setSelectedProvider(p);
            setSortOption("default");
            setSortDirection("desc");
          }}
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
