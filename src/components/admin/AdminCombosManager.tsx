"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { saveFamilyCombosAction } from "@/app/actions/cms";
import { CustomSelect } from "@/components/common/CustomSelect";
import {
  computeReadyComboPricing,
  mergeReadyCombos,
  type ReadyComboItemSpec,
  type ReadyComboSpec,
} from "@/lib/combos";
import { toBn } from "@/lib/format";

interface AdminCombosManagerProps {
  rawCombosJson?: string;
  onNotify: (msg: string) => void;
}

const FAMILY_LEVEL_OPTIONS = [
  { value: "2", label: "২ জন" },
  { value: "3", label: "৩ জন" },
  { value: "4", label: "৪ জন" },
  { value: "6", label: "৬+ জন (যৌথ পরিবার)" },
];

export function AdminCombosManager({
  rawCombosJson,
  onNotify,
}: AdminCombosManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [combos, setCombos] = useState<ReadyComboSpec[]>(() =>
    mergeReadyCombos(rawCombosJson)
  );
  const [modalDraft, setModalDraft] = useState<{
    mode: "create" | "edit";
    combo: ReadyComboSpec;
  } | null>(null);

  const openCreateModal = () => {
    const maxId = combos.reduce((m, c) => Math.max(m, c.id), 9006);
    const nextId = maxId + 1;
    setModalDraft({
      mode: "create",
      combo: {
        id: nextId,
        slug: `combo-${nextId}`,
        level: 4,
        title: "",
        subtitle: "মাসিক সাশ্রয়ী পারিবারিক প্যাক",
        discountPercent: 20,
        widthClass: "lg:max-w-5xl",
        items: [
          { keyword: "ঘি", fallbackName: "খাঁটি গাওয়া ঘি", qty: "২৫০ গ্রাম", regular: 560 },
          { keyword: "মধু", fallbackName: "সুন্দরবনের মধু", qty: "২৫০ গ্রাম", regular: 380 },
        ],
      },
    });
  };

  const openEditModal = (combo: ReadyComboSpec) => {
    setModalDraft({
      mode: "edit",
      combo: {
        ...combo,
        items: combo.items.map((it) => ({ ...it })),
      },
    });
  };

  const persistCombos = (nextList: ReadyComboSpec[], successMsg: string) => {
    startTransition(async () => {
      const res = await saveFamilyCombosAction(JSON.stringify(nextList));
      if (!res.ok) {
        onNotify(res.error || "কম্বো সেভ করা যায়নি");
        return;
      }
      setCombos(nextList);
      setModalDraft(null);
      onNotify(successMsg);
      router.refresh();
    });
  };

  const handleSaveModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalDraft) return;
    const draft = modalDraft.combo;
    if (!draft.title.trim()) {
      onNotify("কম্বোর নাম লিখুন");
      return;
    }
    const cleanItems = draft.items.filter((it) => it.fallbackName.trim());
    if (cleanItems.length === 0) {
      onNotify("কমপক্ষে ১টি পণ্য যোগ করুন");
      return;
    }
    const normalized: ReadyComboSpec = {
      ...draft,
      title: draft.title.trim(),
      subtitle: draft.subtitle.trim(),
      items: cleanItems,
    };
    const nextList =
      modalDraft.mode === "create"
        ? [...combos, normalized]
        : combos.map((c) => (c.id === normalized.id ? normalized : c));
    persistCombos(
      nextList,
      modalDraft.mode === "create"
        ? "নতুন কম্বো প্যাকেজ যোগ হয়েছে"
        : "কম্বো প্যাকেজ আপডেট হয়েছে"
    );
  };

  const deleteCombo = (combo: ReadyComboSpec) => {
    if (combos.length <= 1) {
      onNotify("কমপক্ষে ১টি কম্বো রাখতে হবে");
      return;
    }
    if (!window.confirm(`"${combo.title}" কম্বোটি মুছে ফেলবেন?`)) return;
    persistCombos(
      combos.filter((c) => c.id !== combo.id),
      "কম্বো প্যাকেজ মুছে ফেলা হয়েছে"
    );
  };

  const updateDraftItem = (
    idx: number,
    patch: Partial<ReadyComboItemSpec>
  ) => {
    setModalDraft((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        combo: {
          ...prev.combo,
          items: prev.combo.items.map((it, i) =>
            i === idx ? { ...it, ...patch } : it
          ),
        },
      };
    });
  };

  return (
    <div className="mt-6 space-y-5">
      {/* Header Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-sand bg-ivory p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-base font-semibold text-forest">
            কম্বো অফার ব্যবস্থাপনা ({toBn(combos.length)}টি)
          </h2>
          <p className="mt-0.5 text-xs text-espresso-muted">
            নতুন কম্বো যোগ বা এডিট করতে বাটনে ক্লিক করলে পপআপ ফর্ম খুলবে।
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-forest px-5 text-sm font-medium text-ivory transition-colors hover:bg-terracotta hover:text-[#FFFDF8]"
        >
          <Plus className="h-4 w-4" />
          নতুন কম্বো যোগ করুন
        </button>
      </div>

      {/* Compact Combo Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {combos.map((combo) => {
          const pricing = computeReadyComboPricing(combo);
          return (
            <div
              key={combo.id}
              className="flex flex-col justify-between gap-4 rounded-xl border border-sand bg-ivory p-5 transition-colors hover:border-forest"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-semibold text-forest">
                      {combo.title}
                    </h3>
                    <p className="text-xs text-espresso-muted">
                      {combo.subtitle}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-md bg-terracotta/15 px-2.5 py-1 text-xs font-semibold text-terracotta-dark tabular-nums">
                    -{toBn(combo.discountPercent)}% ছাড়
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {combo.items.map((it, idx) => (
                    <span
                      key={idx}
                      className="rounded-md border border-sand/80 bg-linen/60 px-2 py-0.5 text-[11px] text-espresso"
                    >
                      {it.fallbackName} ({it.qty})
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-sand/70 pt-3">
                <div className="flex items-baseline gap-2">
                  <span className="font-display text-lg font-bold text-forest tabular-nums">
                    ৳{toBn(pricing.finalPrice)}
                  </span>
                  <span className="text-xs text-espresso-muted line-through tabular-nums">
                    ৳{toBn(pricing.regularTotal)}
                  </span>
                  <span className="text-[11px] font-medium text-terracotta tabular-nums">
                    বাঁচলো ৳{toBn(pricing.savings)}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditModal(combo)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-forest/40 bg-linen/60 px-3 text-xs font-medium text-forest transition-colors hover:bg-forest hover:text-cream"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    সম্পাদনা
                  </button>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => deleteCombo(combo)}
                    aria-label="কম্বো মুছুন"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-sand text-espresso-muted transition-colors hover:border-terracotta hover:text-terracotta"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Create / Edit Popup Modal */}
      {modalDraft && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[90] flex items-center justify-center bg-espresso/60 p-4 backdrop-blur-xs"
          onClick={() => !isPending && setModalDraft(null)}
        >
          <form
            onSubmit={handleSaveModal}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-sand bg-ivory p-5 shadow-2xl sm:p-6"
          >
            <div className="flex items-center justify-between gap-4 border-b border-sand pb-3">
              <h3 className="font-display text-lg font-semibold text-forest">
                {modalDraft.mode === "create"
                  ? "নতুন কম্বো প্যাকেজ যোগ করুন"
                  : `কম্বো সম্পাদনা: ${modalDraft.combo.title}`}
              </h3>
              <button
                type="button"
                aria-label="বন্ধ করুন"
                onClick={() => setModalDraft(null)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-sand text-espresso-muted hover:border-forest hover:text-forest"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-espresso-muted">
                  কম্বোর নাম *
                </label>
                <input
                  required
                  value={modalDraft.combo.title}
                  onChange={(e) =>
                    setModalDraft((p) =>
                      p ? { ...p, combo: { ...p.combo, title: e.target.value } } : null
                    )
                  }
                  placeholder="যেমন: ৫ জনের পরিবার কম্বো"
                  className="mt-1 h-10 w-full rounded-lg border border-sand bg-linen/60 px-3 text-sm focus:border-forest focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-espresso-muted">
                  পরিবারের সদস্য সংখ্যা
                </label>
                <CustomSelect
                  value={String(modalDraft.combo.level)}
                  onChange={(val) =>
                    setModalDraft((p) =>
                      p
                        ? {
                            ...p,
                            combo: {
                              ...p.combo,
                              level: Number(val) as 2 | 3 | 4 | 6,
                            },
                          }
                        : null
                    )
                  }
                  options={FAMILY_LEVEL_OPTIONS}
                  wrapperClassName="mt-1"
                  className="h-10 rounded-lg border border-sand bg-linen/60 px-3 text-sm text-espresso focus:border-forest focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-espresso-muted">
                  ছাড় (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={80}
                  value={modalDraft.combo.discountPercent}
                  onChange={(e) =>
                    setModalDraft((p) =>
                      p
                        ? {
                            ...p,
                            combo: {
                              ...p.combo,
                              discountPercent: Math.min(
                                80,
                                Math.max(0, Number(e.target.value || 0))
                              ),
                            },
                          }
                        : null
                    )
                  }
                  className="mt-1 h-10 w-full rounded-lg border border-sand bg-linen/60 px-3 text-sm tabular-nums focus:border-forest focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-espresso-muted">
                  সাব-টাইটেল
                </label>
                <input
                  value={modalDraft.combo.subtitle}
                  onChange={(e) =>
                    setModalDraft((p) =>
                      p ? { ...p, combo: { ...p.combo, subtitle: e.target.value } } : null
                    )
                  }
                  placeholder="যেমন: বড় পরিবারের মাসিক সাশ্রয়ী প্যাক"
                  className="mt-1 h-10 w-full rounded-lg border border-sand bg-linen/60 px-3 text-sm focus:border-forest focus:outline-none"
                />
              </div>
            </div>

            {/* Combo Items */}
            <div className="mt-5 space-y-2.5 border-t border-sand/70 pt-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-forest">
                  কম্বোর ভেতরের পণ্যসমূহ ({toBn(modalDraft.combo.items.length)}টি)
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setModalDraft((p) =>
                      p
                        ? {
                            ...p,
                            combo: {
                              ...p.combo,
                              items: [
                                ...p.combo.items,
                                {
                                  keyword: "মধু",
                                  fallbackName: "",
                                  qty: "২৫০ গ্রাম",
                                  regular: 300,
                                },
                              ],
                            },
                          }
                        : null
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-md border border-forest/40 px-2.5 py-1 text-[11px] font-medium text-forest hover:bg-forest hover:text-cream"
                >
                  <Plus className="h-3 w-3" />
                  পণ্য যোগ করুন
                </button>
              </div>

              {modalDraft.combo.items.map((item, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 gap-2 rounded-lg border border-sand/70 bg-linen/45 p-2.5 sm:grid-cols-12"
                >
                  <input
                    value={item.fallbackName}
                    onChange={(e) =>
                      updateDraftItem(idx, {
                        fallbackName: e.target.value,
                        keyword: e.target.value.split(" ")[0] || item.keyword,
                      })
                    }
                    placeholder="পণ্যের নাম"
                    className="h-9 rounded border border-sand bg-ivory px-2.5 text-xs sm:col-span-5 focus:border-forest focus:outline-none"
                  />
                  <input
                    value={item.qty}
                    onChange={(e) => updateDraftItem(idx, { qty: e.target.value })}
                    placeholder="পরিমাণ (২৫০ গ্রাম)"
                    className="h-9 rounded border border-sand bg-ivory px-2.5 text-xs sm:col-span-3 focus:border-forest focus:outline-none"
                  />
                  <input
                    type="number"
                    min={0}
                    value={item.regular}
                    onChange={(e) =>
                      updateDraftItem(idx, {
                        regular: Math.max(0, Number(e.target.value || 0)),
                      })
                    }
                    placeholder="দাম (৳)"
                    className="h-9 rounded border border-sand bg-ivory px-2.5 text-xs tabular-nums sm:col-span-3 focus:border-forest focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setModalDraft((p) =>
                        p
                          ? {
                              ...p,
                              combo: {
                                ...p.combo,
                                items: p.combo.items.filter((_, i) => i !== idx),
                              },
                            }
                          : null
                      )
                    }
                    aria-label="বাদ দিন"
                    className="inline-flex h-9 w-full items-center justify-center rounded border border-sand text-espresso-muted hover:border-terracotta hover:text-terracotta sm:col-span-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>

            {/* Live Total Calculation */}
            {(() => {
              const pricing = computeReadyComboPricing(modalDraft.combo);
              return (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-photo-tile/70 px-4 py-3 text-xs">
                  <span className="text-espresso-muted line-through tabular-nums">
                    আসল মোট: ৳{toBn(pricing.regularTotal)}
                  </span>
                  <span className="font-semibold text-terracotta-dark tabular-nums">
                    সাশ্রয়: ৳{toBn(pricing.savings)} ({toBn(modalDraft.combo.discountPercent)}%)
                  </span>
                  <span className="font-display text-base font-bold text-forest tabular-nums">
                    কম্বো দাম: ৳{toBn(pricing.finalPrice)}
                  </span>
                </div>
              );
            })()}

            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setModalDraft(null)}
                className="h-10 rounded-lg border border-sand bg-linen/60 px-5 text-sm font-medium text-espresso hover:border-forest"
              >
                বাতিল
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="h-10 rounded-lg bg-terracotta px-6 text-sm font-medium text-[#FFFDF8] transition-colors hover:bg-forest hover:text-cream disabled:opacity-60"
              >
                {isPending ? "সেভ হচ্ছে..." : "সেভ করুন"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
