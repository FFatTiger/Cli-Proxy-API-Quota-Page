import { NextRequest, NextResponse } from "next/server";

const API_BASE_URL = process.env.API_BASE_URL || "";
const API_MANAGEMENT_KEY = process.env.API_MANAGEMENT_KEY || "";

type OAuthProvider = "codex" | "anthropic" | "antigravity" | "gemini-cli" | "qwen";

const WEBUI_SUPPORTED: OAuthProvider[] = ["codex", "anthropic", "antigravity", "gemini-cli"];

export async function POST(request: NextRequest) {
  if (!API_BASE_URL || !API_MANAGEMENT_KEY) {
    return NextResponse.json(
      { error: "Server configuration missing" },
      { status: 500 }
    );
  }

  try {
    const body = await request.json();
    const provider = body.provider as OAuthProvider;
    const projectId = body.projectId as string | undefined;

    if (!provider) {
      return NextResponse.json(
        { error: "Provider is required" },
        { status: 400 }
      );
    }

    const validProviders: OAuthProvider[] = ["codex", "anthropic", "antigravity", "gemini-cli", "qwen"];
    if (!validProviders.includes(provider)) {
      return NextResponse.json(
        { error: "Invalid provider" },
        { status: 400 }
      );
    }

    const params = new URLSearchParams();
    if (WEBUI_SUPPORTED.includes(provider)) {
      params.set("is_webui", "true");
    }
    if (provider === "gemini-cli" && projectId) {
      params.set("project_id", projectId);
    }

    const queryString = params.toString();
    const url = `${API_BASE_URL}/${provider}-auth-url${queryString ? `?${queryString}` : ""}`;

    const response = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${API_MANAGEMENT_KEY}`,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      const text = await response.text();
      return NextResponse.json(
        { error: `Backend error: ${response.status} ${text}` },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
