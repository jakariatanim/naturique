"use client";

import { useRef, useState, useTransition } from "react";
import { KeyRound } from "lucide-react";
import { changeAdminPasswordAction } from "@/app/actions/auth";
import type { SecurityLogRecord } from "@/lib/db";

interface AdminSecurityPanelProps {
  initialTotpEnabled?: boolean;
  securityLogs: SecurityLogRecord[];
  onNotify: (msg: string) => void;
}

export function AdminSecurityPanel({
  securityLogs,
  onNotify,
}: AdminSecurityPanelProps) {
  const [isPending, startTransition] = useTransition();
  const [localError, setLocalError] = useState("");
  const passwordFormRef = useRef<HTMLFormElement>(null);

  return (
    <div className="mt-6 max-w-2xl space-y-6">
      {localError && (
        <div className="rounded-lg border border-terracotta/40 bg-terracotta/10 px-4 py-2.5 text-sm text-terracotta-dark">
          {localError}
        </div>
      )}

      {/* 1. Admin Password Change */}
      <form
        ref={passwordFormRef}
        action={(formData) => {
          setLocalError("");
          startTransition(async () => {
            const res = await changeAdminPasswordAction(formData);
            if (!res.ok) {
              setLocalError(res.error || "পাসওয়ার্ড পরিবর্তন করা যায়নি");
              return;
            }
            passwordFormRef.current?.reset();
            onNotify("অ্যাডমিন পাসওয়ার্ড সফলভাবে পরিবর্তন হয়েছে");
          });
        }}
        className="space-y-4 rounded-xl border border-sand bg-ivory p-5 sm:p-6"
      >
        <div className="flex items-center gap-2">
          <KeyRound className="h-5 w-5 text-forest" />
          <h2 className="font-display text-base font-semibold text-forest">
            অ্যাডমিন পাসওয়ার্ড পরিবর্তন করুন
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-espresso-muted">
              বর্তমান পাসওয়ার্ড
            </label>
            <input
              name="currentPassword"
              type="password"
              required
              autoComplete="current-password"
              placeholder="••••••••"
              className="mt-1 h-10 w-full rounded-lg border border-sand bg-linen/60 px-3 text-sm focus:border-forest focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-espresso-muted">
              নতুন পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর)
            </label>
            <input
              name="newPassword"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              placeholder="••••••••"
              className="mt-1 h-10 w-full rounded-lg border border-sand bg-linen/60 px-3 text-sm focus:border-forest focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-espresso-muted">
              নতুন পাসওয়ার্ড নিশ্চিত করুন
            </label>
            <input
              name="confirmPassword"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              placeholder="••••••••"
              className="mt-1 h-10 w-full rounded-lg border border-sand bg-linen/60 px-3 text-sm focus:border-forest focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="inline-flex h-10 items-center justify-center rounded-lg bg-forest px-5 text-sm font-medium text-cream transition-colors hover:bg-terracotta hover:text-[#FFFDF8] disabled:opacity-60"
        >
          পাসওয়ার্ড আপডেট করুন
        </button>
      </form>

      {/* 2. Recent Security Audit Log */}
      <section className="rounded-xl border border-sand bg-ivory p-5 sm:p-6">
        <h2 className="font-display text-base font-semibold text-forest">
          সাম্প্রতিক নিরাপত্তা লগ (Audit Log)
        </h2>
        {securityLogs.length === 0 ? (
          <p className="mt-3 text-xs text-espresso-muted">
            এখনো কোনো নিরাপত্তা ইভেন্ট রেকর্ড হয়নি
          </p>
        ) : (
          <>
            {/* Mobile Log Cards */}
            <div className="mt-3 max-h-72 space-y-2 overflow-y-auto lg:hidden">
              {securityLogs.map((log) => (
                <div key={log.id} className="rounded-lg border border-sand/70 bg-linen/50 p-2.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span className="font-mono font-semibold text-forest">{log.event_type}</span>
                    <span className="text-[10px] text-espresso-muted tabular-nums">{log.created_at}</span>
                  </div>
                  <p className="mt-1 text-espresso">{log.details}</p>
                  <p className="mt-0.5 text-[10px] text-espresso-muted">অ্যাক্টর: {log.actor}</p>
                </div>
              ))}
            </div>

            {/* Desktop Log Table */}
            <div className="mt-3 hidden max-h-64 overflow-y-auto overflow-x-auto lg:block">
              <table className="w-full min-w-[480px] text-left text-xs">
                <thead className="border-b border-sand text-espresso-muted">
                  <tr>
                    <th className="py-2 pr-3">ইভেন্ট</th>
                    <th className="py-2 pr-3">অ্যাক্টর</th>
                    <th className="py-2 pr-3">বিবরণ</th>
                    <th className="py-2">সময়</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand/60">
                  {securityLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="py-2 pr-3 font-mono font-medium text-forest">
                        {log.event_type}
                      </td>
                      <td className="py-2 pr-3 text-espresso-muted">{log.actor}</td>
                      <td className="py-2 pr-3 text-espresso">{log.details}</td>
                      <td className="py-2 text-espresso-muted tabular-nums">
                        {log.created_at}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
