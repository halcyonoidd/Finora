import { NextRequest } from "next/server";
import { proxyFinanceApi } from "@/lib/finance-api-proxy";

export async function GET(request: NextRequest) {
  return proxyFinanceApi(request, "/savings-goals");
}

export async function POST(request: NextRequest) {
  return proxyFinanceApi(request, "/savings-goals");
}
