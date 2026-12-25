export const OAUTH_STATE_COOKIE = "naturique_oauth_state";
export const OAUTH_RETURN_COOKIE = "naturique_oauth_return";
export const OAUTH_PROVIDER_COOKIE = "naturique_oauth_provider";

export interface Auth0Config {
  configured: boolean;
  domain: string;
  clientId: string;
  clientSecret: string;
  appBaseUrl: string;
}

function normalizeBareDomain(raw: string): string {
  return raw
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/\/.*$/, "")
    .trim();
}

export function getAuth0Config(fallbackOrigin?: string): Auth0Config {
  const domain = normalizeBareDomain(process.env.AUTH0_DOMAIN || "");
  const clientId = (process.env.AUTH0_CLIENT_ID || "").trim();
  const clientSecret = (process.env.AUTH0_CLIENT_SECRET || "").trim();
  const envBaseUrl = (process.env.APP_BASE_URL || "").trim();
  const safeFallbackOrigin = (fallbackOrigin || "").trim();
  const runtimeOrigin = /^https?:\/\//i.test(safeFallbackOrigin)
    ? safeFallbackOrigin
    : "";
  const appBaseUrl = (
    envBaseUrl ||
    runtimeOrigin ||
    "http://localhost:3001"
  ).replace(/\/+$/, "");

  const configured = Boolean(
    domain &&
      /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(domain) &&
      clientId &&
      clientSecret
  );

  return {
    configured,
    domain,
    clientId,
    clientSecret,
    appBaseUrl,
  };
}

export function getSocialConnectionName(provider: "google" | "facebook"): string {
  return provider === "google" ? "google-oauth2" : "facebook";
}

export function buildAuth0AuthorizeUrl(
  config: Auth0Config,
  provider: "google" | "facebook",
  state: string
): string {
  const params = new URLSearchParams({
    response_type: "code",
    client_id: config.clientId,
    redirect_uri: `${config.appBaseUrl}/api/auth/callback`,
    scope: "openid profile email",
    connection: getSocialConnectionName(provider),
    state,
    prompt: "select_account",
  });
  return `https://${config.domain}/authorize?${params.toString()}`;
}
