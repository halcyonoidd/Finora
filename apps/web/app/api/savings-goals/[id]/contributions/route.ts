import { NextRequest } from "next/server";
import { proxyFinanceApi } from "@/lib/finance-api-proxy";

type RouteContext = { params: Promise<{ id: string }> };

async function contributionsPath(context: RouteContext) {
  const { id } = await context.params;
  return "/savings-goals/" + encodeURIComponent(id) + "/contributions";
}

export async function GET(request: NextRequest, context: RouteContext) {
  return proxyFinanceApi(request, await contributionsPath(context));
}

export async function POST(request: NextRequest, context: RouteContext) {
  return proxyFinanceApi(request, await contributionsPath(context));
}
