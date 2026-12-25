"use client";

import { MapPin, Mail, Phone, ShoppingBag, X } from "lucide-react";
import { toBn } from "@/lib/format";

export interface ProfileModalData {
  name: string;
  phone?: string;
  email?: string;
  avatar_url?: string;
  location?: string;
  auth_provider?: string;
  registered?: boolean;
  order_count?: number;
  total_spent?: number;
  addresses?: {
    id: number;
    label: string;
    detail_address: string;
    union_name: string;
    thana: string;
    district: string;
    division: string;
  }[];
  recent_orders?: {
    order_code: string;
    total: number;
    status: string;
    created_at: string;
  }[];
}

interface AdminCustomerModalProps {
  profile: ProfileModalData;
  onClose: () => void;
}

export function AdminCustomerModal({
  profile,
  onClose,
}: AdminCustomerModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      className="fixed inset-0 z-[95] flex items-center justify-center bg-espresso/60 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-sand bg-ivory p-5 shadow-2xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-3 border-b border-sand pb-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-sand bg-forest text-lg font-semibold text-ivory">
              {profile.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={profile.avatar_url}
                  alt={profile.name || "কাস্টমার"}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span>{(profile.name || "গ").slice(0, 1).toUpperCase()}</span>
              )}
            </div>
            <div>
              <h3 className="font-display text-lg font-semibold text-forest">
                {profile.name || "নাম দেওয়া হয়নি"}
              </h3>
              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-espresso-muted">
                <span
                  className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                    profile.registered
                      ? "bg-forest/10 text-forest"
                      : "bg-honey/25 text-espresso"
                  }`}
                >
                  {profile.registered
                    ? `নিবন্ধিত (${profile.auth_provider || "otp"})`
                    : "গেস্ট / ভিজিটর"}
                </span>
                {profile.location && <span>{profile.location}</span>}
              </div>
            </div>
          </div>

          <button
            type="button"
            aria-label="বন্ধ করুন"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-sand text-espresso-muted hover:border-forest hover:text-forest"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Contact Info */}
        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {profile.phone && (
            <a
              href={`tel:${profile.phone}`}
              className="flex items-center gap-2 rounded-lg border border-sand bg-linen/55 px-3 py-2 text-xs font-medium text-forest hover:border-forest"
            >
              <Phone className="h-3.5 w-3.5 text-terracotta" />
              <span className="tabular-nums">{profile.phone}</span>
            </a>
          )}
          {profile.email && (
            <a
              href={`mailto:${profile.email}`}
              className="flex items-center gap-2 truncate rounded-lg border border-sand bg-linen/55 px-3 py-2 text-xs font-medium text-forest hover:border-forest"
            >
              <Mail className="h-3.5 w-3.5 shrink-0 text-terracotta" />
              <span className="truncate">{profile.email}</span>
            </a>
          )}
        </div>

        {/* Stats */}
        {(profile.order_count !== undefined || profile.total_spent !== undefined) && (
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-sand bg-linen/50 p-3">
              <p className="text-[11px] text-espresso-muted">মোট অর্ডার</p>
              <p className="font-display text-xl font-bold text-forest tabular-nums">
                {toBn(profile.order_count || 0)}
              </p>
            </div>
            <div className="rounded-xl border border-sand bg-linen/50 p-3">
              <p className="text-[11px] text-espresso-muted">মোট খরচ</p>
              <p className="font-display text-xl font-bold text-forest tabular-nums">
                ৳{toBn(profile.total_spent || 0)}
              </p>
            </div>
          </div>
        )}

        {/* Saved Addresses */}
        {profile.addresses && profile.addresses.length > 0 && (
          <div className="mt-4 space-y-2">
            <h4 className="flex items-center gap-1.5 text-xs font-semibold text-forest">
              <MapPin className="h-3.5 w-3.5 text-terracotta" />
              সেভ করা ঠিকানা ({toBn(profile.addresses.length)})
            </h4>
            {profile.addresses.map((addr) => (
              <div
                key={addr.id}
                className="rounded-lg border border-sand/80 bg-linen/45 px-3 py-2 text-xs text-espresso"
              >
                <span className="font-semibold text-forest">{addr.label}: </span>
                {addr.detail_address}, {addr.union_name}, {addr.thana},{" "}
                {addr.district}, {addr.division}
              </div>
            ))}
          </div>
        )}

        {/* Recent Orders */}
        {profile.recent_orders && profile.recent_orders.length > 0 && (
          <div className="mt-4 space-y-2">
            <h4 className="flex items-center gap-1.5 text-xs font-semibold text-forest">
              <ShoppingBag className="h-3.5 w-3.5 text-terracotta" />
              সাম্প্রতিক অর্ডারসমূহ
            </h4>
            <div className="divide-y divide-sand/70 rounded-lg border border-sand/80 bg-linen/40">
              {profile.recent_orders.map((o) => (
                <div
                  key={o.order_code}
                  className="flex items-center justify-between px-3 py-2 text-xs"
                >
                  <div>
                    <p className="font-mono font-semibold text-forest">
                      {o.order_code}
                    </p>
                    <p className="text-[10px] text-espresso-muted">
                      {o.created_at}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-espresso tabular-nums">
                      ৳{toBn(o.total)}
                    </p>
                    <p className="text-[10px] text-espresso-muted">{o.status}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
