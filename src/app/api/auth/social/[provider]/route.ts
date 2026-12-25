import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  buildAuth0AuthorizeUrl,
  getAuth0Config,
  OAUTH_PROVIDER_COOKIE,
  OAUTH_RETURN_COOKIE,
  OAUTH_STATE_COOKIE,
} from "@/lib/auth0-config";
import { isSafeInternalPath } from "@/lib/security";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider } = await context.params;
  if (provider !== "google" && provider !== "facebook") {
    return NextResponse.json({ error: "Unsupported provider" }, { status: 400 });
  }

  const returnToRaw = request.nextUrl.searchParams.get("returnTo") || "/checkout";
  const safeReturnTo = isSafeInternalPath(returnToRaw, "/checkout");

  const auth0 = getAuth0Config(request.nextUrl.origin);
  if (!auth0.configured) {
    return NextResponse.json(
      {
        configured: false,
        provider,
        message:
          "Auth0 OAuth credentials are not configured yet. Add AUTH0_DOMAIN, AUTH0_CLIENT_ID, and AUTH0_CLIENT_SECRET in .env.local to enable live popups.",
      },
      { status: 503 }
    );
  }

  const state = crypto.randomBytes(24).toString("hex");
  const authorizeUrl = buildAuth0AuthorizeUrl(auth0, provider, state);

  const response = NextResponse.redirect(authorizeUrl);
  const cookieOpts = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
  };
  response.cookies.set(OAUTH_STATE_COOKIE, state, cookieOpts);
  response.cookies.set(OAUTH_RETURN_COOKIE, safeReturnTo, cookieOpts);
  response.cookies.set(OAUTH_PROVIDER_COOKIE, provider, cookieOpts);

  return response;
}
