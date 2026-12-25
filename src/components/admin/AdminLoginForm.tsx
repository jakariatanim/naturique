"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import { ShieldCheck } from "lucide-react";
import {
  loginAction,
  verifyAdminMfaAction,
  type AuthResult,
} from "@/app/actions/auth";
import { HoneypotField } from "@/components/security/HoneypotField";
import { TurnstileWidget } from "@/components/security/TurnstileWidget";

const initialState: AuthResult = {};

export function AdminLoginForm() {
  const [state, formAction, isPending] = useActionState(
    loginAction,
    initialState
  );
  const [mfaCode, setMfaCode] = useState("");
  const [mfaError, setMfaError] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [mfaPending, startMfaTransition] = useTransition();

  const handleMfaSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!state.mfaToken) return;
    setMfaError("");
    startMfaTransition(async () => {
      const res = await verifyAdminMfaAction(state.mfaToken!, mfaCode);
      if (res && !res.ok) {
        setMfaError(res.error || "কোডটি সঠিক নয়");
      }
    });
  };

  return (
    <div className="w-full max-w-md rounded-xl border border-sand bg-ivory p-6 shadow-sm sm:p-8">
      <div className="mb-6 flex flex-col items-start">
        <Link href="/">
          <Image
            src="/images/logo-naturique.png"
            alt="Naturique"
            width={136}
            height={44}
            className="h-9 w-auto object-contain"
          />
        </Link>
        <h1 className="mt-4 font-display text-2xl font-semibold text-forest">
          {state.requiresMfa ? "২-ফ্যাক্টর যাচাই (2FA)" : "অ্যাডমিন লগইন"}
        </h1>
        <p className="mt-1 text-sm text-espresso-muted">
          {state.requiresMfa
            ? `${state.mfaEmail || "অ্যাডমিন"} অ্যাকাউন্টের জন্য Authenticator অ্যাপের ৬ ডিজিটের কোড অথবা রিকভারি কোড দিন`
            : "অর্ডার, পণ্য ও স্টোর সেটিংস পরিচালনা করতে লগইন করুন"}
        </p>
      </div>

      {(state.error && !state.requiresMfa) && (
        <div className="mb-4 rounded-lg border border-terracotta/40 bg-terracotta/10 px-4 py-2.5 text-sm text-terracotta-dark">
          {state.error}
        </div>
      )}

      {mfaError && (
        <div className="mb-4 rounded-lg border border-terracotta/40 bg-terracotta/10 px-4 py-2.5 text-sm text-terracotta-dark">
          {mfaError}
        </div>
      )}

      {state.requiresMfa && state.mfaToken ? (
        <form onSubmit={handleMfaSubmit} className="space-y-4">
          <div className="flex items-center gap-2 rounded-lg border border-forest/25 bg-photo-tile/60 px-3.5 py-2.5 text-xs text-forest">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#1F6E4A]" />
            <span>পাসওয়ার্ড যাচাই সফল হয়েছে — এখন ২-ফ্যাক্টর কোড দিন</span>
          </div>

          <div>
            <label
              htmlFor="admin-mfa-code"
              className="block text-sm font-medium text-espresso"
            >
              Authenticator কোড বা রিকভারি কোড
            </label>
            <input
              id="admin-mfa-code"
              type="text"
              required
              autoFocus
              value={mfaCode}
              onChange={(e) => setMfaCode(e.target.value)}
              placeholder="123456 অথবা AB12-CD34"
              className="mt-1.5 h-11 w-full rounded-lg border border-sand bg-linen/60 px-3.5 text-center font-mono text-base font-semibold tracking-widest text-forest focus:border-forest focus:outline-none"
            />
          </div>

          <input type="hidden" name="turnstileToken" value={turnstileToken} />
          <TurnstileWidget size="normal" onToken={setTurnstileToken} />

          <button
            type="submit"
            disabled={mfaPending}
            className="mt-2 flex h-11 w-full items-center justify-center rounded-lg bg-forest text-sm font-medium text-ivory transition-colors hover:bg-terracotta hover:text-[#FFFDF8] disabled:opacity-60"
          >
            {mfaPending ? "যাচাই হচ্ছে..." : "যাচাই করে প্রবেশ করুন"}
          </button>
        </form>
      ) : (
        <form action={formAction} className="space-y-4">
          <HoneypotField />
          <div>
            <label
              htmlFor="admin-email"
              className="block text-sm font-medium text-espresso"
            >
              ইউজারনেম বা ইমেইল
            </label>
            <input
              id="admin-email"
              name="email"
              type="text"
              required
              autoComplete="username"
              placeholder="admin"
              className="mt-1.5 h-11 w-full rounded-lg border border-sand bg-linen/60 px-3.5 text-sm text-espresso focus:border-forest focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-sm font-medium text-espresso"
            >
              পাসওয়ার্ড
            </label>
            <input
              id="admin-password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
              placeholder="••••••••"
              className="mt-1.5 h-11 w-full rounded-lg border border-sand bg-linen/60 px-3.5 text-sm text-espresso focus:border-forest focus:outline-none"
            />
          </div>

          <input type="hidden" name="turnstileToken" value={turnstileToken} />
          <TurnstileWidget size="normal" onToken={setTurnstileToken} />

          <button
            type="submit"
            disabled={isPending}
            className="mt-2 flex h-11 w-full items-center justify-center rounded-lg bg-forest text-sm font-medium text-ivory transition-colors hover:bg-terracotta hover:text-[#FFFDF8] disabled:opacity-60"
          >
            {isPending ? "লগইন হচ্ছে..." : "লগইন করুন"}
          </button>
        </form>
      )}

      <div className="mt-6 border-t border-sand pt-4 text-center">
        <Link
          href="/"
          className="text-xs font-medium text-espresso-muted hover:text-forest"
        >
          স্টোরফ্রন্টে ফিরে যান
        </Link>
      </div>
    </div>
  );
}
