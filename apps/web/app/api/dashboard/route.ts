
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("finora_access_token")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 },
      );
    }

    const apiUrl = process.env.FINORA_API_URL;

    if (!apiUrl) {
      return NextResponse.json(
        { message: "API configuration is missing" },
        { status: 500 },
      );
    }

    const response = await fetch(`${apiUrl}/dashboard`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });

    const data = await response.json();

    if (!response.ok) {
      const res = NextResponse.json(
        { message: data.message ?? "Unable to fetch dashboard" },
        { status: response.status },
      );

      if (response.status === 401) {
        res.cookies.delete("finora_access_token");
      }

      return res;
    }

    return NextResponse.json(data);
  } catch {
    return NextResponse.json(
      { message: "Unable to connect to the finance service" },
      { status: 500 },
    );
  }
}
