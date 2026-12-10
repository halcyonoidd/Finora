
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

type RouteContext = {
  params: Promise<{ id: string }>;
};

async function getAuthContext() {
  const cookieStore = await cookies();
  const token = cookieStore.get("finora_access_token")?.value;
  const apiUrl = process.env.FINORA_API_URL;

  if (!token) {
    return { error: "Unauthorized", status: 401 as const };
  }

  if (!apiUrl) {
    return {
      error: "API configuration is missing",
      status: 500 as const,
    };
  }

  return { token, apiUrl };
}

export async function PATCH(
  request: NextRequest,
  context: RouteContext,
) {
  try {
    const auth = await getAuthContext();

    if ("error" in auth) {
      return NextResponse.json(
        { message: auth.error },
        { status: auth.status },
      );
    }

    const { id } = await context.params;
    const body = await request.json();

    const response = await fetch(
      `${auth.apiUrl}/transactions/${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${auth.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
        cache: "no-store",
      },
    );

    const data = await response.json();

    const result = NextResponse.json(data, {
      status: response.status,
    });

    if (response.status === 401) {
      result.cookies.delete("finora_access_token");
    }

    return result;
  } catch {
    return NextResponse.json(
      { message: "Unable to update transaction" },
      { status: 500 },
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: RouteContext,
) {
  try {
    const auth = await getAuthContext();

    if ("error" in auth) {
      return NextResponse.json(
        { message: auth.error },
        { status: auth.status },
      );
    }

    const { id } = await context.params;

    const response = await fetch(
      `${auth.apiUrl}/transactions/${encodeURIComponent(id)}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${auth.token}`,
        },
        cache: "no-store",
      },
    );

    const responseText = await response.text();
    const data = responseText ? JSON.parse(responseText) : {
      success: response.ok,
    };

    const result = NextResponse.json(data, {
      status: response.status,
    });

    if (response.status === 401) {
      result.cookies.delete("finora_access_token");
    }

    return result;
  } catch {
    return NextResponse.json(
      { message: "Unable to delete transaction" },
      { status: 500 },
    );
  }
}
