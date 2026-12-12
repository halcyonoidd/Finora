import { NextRequest } from "next/server";
import { forwardAuthentication } from "@/lib/authentication";

export async function POST(request: NextRequest) {
  return forwardAuthentication(request, "/auth/register");
}
