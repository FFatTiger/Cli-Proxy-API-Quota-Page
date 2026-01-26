"use client";

import { useState, useRef } from "react";

import { AuthFile } from "@/types/auth";
import { ProviderFilter, ProviderType, QuotaState } from "@/types/quota";
import { ProviderIcon } from "@/components/quota/ProviderIcon";
import { QuotaContent } from "@/components/quota/QuotaContent";
import { QuotaIcons } from "@/components/quota/QuotaIcons";
import { cn } from "@/utils/classnames";

const getCodexPlanBadge = (data: Record<string, unknown> | undefined): { label: string; colorClass: string } | null => {
  if (!data) return null;
  const planType = ((data.plan_type || data.planType || "") as string).toLowerCase();
  if (planType.includes("plus")) {
    return { label: "Plus", colorClass: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300" };
  }
  if (planType.includes("pro")) {
    return { label: "Pro", colorClass: "bg-teal-100 text-teal-700 dark:bg-teal-900/50 dark:text-teal-300" };
  }
  if (planType.includes("team")) {
    return { label: "Team", colorClass: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/50 dark:text-cyan-300" };
  }
  if (planType.includes("enterprise")) {
    return { label: "Enterprise", colorClass: "bg-sky-100 text-sky-700 dark:bg-sky-900/50 dark:text-sky-300" };
  }
  if (planType.includes("free") || planType === "") {
    return { label: "Free", colorClass: "bg-slate-100 text-slate-500 dark:bg-slate-700/50 dark:text-slate-400" };
  }
  return { label: planType, colorClass: "bg-slate-100 text-slate-600 dark:bg-slate-700/50 dark:text-slate-400" };
};

interface ProviderCardProps {
  file: AuthFile;
  provider: ProviderType;
  quota: QuotaState;
  selectedProvider: ProviderFilter;
}

export const ProviderCard = ({ file, provider, quota, selectedProvider }: ProviderCardProps) => {
  const [showTooltip, setShowTooltip] = useState(false);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleMouseEnter = () => {
    hoverTimer.current = setTimeout(() => {
      setShowTooltip(true);
    }, 1000);
  };

  const handleMouseLeave = () => {
    if (hoverTimer.current) {
      clearTimeout(hoverTimer.current);
      hoverTimer.current = null;
    }
    setShowTooltip(false);
  };

  const isRuntimeOnly = file.runtimeOnly;
  const displayName = file.displayName;
  const showProviderBadge = selectedProvider === "all";

  return (
    <div
      className="group bg-white dark:bg-zinc-900 rounded-lg border border-slate-200 dark:border-zinc-800 p-4 shadow-sm hover:shadow-md dark:shadow-slate-900/50 transition-all duration-200 flex flex-col"
    >
      <div className="flex justify-between items-start mb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 bg-slate-50 dark:bg-zinc-800 rounded-lg">
            <ProviderIcon type={provider} />
          </div>
          <div>
            <h3
              className="font-semibold text-slate-900 dark:text-slate-100 text-sm truncate max-w-[130px]"
              title={displayName}
            >
              {displayName}
            </h3>
            <div className="flex items-center gap-1 flex-wrap mt-0.5">
              {showProviderBadge && (
                <span className="text-[10px] text-slate-400 dark:text-slate-500">
                  {provider === "unknown" ? file.type || "未知" : provider}
                </span>
              )}
              {provider === "codex" && !quota.loading && !quota.error && (() => {
                const badge = getCodexPlanBadge(quota.data as Record<string, unknown> | undefined);
                const isLimitReached = (quota.data as any)?.rate_limit?.limit_reached || (quota.data as any)?.rateLimit?.limit_reached;
                
                return (
                  <>
                    {badge && (
                      <span className={cn("text-[10px] font-medium px-1.5 py-0.5 rounded", badge.colorClass)}>
                        {badge.label}
                      </span>
                    )}
                    {isLimitReached && (
                      <span className="text-[10px] font-bold text-red-500 dark:text-red-400 bg-red-50 dark:bg-red-900/30 px-1.5 py-0.5 rounded">
                        已达上限
                      </span>
                    )}
                  </>
                );
              })()}
              {isRuntimeOnly && (
                <span className="text-[10px] text-amber-500 dark:text-amber-400">
                  RT
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center">
          {quota.loading && (
            <div className="w-3.5 h-3.5 border-2 border-slate-200 dark:border-slate-600 border-t-blue-500 rounded-full animate-spin" />
          )}
          {!quota.loading && quota.error && (
            <div className="text-red-400" title={quota.error}>
              <QuotaIcons.Alert className="w-3.5 h-3.5" />
            </div>
          )}
          {!quota.loading && !quota.error && (
            <div className="text-emerald-400">
              <QuotaIcons.Check className="w-3.5 h-3.5" />
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 min-h-[36px]">
        {quota.loading ? (
          <div className="space-y-2 animate-pulse">
            <div className="h-1.5 bg-slate-100 dark:bg-zinc-800 rounded w-2/3"></div>
            <div className="h-1.5 bg-slate-100 dark:bg-zinc-800 rounded w-1/2"></div>
          </div>
        ) : quota.error ? (
          <div className="text-[11px] text-red-500 dark:text-red-400 break-words line-clamp-2">
            {quota.error}
          </div>
        ) : (
          <QuotaContent type={provider} data={quota.data || {}} />
        )}
      </div>

      <div className="mt-3 pt-2 border-t border-slate-100 dark:border-zinc-800 flex justify-between items-center">
        <span className="text-[9px] text-slate-300 dark:text-slate-600 group-hover:text-slate-400 dark:group-hover:text-slate-500 transition-colors truncate max-w-[80px]" title={file.authIndex}>
          #{file.authIndex?.slice(-6) || "-"}
        </span>
        <div 
          className="relative flex items-center gap-3"
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
        >
          <div
            className={cn(
              "absolute top-full right-0 mt-2 w-60 p-2.5 rounded-lg border z-50 shadow-xl transition-all duration-200 ease-out origin-top-right cursor-default",
              "bg-white/95 dark:bg-zinc-900/95 backdrop-blur-sm border-slate-200/60 dark:border-zinc-700/60",
              showTooltip
                ? "opacity-100 scale-100 translate-y-0 visible"
                : "opacity-0 scale-95 -translate-y-1 invisible pointer-events-none"
            )}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Results</span>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <QuotaIcons.Check className="w-3 h-3 text-emerald-500" />
                  <span className="text-[11px] font-mono font-medium text-emerald-600 dark:text-emerald-400">
                    {quota.successCount || 0}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <QuotaIcons.X className="w-3 h-3 text-rose-500" />
                  <span className="text-[11px] font-mono font-medium text-rose-600 dark:text-rose-400">
                    {quota.failureCount || 0}
                  </span>
                </div>
              </div>
            </div>
            {file.statusMessage && (
              <pre className="mt-2 font-mono text-[10px] leading-tight text-slate-600 dark:text-slate-300 bg-slate-50/50 dark:bg-zinc-800/30 rounded p-1.5 whitespace-pre-wrap break-all border border-slate-100 dark:border-zinc-800/50">
                {file.statusMessage}
              </pre>
            )}
          </div>
          <div className="flex items-center gap-1 cursor-default">
            <QuotaIcons.Check className="w-3 h-3 text-emerald-500/70 dark:text-emerald-500/60" />
            <span className="text-[10px] text-slate-400 dark:text-slate-500 font-medium">
              {quota.successCount || 0}
            </span>
          </div>
          <div className="flex items-center gap-1 cursor-default">
            <QuotaIcons.X className="w-3 h-3 text-red-500/70 dark:text-red-500/60" />
            <span className="text-[10px] text-slate-400 dark:text-slate-500 font-medium">
              {quota.failureCount || 0}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
