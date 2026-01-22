"use client";

import { ProgressBar, getColorClass } from "@/components/ProgressBar";
import { BucketData, ModelData, ProviderType, QuotaData, RateLimitWindow } from "@/types/quota";
import { normalizeFraction } from "@/utils/normalize";

const ANTIGRAVITY_GROUPS = [
  {
    id: "claude",
    label: "Claude",
    patterns: ["claude", "gpt-oss"],
  },
  {
    id: "gemini-3",
    label: "Gemini 3",
    patterns: ["gemini-3", "gemini-2.5"],
  },
];

const aggregateAntigravityModels = (models: Record<string, ModelData>) => {
  const groups: { id: string; label: string; fraction: number; resetTime?: string | number }[] = [];

  for (const group of ANTIGRAVITY_GROUPS) {
    let minFraction = Infinity;
    let earliestResetTime: string | number | undefined;
    let hasMatch = false;

    for (const [modelId, model] of Object.entries(models)) {
      const matchesGroup = group.patterns.some((pattern) =>
        modelId.toLowerCase().includes(pattern.toLowerCase())
      );
      if (!matchesGroup) continue;

      hasMatch = true;
      const info = model.quotaInfo || model.quota_info || {};
      const fraction = normalizeFraction(
        info.remaining_fraction ?? info.remainingFraction ?? info.remaining
      );
      const resetTime = info.resetTime || info.reset_time;

      if (fraction < minFraction) {
        minFraction = fraction;
        earliestResetTime = resetTime;
      }
    }

    if (hasMatch) {
      groups.push({
        id: group.id,
        label: group.label,
        fraction: minFraction === Infinity ? 1 : minFraction,
        resetTime: earliestResetTime,
      });
    }
  }

  return groups;
};

export const QuotaContent = ({ type, data }: { type: ProviderType; data: QuotaData }) => {
  if (!data) return null;

  if (type === "antigravity") {
    const models = data.models || {};
    const groups = aggregateAntigravityModels(models);

    return (
      <div className="space-y-2">
        {groups.map((group) => (
          <ProgressBar
            key={group.id}
            label={group.label}
            valueLabel={`${Math.round(group.fraction * 100)}%`}
            percent={group.fraction * 100}
            resetTime={group.resetTime}
            colorClass={getColorClass(group.fraction)}
          />
        ))}
        {groups.length === 0 && (
          <div className="text-[11px] text-slate-400 dark:text-slate-500 italic">
            暂无配额信息
          </div>
        )}
      </div>
    );
  }

  if (type === "codex") {
    const rateLimit = data.rate_limit || data.rateLimit;
    if (!rateLimit)
      return <div className="text-[11px] text-slate-400 dark:text-slate-500">暂无数据</div>;

    const renderWindow = (windowData: RateLimitWindow | undefined, label: string) => {
      if (!windowData) return null;
      const usedPercent =
        windowData.used_percent ?? windowData.usedPercent ?? 0;
      const remaining = Math.max(0, 100 - usedPercent);
      const resetAt = windowData.reset_at ?? windowData.resetAt;

      return (
        <ProgressBar
          key={label}
          label={label}
          percent={remaining}
          valueLabel={`${Math.round(remaining)}%`}
          resetTime={resetAt}
          colorClass={getColorClass(remaining / 100)}
        />
      );
    };

    return (
      <div className="space-y-2">
        {rateLimit.limit_reached && (
          <span className="text-[10px] font-bold text-red-500 dark:text-red-400 bg-red-50 dark:bg-red-900/30 px-1.5 py-0.5 rounded inline-block mb-1">
            已达上限
          </span>
        )}
        {renderWindow(
          rateLimit.primary_window || rateLimit.primaryWindow,
          "5小时窗口",
        )}
        {renderWindow(
          rateLimit.secondary_window || rateLimit.secondaryWindow,
          "周窗口",
        )}
      </div>
    );
  }

  if (type === "gemini-cli") {
    const buckets = data.buckets || [];
    if (!buckets.length)
      return (
        <div className="text-[11px] text-slate-400 italic">暂无配额桶</div>
      );

    return (
      <div className="space-y-2">
        {buckets.map((bucket: BucketData, idx: number) => {
          const modelId = bucket.model_id || bucket.modelId;
          const remaining =
            bucket.remaining_fraction ?? bucket.remainingFraction;
          const fraction = normalizeFraction(remaining);
          const resetTime = bucket.reset_time || bucket.resetTime;

          return (
            <ProgressBar
              key={`${modelId}-${idx}`}
              label={modelId}
              percent={fraction * 100}
              valueLabel={`${Math.round(fraction * 100)}%`}
              resetTime={resetTime}
              colorClass={getColorClass(fraction)}
            />
          );
        })}
      </div>
    );
  }

  return <div className="text-[11px] text-slate-400">未知数据格式</div>;
};
