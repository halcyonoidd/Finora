import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

export async function proxyFinanceApi(request: NextRequest, path: string) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("finora_access_token")?.value;
    const apiUrl = process.env.FINORA_API_URL;

    if (!token) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    if (!apiUrl) {
      return NextResponse.json(
        { message: "API configuration is missing" },
        { status: 500 },
      );
    }

    const method = request.method.toUpperCase();
    const headers: Record<string, string> = {
      Authorization: "Bearer " + token,
    };
    let body: string | undefined;
    if (method !== "GET" && method !== "HEAD" && method !== "DELETE") {
      headers["Content-Type"] = "application/json";
      body = JSON.stringify(await request.json());
    }

    const response = await fetch(apiUrl + path + request.nextUrl.search, {
      method,
      headers,
      body,
      cache: "no-store",
    });
    const data = await response.json().catch(() => ({}));
    const result = NextResponse.json(data, { status: response.status });
    if (response.status === 401) result.cookies.delete("finora_access_token");
    return result;
  } catch {
    return NextResponse.json(
      { message: "Unable to connect to the finance service" },
      { status: 500 },
    );
  }
}
