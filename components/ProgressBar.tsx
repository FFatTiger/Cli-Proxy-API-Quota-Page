"use client";

import { SVGProps } from "react";

const cn = (...classes: (string | undefined | null | false)[]) => {
  return classes.filter(Boolean).join(" ");
};

const RefreshIcon = (props: SVGProps<SVGSVGElement>) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    {...props}
  >
    <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
    <path d="M21 3v5h-5" />
  </svg>
);

const formatTime = (isoString?: string | number) => {
  if (!isoString) return "--";
  const date =
    typeof isoString === "number"
      ? new Date(isoString * 1000)
      : new Date(isoString);
  return new Intl.DateTimeFormat("zh-CN", {
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    hour12: false,
  }).format(date);
};

const formatCountdown = (isoString?: string | number): string | null => {
  if (!isoString) return null;
  const date =
    typeof isoString === "number"
      ? new Date(isoString * 1000)
      : new Date(isoString);
  const now = new Date();
  const diffMs = date.getTime() - now.getTime();

  if (diffMs <= 0) return null;

  const diffMinutes = Math.floor(diffMs / (1000 * 60));
  const diffHours = diffMs / (1000 * 60 * 60);
  const diffDays = Math.floor(diffHours / 24);
  const remainingHours = Math.floor(diffHours % 24);

  if (diffDays >= 1) {
    return remainingHours > 0 ? `${diffDays}d${remainingHours}h` : `${diffDays}d`;
  }

  if (diffHours >= 1) {
    return `${diffHours.toFixed(1)}h`;
  }

  return `${diffMinutes}m`;
};

const getTextColor = (colorClass: string) => {
  if (colorClass.includes("red")) return "text-red-400";
  if (colorClass.includes("amber")) return "text-amber-400";
  if (colorClass.includes("emerald")) return "text-emerald-400";
  if (colorClass.includes("blue")) return "text-blue-400";
  return "text-slate-400";
};

export interface ProgressBarProps {
  percent: number;
  colorClass?: string;
  label?: string;
  valueLabel?: string;
  resetTime?: string | number;
}

export const ProgressBar = ({
  percent,
  colorClass = "bg-blue-500/80",
  label,
  valueLabel,
  resetTime,
}: ProgressBarProps) => {
  const textColor = getTextColor(colorClass);
  const countdown = formatCountdown(resetTime);
  const fullTime = resetTime ? formatTime(resetTime) : null;

  return (
    <div className="mb-2 last:mb-0">
      <div className="flex justify-between items-center mb-1">
        <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[70px]">
          {label}
        </span>
        <div className="flex items-center gap-1">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
            {valueLabel || `${Math.round(percent)}%`}
          </span>
          {countdown && (
            <>
              <span className="text-xs text-slate-300 dark:text-slate-600">·</span>
              <span
                className={cn(
                  "text-xs font-medium cursor-default",
                  textColor
                )}
                title={fullTime || undefined}
              >
                {countdown}
              </span>
            </>
          )}
        </div>
      </div>
      <div className="w-full bg-slate-100 dark:bg-zinc-800 rounded-full h-1 overflow-hidden">
        <div
          className={cn(
            "h-full rounded-full transition-all duration-500 ease-out",
            colorClass
          )}
          style={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
        />
      </div>
    </div>
  );
};

export const getColorClass = (fraction: number, variant: "default" | "blue" = "default") => {
  if (fraction < 0.2) return "bg-red-400/80";
  if (fraction < 0.5) return "bg-amber-400/80";
  return variant === "blue" ? "bg-blue-400/80" : "bg-emerald-400/80";
};
