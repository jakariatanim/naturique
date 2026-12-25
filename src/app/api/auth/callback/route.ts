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
import { logSecurityEvent } from "@/lib/security";

export async function GET(request: NextRequest) {
  const auth0 = getAuth0Config();
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const storedState = request.cookies.get(OAUTH_STATE_COOKIE)?.value;
  const returnTo = request.cookies.get(OAUTH_RETURN_COOKIE)?.value || "/checkout";
  const providerRaw = request.cookies.get(OAUTH_PROVIDER_COOKIE)?.value;
  const provider: "google" | "facebook" =
    providerRaw === "facebook" ? "facebook" : "google";

  const safeReturnTo =
    returnTo.startsWith("/") && !returnTo.startsWith("//")
      ? returnTo
      : "/checkout";

  if (!auth0.configured || !code || !state || !storedState || state !== storedState) {
    return NextResponse.redirect(
      new URL(`${safeReturnTo}?authError=oauth_state_invalid`, auth0.appBaseUrl)
    );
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
      return NextResponse.redirect(
        new URL(`${safeReturnTo}?authError=token_exchange_failed`, auth0.appBaseUrl)
      );
    }

    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) {
      return NextResponse.redirect(
        new URL(`${safeReturnTo}?authError=missing_access_token`, auth0.appBaseUrl)
      );
    }

    const profileRes = await fetch(`https://${auth0.domain}/userinfo`, {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    if (!profileRes.ok) {
      return NextResponse.redirect(
        new URL(`${safeReturnTo}?authError=userinfo_failed`, auth0.appBaseUrl)
      );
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
      return NextResponse.redirect(
        new URL(`${safeReturnTo}?authError=email_missing`, auth0.appBaseUrl)
      );
    }
    if (profile.email_verified === false) {
      return NextResponse.redirect(
        new URL(`${safeReturnTo}?authError=email_not_verified`, auth0.appBaseUrl)
      );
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
    return NextResponse.redirect(
      new URL(`${safeReturnTo}?authError=oauth_error`, auth0.appBaseUrl)
    );
  }
}
