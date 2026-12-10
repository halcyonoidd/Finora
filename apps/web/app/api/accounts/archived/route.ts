
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("finora_access_token")?.value;
    const apiUrl = process.env.FINORA_API_URL;

    if (!token) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 },
      );
    }

    if (!apiUrl) {
      return NextResponse.json(
        { message: "API configuration is missing" },
        { status: 500 },
      );
    }

    const response = await fetch(`${apiUrl}/accounts/archived`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });

    const data = await response.json();

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch {
    return NextResponse.json(
      { message: "Unable to fetch archived accounts" },
      { status: 500 },
    );
  }
}
