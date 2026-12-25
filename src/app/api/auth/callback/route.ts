import { NextRequest, NextResponse } from "next/server";
import {
  getAuth0Config,
  OAUTH_PROVIDER_COOKIE,
  OAUTH_RETURN_COOKIE,
  OAUTH_STATE_COOKIE,
} from "@/lib/auth0-config";
import {
  createCustomerSession,
  upsertCustomerBySocial,
} from "@/lib/customer-auth";
import { isSafeInternalPath, logSecurityEvent } from "@/lib/security";

export async function GET(request: NextRequest) {
  const auth0 = getAuth0Config(request.nextUrl.origin);
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const storedState = request.cookies.get(OAUTH_STATE_COOKIE)?.value;
  const returnTo = request.cookies.get(OAUTH_RETURN_COOKIE)?.value || "/checkout";
  const providerRaw = request.cookies.get(OAUTH_PROVIDER_COOKIE)?.value;
  const provider: "google" | "facebook" =
    providerRaw === "facebook" ? "facebook" : "google";

  const safeReturnTo = isSafeInternalPath(returnTo, "/checkout");

  const redirectWithError = (code: string) => {
    const url = new URL(safeReturnTo, auth0.appBaseUrl);
    url.searchParams.set("authError", code);
    const res = NextResponse.redirect(url);
    res.cookies.delete(OAUTH_STATE_COOKIE);
    res.cookies.delete(OAUTH_RETURN_COOKIE);
    res.cookies.delete(OAUTH_PROVIDER_COOKIE);
    return res;
  };

  if (!auth0.configured || !code || !state || !storedState || state !== storedState) {
    return redirectWithError("oauth_state_invalid");
  }

  try {
    const tokenRes = await fetch(`https://${auth0.domain}/oauth/token`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        grant_type: "authorization_code",
        client_id: auth0.clientId,
        client_secret: auth0.clientSecret,
        code,
        redirect_uri: `${auth0.appBaseUrl}/api/auth/callback`,
      }),
    });

    if (!tokenRes.ok) {
      return redirectWithError("token_exchange_failed");
    }

    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) {
      return redirectWithError("missing_access_token");
    }

    const profileRes = await fetch(`https://${auth0.domain}/userinfo`, {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    if (!profileRes.ok) {
      return redirectWithError("userinfo_failed");
    }

    const profile = (await profileRes.json()) as {
      sub?: string;
      email?: string;
      email_verified?: boolean;
      name?: string;
      picture?: string;
    };

    const email = (profile.email || "").trim().toLowerCase();
    if (!email) {
      return redirectWithError("email_missing");
    }
    if (profile.email_verified === false) {
      return redirectWithError("email_not_verified");
    }

    const customer = await upsertCustomerBySocial({
      provider,
      email,
      name: profile.name || email.split("@")[0],
      avatarUrl: profile.picture || "",
      providerSub: profile.sub || "",
    });
    await createCustomerSession(customer.id);
    await logSecurityEvent("customer_oauth_login", email, `Auth0 ${provider} login`);

    const response = NextResponse.redirect(
      new URL(safeReturnTo, auth0.appBaseUrl)
    );
    response.cookies.delete(OAUTH_STATE_COOKIE);
    response.cookies.delete(OAUTH_RETURN_COOKIE);
    response.cookies.delete(OAUTH_PROVIDER_COOKIE);
    return response;
  } catch {
    return redirectWithError("oauth_error");
  }
}
