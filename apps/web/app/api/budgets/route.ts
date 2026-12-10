import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

async function getAuthContext() {
  const cookieStore = await cookies();
  const token = cookieStore.get("finora_access_token")?.value;
  const apiUrl = process.env.FINORA_API_URL;

  if (!token) {
    return { error: "Unauthorized", status: 401 as const };
  }

  if (!apiUrl) {
    return { error: "API configuration is missing", status: 500 as const };
  }

  return { token, apiUrl };
}

export async function GET(request: NextRequest) {
  try {
    const auth = await getAuthContext();
    if ("error" in auth) {
      return NextResponse.json(
        { message: auth.error },
        { status: auth.status },
      );
    }

    const month = request.nextUrl.searchParams.get("month");
    const query = month ? "?month=" + encodeURIComponent(month) : "";
    const response = await fetch(auth.apiUrl + "/budgets" + query, {
      headers: { Authorization: "Bearer " + auth.token },
      cache: "no-store",
    });
    const data = await response.json().catch(() => ({}));
    const result = NextResponse.json(data, { status: response.status });

    if (response.status === 401) {
      result.cookies.delete("finora_access_token");
    }
    return result;
  } catch {
    return NextResponse.json(
      { message: "Unable to connect to the finance service" },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await getAuthContext();
    if ("error" in auth) {
      return NextResponse.json(
        { message: auth.error },
        { status: auth.status },
      );
    }

    const body = await request.json();
    const response = await fetch(auth.apiUrl + "/budgets", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + auth.token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    const data = await response.json().catch(() => ({}));
    const result = NextResponse.json(data, { status: response.status });

    if (response.status === 401) {
      result.cookies.delete("finora_access_token");
    }
    return result;
  } catch {
    return NextResponse.json(
      { message: "Unable to create budget" },
      { status: 500 },
    );
  }
}
