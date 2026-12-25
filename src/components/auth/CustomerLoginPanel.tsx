"use client";

import { useState, useTransition } from "react";
import { AlertCircle, CheckCircle2, Lock, Mail, Phone, User } from "lucide-react";
import {
  sendCustomerOtpAction,
  verifyCustomerOtpAction,
} from "@/app/actions/customer-auth";
import {
  loginCustomerPasswordAction,
  registerCustomerPasswordAction,
  verifyDirectGoogleLoginAction,
} from "@/app/actions/direct-auth";
import { HoneypotField } from "@/components/security/HoneypotField";
import { TurnstileWidget } from "@/components/security/TurnstileWidget";
import type { CustomerUser } from "@/lib/customer-auth";
import type { CustomerAddressRecord, OrderRecord } from "@/lib/db";
import { normalizeBdPhone } from "@/lib/format";

interface CustomerLoginPanelProps {
  auth0Configured: boolean;
  returnTo?: string;
  onSuccess: (
    customer: CustomerUser,
    addresses?: CustomerAddressRecord[],
    orders?: OrderRecord[]
  ) => void;
  title?: string;
  subtitle?: string;
  embedded?: boolean;
}

type AuthTab = "login" | "register";
type LoginMethod = "otp" | "password";

declare global {
  interface Window {
    FB?: {
      init: (config: { appId: string; cookie: boolean; xfbml: boolean; version: string }) => void;
      login: (
        cb: (res: { authResponse?: { accessToken?: string } }) => void,
        opts: { scope: string }
      ) => void;
    };
    fbAsyncInit?: () => void;
  }
}

