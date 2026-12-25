"use client";

import { Printer, X } from "lucide-react";
import { toBn } from "@/lib/format";
import type { OrderRecord } from "@/lib/db";

interface AdminInvoiceModalProps {
  order: OrderRecord;
  siteName?: string;
  phone?: string;
  address?: string;
  onClose: () => void;
}

export function AdminInvoiceModal({
  order,
  siteName = "Naturique",
  phone = "01738625136",
  address = "ঢাকা, বাংলাদেশ",
  onClose,
}: AdminInvoiceModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      className="fixed inset-0 z-[95] flex items-center justify-center bg-espresso/60 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-sand bg-white p-6 text-espresso shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-sand pb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-forest">
              {siteName} — ইনভয়েস / রিসিট
            </h2>
            <p className="text-xs text-espresso-muted">
              {address} • {phone}
            </p>
          </div>
          <button
            type="button"
            aria-label="বন্ধ করুন"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-sand text-espresso-muted print:hidden hover:border-forest hover:text-forest"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
          <div className="space-y-0.5">
            <p className="font-semibold text-forest">গ্রাহকের তথ্য</p>
            <p className="font-medium">{order.customer_name}</p>
            <p className="tabular-nums">{order.phone}</p>
            <p className="text-espresso-muted">{order.address}</p>
          </div>
          <div className="space-y-0.5 sm:text-right">
            <p className="font-mono text-sm font-bold text-forest">
              {order.order_code}
            </p>
            <p className="text-espresso-muted">{order.created_at}</p>
            <p className="font-medium">স্ট্যাটাস: {order.status}</p>
            <p className="text-espresso-muted">পেমেন্ট: ক্যাশ অন ডেলিভারি</p>
          </div>
        </div>

        <table className="mt-5 w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-y border-sand bg-linen/50 text-espresso-muted">
              <th className="py-2 pr-2">পণ্য</th>
              <th className="py-2 text-center">সংখ্যা</th>
              <th className="py-2 text-right">দর</th>
              <th className="py-2 text-right">মোট</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand/60">
            {order.items.map((it) => (
              <tr key={it.id}>
                <td className="py-2 pr-2 font-medium">{it.product_name}</td>
                <td className="py-2 text-center tabular-nums">
                  {toBn(it.quantity)}
                </td>
                <td className="py-2 text-right tabular-nums">
                  ৳{toBn(it.unit_price)}
                </td>
                <td className="py-2 text-right font-semibold tabular-nums">
                  ৳{toBn(it.line_total)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-4 space-y-1 border-t border-sand pt-3 text-right text-xs">
          <p className="tabular-nums">
            সাবটোটাল: <span className="font-medium">৳{toBn(order.subtotal)}</span>
          </p>
          {order.coupon_code && order.discount_amount > 0 && (
            <p className="text-[#1F6E4A] tabular-nums">
              কুপন ({order.coupon_code}): -৳{toBn(order.discount_amount)}
            </p>
          )}
          <p className="tabular-nums">
            ডেলিভারি চার্জ:{" "}
            {order.delivery_charge === 0
              ? "ফ্রি"
              : `৳${toBn(order.delivery_charge)}`}
          </p>
          <p className="pt-1 font-display text-base font-bold text-forest tabular-nums">
            সর্বমোট: ৳{toBn(order.total)}
          </p>
        </div>

        <div className="mt-6 flex justify-end gap-2 print:hidden">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-sand px-4 text-xs font-medium text-espresso hover:border-forest"
          >
            বন্ধ করুন
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-forest px-5 text-xs font-medium text-cream hover:bg-terracotta"
          >
            <Printer className="h-3.5 w-3.5" />
            রিসিট প্রিন্ট করুন
          </button>
        </div>
      </div>
    </div>
  );
}
