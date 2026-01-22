import { NextRequest, NextResponse } from "next/server";

const API_BASE_URL = process.env.API_BASE_URL || "";
const API_MANAGEMENT_KEY = process.env.API_MANAGEMENT_KEY || "";

export async function POST(request: NextRequest) {
  if (!API_BASE_URL || !API_MANAGEMENT_KEY) {
    return NextResponse.json(
      { error: "Server configuration missing" },
      { status: 500 }
    );
  }

  try {
    const body = await request.json();
    const cookie = body.cookie as string;

    if (!cookie) {
      return NextResponse.json(
        { error: "Cookie is required" },
        { status: 400 }
      );
    }

    const response = await fetch(`${API_BASE_URL}/iflow-auth-url`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${API_MANAGEMENT_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ cookie }),
    });

    if (!response.ok) {
      const text = await response.text();
      if (response.status === 409) {
        return NextResponse.json(
          { status: "error", error: "Configuration file already exists (duplicate)", isDuplicate: true },
          { status: 409 }
        );
      }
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
