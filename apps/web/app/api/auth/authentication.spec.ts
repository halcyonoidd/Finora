// @ts-expect-error Vitest for web route tests is provided by the API workspace.
import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

import { forwardAuthentication } from "../../../lib/authentication";
import { POST as logout } from "./logout/route";

const user = {
  id: "user-1",
  name: "Finora User",
  email: "user@example.com",
  preferredCurrency: "IDR",
  locale: "en",
  createdAt: "2026-12-12T00:00:00.000Z",
};

function makeAuthRequest() {
  return new NextRequest("https://finora.example/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Finora User",
      email: user.email,
      password: "StrongPass123",
      preferredCurrency: "IDR",
    }),
  });
}

describe("authentication routes", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("stores the returned JWT in a secure HTTP-only cookie and omits it from JSON", async () => {
    vi.stubEnv("FINORA_API_URL", "https://finora-api.example/");
    vi.stubEnv("NODE_ENV", "production");
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        new Response(
          JSON.stringify({ accessToken: "private-test-jwt", user }),
          { status: 201, headers: { "Content-Type": "application/json" } },
        ),
      );
    vi.stubGlobal("fetch", fetchMock);

    const response = await forwardAuthentication(
      makeAuthRequest(),
      "/auth/register",
    );
    const body = await response.json();
    const setCookie = response.headers.get("set-cookie") ?? "";

    expect(fetchMock).toHaveBeenCalledWith(
      "https://finora-api.example/auth/register",
      expect.objectContaining({ method: "POST", cache: "no-store" }),
    );
    expect(response.status).toBe(200);
    expect(body).toEqual({ user });
    expect(JSON.stringify(body)).not.toContain("private-test-jwt");
    expect(setCookie).toContain("finora_access_token=private-test-jwt");
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("Secure");
    expect(setCookie).toContain("SameSite=lax");
    expect(setCookie).toContain("Path=/");
    expect(setCookie).toContain("Max-Age=900");
  });

  it("returns duplicate email conflicts without setting a session cookie", async () => {
    vi.stubEnv("FINORA_API_URL", "https://finora-api.example");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({ message: "Email is already registered" }),
          {
            status: 409,
            headers: { "Content-Type": "application/json" },
          },
        ),
      ),
    );

    const response = await forwardAuthentication(
      makeAuthRequest(),
      "/auth/register",
    );

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toEqual({
      message: "Email is already registered",
    });
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it("expires the same secure cookie and redirects after logout", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const request = new NextRequest("https://finora.example/api/auth/logout", {
      method: "POST",
    });

    const response = await logout(request);
    const setCookie = response.headers.get("set-cookie") ?? "";

    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe(
      "https://finora.example/login?loggedOut=1",
    );
    expect(setCookie).toContain("finora_access_token=");
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("Secure");
    expect(setCookie).toContain("SameSite=lax");
    expect(setCookie).toContain("Path=/");
    expect(setCookie).toContain("Max-Age=0");
    expect(setCookie).toContain("Expires=");
  });
});
