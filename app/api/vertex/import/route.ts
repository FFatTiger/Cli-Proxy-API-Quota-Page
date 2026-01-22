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
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const location = formData.get("location") as string | null;

    if (!file) {
      return NextResponse.json(
        { error: "File is required" },
        { status: 400 }
      );
    }

    if (!file.name.endsWith(".json")) {
      return NextResponse.json(
        { error: "Only JSON files are allowed" },
        { status: 400 }
      );
    }

    const backendFormData = new FormData();
    backendFormData.append("file", file);
    if (location) {
      backendFormData.append("location", location);
    }

    const response = await fetch(`${API_BASE_URL}/vertex/import`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${API_MANAGEMENT_KEY}`,
      },
      body: backendFormData,
    });

    if (!response.ok) {
      const text = await response.text();
      return NextResponse.json(
        { error: `Backend error: ${response.status} ${text}` },
        { status: response.status }
      );
    }

    const data = await response.json();
    
    return NextResponse.json({
      status: "ok",
      projectId: data.project_id,
      email: data.email,
      location: data.location,
      authFile: data["auth-file"] || data.auth_file ? "saved" : undefined,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
