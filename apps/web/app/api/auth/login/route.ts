
import { NextRequest, NextResponse } from "next/server";

type LoginResponse = {
  accessToken: string;
  tokenType: string;
  user: {
    id: string;
    name: string;
    email: string;
    preferredCurrency: string;
    locale: string | null;
    createdAt: string;
  };
};

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const apiUrl = process.env.FINORA_API_URL;

    if (!apiUrl) {
      return NextResponse.json(
        { message: "API configuration is missing" },
        { status: 500 },
      );
    }

    const response = await fetch(`${apiUrl}/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        { message: data.message ?? "Login failed" },
        { status: response.status },
      );
    }

    const result = data as LoginResponse;

    if (!result.accessToken || !result.user) {
      return NextResponse.json(
        { message: "Invalid authentication response" },
        { status: 502 },
      );
    }

    const res = NextResponse.json({
      user: result.user,
    });

    res.cookies.set("finora_access_token", result.accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 15 * 60,
    });

    return res;
  } catch {
    return NextResponse.json(
      { message: "Unable to connect to the authentication service" },
      { status: 500 },
    );
  }
}
