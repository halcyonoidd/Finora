import { NextRequest } from "next/server";
import { proxyFinanceApi } from "@/lib/finance-api-proxy";

type RouteContext = { params: Promise<{ id: string }> };

async function goalPath(context: RouteContext) {
  const { id } = await context.params;
  return "/savings-goals/" + encodeURIComponent(id);
}

export async function GET(request: NextRequest, context: RouteContext) {
  return proxyFinanceApi(request, await goalPath(context));
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  return proxyFinanceApi(request, await goalPath(context));
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  return proxyFinanceApi(request, await goalPath(context));
}
