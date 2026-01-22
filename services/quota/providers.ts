import { AuthFile } from "@/types/auth";
import { ProviderType } from "@/types/quota";
import { fetchAntigravityQuota } from "@/services/quota/antigravity";
import { fetchCodexQuota } from "@/services/quota/codex";
import { fetchGeminiCliQuota } from "@/services/quota/geminiCli";

export const getProviderType = (file: AuthFile): ProviderType => {
  const type = (file.type || file.provider || "").toLowerCase();
  if (type.includes("antigravity")) return "antigravity";
  if (type.includes("codex")) return "codex";
  if (type.includes("gemini") && type.includes("cli")) return "gemini-cli";
  return "unknown";
};

export const fetchQuotaForFile = async (file: AuthFile) => {
  const provider = getProviderType(file);
  if (provider === "antigravity") return fetchAntigravityQuota(file);
  if (provider === "codex") return fetchCodexQuota(file);
  if (provider === "gemini-cli") return fetchGeminiCliQuota(file);
  throw new Error(`Unsupported provider: ${provider}`);
};
