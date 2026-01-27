"use client";

import { ProviderFilter } from "@/types/quota";
import { cn } from "@/utils/classnames";

interface ProviderTab {
  key: ProviderFilter;
  label: string;
}

interface ProviderTabsProps {
  tabs: ProviderTab[];
  selected: ProviderFilter;
  counts: Record<ProviderFilter, number>;
  onSelect: (value: ProviderFilter) => void;
}

export const ProviderTabs = ({ tabs, selected, counts, onSelect }: ProviderTabsProps) => {
  return (
    <div className="overflow-x-auto overflow-y-hidden mb-4 border-b border-slate-200 dark:border-zinc-800 -mx-4 px-4 sm:mx-0 sm:px-0">
      <div className="flex items-center gap-1 min-w-max">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => onSelect(tab.key)}
            className={cn(
              "px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium border-b-2 transition-all -mb-px whitespace-nowrap",
              selected === tab.key
                ? "text-blue-600 dark:text-blue-400 border-blue-600 dark:border-blue-400"
                : "text-slate-500 dark:text-slate-400 border-transparent hover:text-slate-700 dark:hover:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600",
            )}
          >
            {tab.label}
            <span className={cn(
              "ml-1 sm:ml-1.5 text-[10px] sm:text-xs px-1 sm:px-1.5 py-0.5 rounded-full",
              selected === tab.key
                ? "bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300"
                : "bg-slate-100 dark:bg-zinc-900 text-slate-500 dark:text-slate-400",
            )}>
              {counts[tab.key] || 0}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};
