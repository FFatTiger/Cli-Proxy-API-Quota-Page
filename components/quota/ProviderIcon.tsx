"use client";

import { ProviderType } from "@/types/quota";
import { QuotaIcons } from "@/components/quota/QuotaIcons";

export const ProviderIcon = ({ type }: { type: ProviderType }) => {
  switch (type) {
    case "antigravity":
      return <QuotaIcons.Antigravity className="w-4 h-4" />;
    case "codex":
      return <QuotaIcons.OpenAI className="w-4 h-4 text-emerald-500" />;
    case "gemini-cli":
      return <QuotaIcons.Cloud className="w-4 h-4 text-blue-500" />;
    default:
      return <QuotaIcons.Server className="w-4 h-4 text-slate-400" />;
  }
};