export function CustomerLoginPanel({
  auth0Configured,
  returnTo = "/checkout",
  onSuccess,
  title = "চেকআউট করতে লগইন করুন",
  subtitle = "মোবাইল OTP, পাসওয়ার্ড, অথবা ১-ক্লিকে Google দিয়ে লগইন করুন",
  embedded = false,
}: CustomerLoginPanelProps) {
  const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() || "";

  const [tab, setTab] = useState<AuthTab>("login");
  const [loginMethod, setLoginMethod] = useState<LoginMethod>("otp");
  const [phone, setPhone] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [devPreviewCode, setDevPreviewCode] = useState("");

  // Password login / register state
  const [name, setName] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");

  const [honeypot, setHoneypot] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [isPending, startTransition] = useTransition();

  const handleSendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setNotice("");
    setDevPreviewCode("");
    const cleaned = normalizeBdPhone(phone);

    startTransition(async () => {
      const res = await sendCustomerOtpAction(cleaned, honeypot);
      if (!res.ok) {
        setError(res.error || "ওটিপি পাঠানো যায়নি");
        return;
      }
      setPhone(res.phone || cleaned);
      setOtpSent(true);
      if (res.isSandbox && res.devPreviewCode) {
        setDevPreviewCode(res.devPreviewCode);
        setNotice("ডেভ মোড: SMS গেটওয়ে না থাকায় নিচে প্রিভিউ কোড দেখানো হচ্ছে");
      } else {
        setNotice("আপনার মোবাইল নম্বরে ৬ ডিজিটের ওটিপি কোড পাঠানো হয়েছে");
      }
    });
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    startTransition(async () => {
      const res = await verifyCustomerOtpAction(phone, otpCode);
      if (!res.ok || !res.customer) {
        setError(res.error || "ওটিপি যাচাই করা যায়নি");
        return;
      }
      onSuccess(res.customer, res.addresses, res.orders);
    });
  };

  const handlePasswordLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    startTransition(async () => {
      const res = await loginCustomerPasswordAction({
        identifier,
        password,
        honeypot,
        turnstileToken,
      });
      if (!res.ok || !res.customer) {
        setError(res.error || "লগইন করা যায়নি");
        return;
      }
      onSuccess(res.customer, res.addresses, res.orders);
    });
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    startTransition(async () => {
      const res = await registerCustomerPasswordAction({
        name,
        identifier,
        password,
        honeypot,
        turnstileToken,
      });
      if (!res.ok || !res.customer) {
        setError(res.error || "অ্যাকাউন্ট তৈরি করা যায়নি");
        return;
      }
      onSuccess(res.customer, res.addresses, res.orders);
    });
  };

  // Direct 1-click Google OAuth 2.0 (prompt=select_account, id_token flow)
  const handleGoogleLogin = () => {
    setError("");
    if (auth0Configured) {
      window.location.href = `/api/auth/social/google?returnTo=${encodeURIComponent(returnTo)}`;
      return;
    }
    if (!googleClientId) {
      setError("Google লগইন চালু করতে .env.local-এ NEXT_PUBLIC_GOOGLE_CLIENT_ID সেট করুন।");
      return;
    }

    const nonce = Math.random().toString(36).slice(2) + Date.now().toString(36);
    const redirectUri = `${window.location.origin}/auth/google-popup`;
    const authUrl =
      `https://accounts.google.com/o/oauth2/v2/auth` +
      `?client_id=${encodeURIComponent(googleClientId)}` +
      `&redirect_uri=${encodeURIComponent(redirectUri)}` +
      `&response_type=id_token` +
      `&scope=${encodeURIComponent("openid email profile")}` +
      `&prompt=select_account` +
      `&nonce=${encodeURIComponent(nonce)}`;

    const width = 500;
    const height = 620;
    const left = Math.round(window.screenX + (window.outerWidth - width) / 2);
    const top = Math.round(window.screenY + (window.outerHeight - height) / 2);

    const popup = window.open(
      authUrl,
      "google-oauth-popup",
      `width=${width},height=${height},left=${left},top=${top},menubar=no,toolbar=no,status=no`
    );

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type !== "GOOGLE_ID_TOKEN") return;
      window.removeEventListener("message", onMessage);
      const idToken = String(event.data.idToken || "");
      if (!idToken) {
        setError("Google অ্যাকাউন্ট থেকে টোকেন পাওয়া যায়নি");
        return;
      }
      startTransition(async () => {
        const res = await verifyDirectGoogleLoginAction(idToken);
        if (!res.ok || !res.customer) {
          setError(res.error || "Google লগইন ব্যর্থ হয়েছে");
          return;
        }
        onSuccess(res.customer, res.addresses, res.orders);
      });
    };

    window.addEventListener("message", onMessage);
    if (!popup) {
      setError("ব্রাউজারে পপআপ ব্লক করা আছে — পপআপ অনুমোদন করে আবার চেষ্টা করুন");
    }
  };

  // 1-Click Direct Google Button (full width)
  return (
    <div
      className={
        embedded
          ? "p-6 sm:p-8 lg:p-10"
          : "rounded-2xl border border-sand bg-ivory p-5 sm:p-7"
      }
    >
      <div className="mb-5">
        <h2 className="font-display text-2xl font-semibold text-forest">
          {tab === "register" ? "নতুন অ্যাকাউন্ট খুলুন" : title}
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-espresso-muted sm:text-sm">
          {tab === "register"
            ? "নাম, ইমেইল বা মোবাইল নম্বর ও পাসওয়ার্ড দিয়ে আপনার অ্যাকাউন্ট তৈরি করুন"
            : subtitle}
        </p>
      </div>

      {error && (
        <div className="mb-4 flex items-start gap-2 rounded-lg border border-terracotta/40 bg-terracotta/10 px-3.5 py-2.5 text-xs text-terracotta-dark sm:text-sm">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="mb-4 flex items-start gap-2 rounded-lg border border-forest/25 bg-photo-tile/60 px-3.5 py-2.5 text-xs text-forest sm:text-sm">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1F6E4A]" />
          <span>{notice}</span>
        </div>
      )}

      {/* TAB 1: Login (Mobile OTP default + quiet toggle to Password) */}
      {tab === "login" && loginMethod === "otp" && (
        !otpSent ? (
          <form onSubmit={handleSendOtp} className="space-y-3.5">
            <HoneypotField value={honeypot} onChange={setHoneypot} />
            <div>
              <label
                htmlFor="otp-phone"
                className="block text-sm font-medium text-forest"
              >
                মোবাইল নম্বর *
              </label>
              <div className="relative mt-1.5">
                <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-espresso-muted" />
                <input
                  id="otp-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className="h-11 w-full rounded-lg border border-sand bg-photo-tile/50 pl-10 pr-3.5 text-sm text-forest tabular-nums focus:border-forest focus:outline-none"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-forest text-sm font-medium text-cream transition-colors hover:bg-terracotta hover:text-[#FFFDF8] disabled:opacity-60"
            >
              {isPending ? "পাঠানো হচ্ছে..." : "ওটিপি কোড পাঠান"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-3.5">
            {devPreviewCode && (
              <div className="rounded-lg border border-dashed border-forest/40 bg-photo-tile px-3.5 py-2 text-center text-xs text-forest">
                প্রিভিউ কোড:{" "}
                <strong className="font-mono text-sm tracking-widest">
                  {devPreviewCode}
                </strong>
              </div>
            )}
            <div>
              <label
                htmlFor="otp-code"
                className="block text-sm font-medium text-forest"
              >
                ৬ ডিজিটের ওটিপি কোড *
              </label>
              <input
                id="otp-code"
                type="text"
                inputMode="numeric"
                required
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                placeholder="123456"
                className="mt-1.5 h-11 w-full rounded-lg border border-sand bg-photo-tile/50 px-3.5 text-center font-mono text-base font-semibold tracking-widest text-forest focus:border-forest focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-terracotta text-sm font-medium text-[#FFFDF8] transition-colors hover:bg-forest hover:text-cream disabled:opacity-60"
            >
              {isPending ? "যাচাই হচ্ছে..." : "ওটিপি যাচাই করে লগইন"}
            </button>
            <button
              type="button"
              onClick={() => {
                setOtpSent(false);
                setOtpCode("");
                setDevPreviewCode("");
              }}
              className="w-full text-center text-xs font-medium text-espresso-muted hover:text-forest"
            >
              অন্য নম্বর ব্যবহার করুন
            </button>
          </form>
        )
      )}

      {/* Login with Password */}
      {tab === "login" && loginMethod === "password" && (
        <form onSubmit={handlePasswordLogin} className="space-y-3.5">
          <HoneypotField value={honeypot} onChange={setHoneypot} />
          <div>
            <label
              htmlFor="pwd-identifier"
              className="block text-sm font-medium text-forest"
            >
              ইমেইল অথবা মোবাইল নম্বর *
            </label>
            <div className="relative mt-1.5">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-espresso-muted" />
              <input
                id="pwd-identifier"
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="name@example.com বা 017XXXXXXXX"
                className="h-11 w-full rounded-lg border border-sand bg-photo-tile/50 pl-10 pr-3.5 text-sm text-forest focus:border-forest focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="pwd-input"
              className="block text-sm font-medium text-forest"
            >
              পাসওয়ার্ড *
            </label>
            <div className="relative mt-1.5">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-espresso-muted" />
              <input
                id="pwd-input"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="h-11 w-full rounded-lg border border-sand bg-photo-tile/50 pl-10 pr-3.5 text-sm text-forest focus:border-forest focus:outline-none"
              />
            </div>
          </div>

          <TurnstileWidget size="normal" onToken={setTurnstileToken} />

          <button
            type="submit"
            disabled={isPending}
            className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-forest text-sm font-medium text-cream transition-colors hover:bg-terracotta hover:text-[#FFFDF8] disabled:opacity-60"
          >
            {isPending ? "লগইন হচ্ছে..." : "লগইন করুন"}
          </button>
        </form>
      )}

      {/* TAB 3: Register New Account */}
      {tab === "register" && (
        <form onSubmit={handleRegister} className="space-y-3.5">
          <HoneypotField value={honeypot} onChange={setHoneypot} />
          <div>
            <label
              htmlFor="reg-name"
              className="block text-sm font-medium text-forest"
            >
              আপনার পূর্ণ নাম *
            </label>
            <div className="relative mt-1.5">
              <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-espresso-muted" />
              <input
                id="reg-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="পূর্ণ নাম লিখুন"
                className="h-11 w-full rounded-lg border border-sand bg-photo-tile/50 pl-10 pr-3.5 text-sm text-forest focus:border-forest focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="reg-identifier"
              className="block text-sm font-medium text-forest"
            >
              ইমেইল অথবা মোবাইল নম্বর *
            </label>
            <div className="relative mt-1.5">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-espresso-muted" />
              <input
                id="reg-identifier"
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="name@example.com বা 017XXXXXXXX"
                className="h-11 w-full rounded-lg border border-sand bg-photo-tile/50 pl-10 pr-3.5 text-sm text-forest focus:border-forest focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="reg-password"
              className="block text-sm font-medium text-forest"
            >
              নতুন পাসওয়ার্ড * (কমপক্ষে ৬ অক্ষর)
            </label>
            <div className="relative mt-1.5">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-espresso-muted" />
              <input
                id="reg-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="h-11 w-full rounded-lg border border-sand bg-photo-tile/50 pl-10 pr-3.5 text-sm text-forest focus:border-forest focus:outline-none"
              />
            </div>
          </div>

          <TurnstileWidget size="normal" onToken={setTurnstileToken} />

          <button
            type="submit"
            disabled={isPending}
            className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-terracotta text-sm font-medium text-[#FFFDF8] transition-colors hover:bg-forest hover:text-cream disabled:opacity-60"
          >
            {isPending ? "তৈরি হচ্ছে..." : "নতুন অ্যাকাউন্ট তৈরি করুন"}
          </button>
        </form>
      )}

      {/* Divider */}
      <div className="my-5 flex items-center gap-3">
        <span className="h-px flex-1 bg-sand" />
        <span className="text-xs text-espresso-muted">অথবা</span>
        <span className="h-px flex-1 bg-sand" />
      </div>

      {/* 2 Clean Side-by-Side Alternative Buttons */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => {
            setError("");
            setNotice("");
            if (tab === "register") {
              setTab("login");
              setLoginMethod("otp");
            } else {
              setLoginMethod((prev) => (prev === "otp" ? "password" : "otp"));
            }
          }}
          disabled={isPending}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-sand bg-linen px-3.5 text-xs font-medium text-forest transition-colors hover:border-forest hover:bg-forest hover:text-cream disabled:opacity-60 sm:text-sm"
        >
          {tab === "login" && loginMethod === "otp" ? (
            <>
              <Lock className="h-4 w-4 shrink-0" />
              <span>পাসওয়ার্ড দিয়ে লগইন</span>
            </>
          ) : (
            <>
              <Phone className="h-4 w-4 shrink-0" />
              <span>মোবাইল OTP দিয়ে লগইন</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={isPending}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-sand bg-white px-3.5 text-xs font-medium text-espresso transition-colors hover:border-forest disabled:opacity-60 sm:text-sm"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.5 12.27c0-.82-.07-1.61-.21-2.36H12v4.47h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.57-5.15 3.57-8.73Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.29v3.11A12 12 0 0 0 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.29 14.3a7.22 7.22 0 0 1 0-4.6V6.59H1.29a12 12 0 0 0 0 10.82l4-3.11Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.59l4 3.11c.94-2.84 3.59-4.95 6.71-4.95Z"
            />
          </svg>
          <span>Google দিয়ে লগইন</span>
        </button>
      </div>

      {/* Bottom Separate Create Account / Back to Login Outline Button */}
      <div className="mt-4 border-t border-sand pt-4">
        <button
          type="button"
          onClick={() => {
            setError("");
            setNotice("");
            setOtpSent(false);
            setTab((prev) => (prev === "register" ? "login" : "register"));
          }}
          className="inline-flex h-11 w-full items-center justify-center rounded-lg border border-forest bg-ivory px-4 text-sm font-medium text-forest transition-colors hover:bg-forest hover:text-cream"
        >
          {tab === "register"
            ? "আগে থেকেই অ্যাকাউন্ট আছে? লগইন করুন"
            : "নতুন অ্যাকাউন্ট খুলুন"}
        </button>
      </div>
    </div>
  );
}
