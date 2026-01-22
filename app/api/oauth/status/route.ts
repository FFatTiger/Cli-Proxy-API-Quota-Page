import { NextRequest, NextResponse } from "next/server";

const API_BASE_URL = process.env.API_BASE_URL || "";
const API_MANAGEMENT_KEY = process.env.API_MANAGEMENT_KEY || "";

export async function GET(request: NextRequest) {
  if (!API_BASE_URL || !API_MANAGEMENT_KEY) {
    return NextResponse.json(
      { error: "Server configuration missing" },
      { status: 500 }
    );
  }

  try {
    const { searchParams } = new URL(request.url);
    const state = searchParams.get("state");

    if (!state) {
      return NextResponse.json(
        { error: "State parameter is required" },
        { status: 400 }
      );
    }

    const response = await fetch(
      `${API_BASE_URL}/get-auth-status?state=${encodeURIComponent(state)}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${API_MANAGEMENT_KEY}`,
          "Content-Type": "application/json",
        },
      }
    );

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
