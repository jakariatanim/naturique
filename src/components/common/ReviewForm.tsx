"use client";

import { useState, useTransition } from "react";
import { ImagePlus, X } from "lucide-react";
import { submitReviewAction } from "@/app/actions/reviews";
import { StarRatingPicker } from "@/components/common/StarRating";
import { HoneypotField } from "@/components/security/HoneypotField";
import { TurnstileWidget } from "@/components/security/TurnstileWidget";
import type { ReviewRecord } from "@/lib/db";

interface ReviewFormProps {
  productId?: number;
  productName?: string;
  onSuccess?: (review: ReviewRecord) => void;
  onCancel?: () => void;
}

export function ReviewForm({
  productId,
  productName,
  onSuccess,
  onCancel,
}: ReviewFormProps) {
  const [rating, setRating] = useState<number>(5);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [error, setError] = useState<string>("");
  const [doneMessage, setDoneMessage] = useState<string>("");
  const [turnstileToken, setTurnstileToken] = useState<string>("");
  const [turnstileResetKey, setTurnstileResetKey] = useState<number>(0);
  const [isPending, startTransition] = useTransition();

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      setPreviewUrl("");
      return;
    }
    if (file.size > 1024 * 1024) {
      setError("ছবির সাইজ সর্বোচ্চ ১ মেগাবাইট হতে পারবে");
      e.target.value = "";
      setPreviewUrl("");
      return;
    }
    setError("");
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setDoneMessage("");
    const form = e.currentTarget;
    const formData = new FormData(form);
    formData.set("rating", String(rating));
    formData.set("cf-turnstile-response", turnstileToken);
    if (productId) {
      formData.set("productId", String(productId));
    }
    if (productName) {
      formData.set("productName", productName);
    }

    startTransition(async () => {
      const res = await submitReviewAction(formData);
      if (!res.ok || !res.review) {
        setError(res.error || "রিভিউ জমা দেওয়া যায়নি");
        setTurnstileResetKey((k) => k + 1);
        return;
      }
      form.reset();
      setPreviewUrl("");
      setRating(5);
      setTurnstileResetKey((k) => k + 1);
      setDoneMessage("ধন্যবাদ! আপনার মূল্যবান অভিজ্ঞতা সফলভাবে যোগ হয়েছে।");
      onSuccess?.(res.review);
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <HoneypotField />
      {error && (
        <div className="rounded-lg border border-terracotta/40 bg-terracotta/10 px-4 py-2.5 text-sm text-terracotta-dark">
          {error}
        </div>
      )}
      {doneMessage && (
        <div className="rounded-lg border border-forest/30 bg-forest/10 px-4 py-2.5 text-sm font-medium text-forest">
          {doneMessage}
        </div>
      )}

      <div>
        <label className="mb-1.5 block text-sm font-medium text-forest">
          আপনার রেটিং * <span className="text-xs font-normal text-espresso-muted">(অর্ধেক বা পূর্ণ স্টারে ক্লিক করুন)</span>
        </label>
        <StarRatingPicker value={rating} onChange={setRating} />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor={`rev-name-${productId ?? "home"}`}
            className="block text-sm font-medium text-forest"
          >
            আপনার নাম *
          </label>
          <input
            id={`rev-name-${productId ?? "home"}`}
            name="customerName"
            type="text"
            required
            placeholder="পূর্ণ নাম লিখুন"
            className="mt-1.5 h-11 w-full rounded-lg border border-sand bg-photo-tile/50 px-3.5 text-sm text-forest placeholder:text-espresso-muted focus:border-forest focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor={`rev-loc-${productId ?? "home"}`}
            className="block text-sm font-medium text-forest"
          >
            ঠিকানা / এলাকা *
          </label>
          <input
            id={`rev-loc-${productId ?? "home"}`}
            name="location"
            type="text"
            required
            placeholder="যেমন: উত্তরা, ঢাকা"
            className="mt-1.5 h-11 w-full rounded-lg border border-sand bg-photo-tile/50 px-3.5 text-sm text-forest placeholder:text-espresso-muted focus:border-forest focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor={`rev-comment-${productId ?? "home"}`}
          className="block text-sm font-medium text-forest"
        >
          আপনার অভিজ্ঞতা / রিভিউ *
        </label>
        <textarea
          id={`rev-comment-${productId ?? "home"}`}
          name="comment"
          rows={3}
          required
          placeholder="পণ্য বা সেবা নিয়ে আপনার বাস্তব অভিজ্ঞতা লিখুন"
          className="mt-1.5 w-full rounded-lg border border-sand bg-photo-tile/50 px-3.5 py-2.5 text-sm text-forest placeholder:text-espresso-muted focus:border-forest focus:outline-none"
        />
      </div>

      <div className="space-y-3">
        <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-sand bg-photo-tile/50 px-3.5 py-2.5 text-xs text-forest">
          <input
            type="checkbox"
            name="useProfileAvatar"
            value="1"
            className="mt-0.5 h-4 w-4 shrink-0 accent-forest"
          />
          <span>
            <strong className="font-medium">
              আমার অ্যাকাউন্টের প্রোফাইল ছবি ব্যবহার করুন
            </strong>
            <span className="mt-0.5 block text-[11px] text-espresso-muted">
              সাইন-ইন করা থাকলে প্রোফাইল ছবি স্বয়ংক্রিয়ভাবে যুক্ত হবে, অথবা নিচ থেকে যেকোনো ছবি আপলোড করতে পারেন
            </span>
          </span>
        </label>

        <div>
          <label className="block text-sm font-medium text-forest">
            {productId
              ? "পণ্যের ছবি বা স্ক্রিনশট আপলোড করুন (ঐচ্ছিক)"
              : "আপনার ছবি আপলোড করুন (ঐচ্ছিক)"}
          </label>
          <label className="mt-1.5 flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-sand bg-photo-tile/40 px-4 py-3 text-xs font-medium text-espresso-muted transition-colors hover:border-forest hover:text-forest sm:text-sm">
            <ImagePlus className="h-4 w-4" />
            <span>
              {productId
                ? "ছবি বা স্ক্রিনশট বেছে নিন (JPG, PNG বা WEBP · সর্বোচ্চ ১ মেগাবাইট)"
                : "আপনার ছবি আপলোড করুন (ঐচ্ছিক · JPG, PNG বা WEBP)"}
            </span>
            <input
              type="file"
              name="image"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleImageChange}
              className="hidden"
            />
          </label>

          {previewUrl && (
            <div className="mt-3 inline-flex items-start gap-2 rounded-lg border border-sand bg-ivory p-1.5">
              <img
                src={previewUrl}
                alt="প্রিভিউ"
                className="h-20 w-20 rounded object-cover"
              />
              <button
                type="button"
                onClick={() => setPreviewUrl("")}
                className="rounded p-1 text-espresso-muted hover:text-terracotta"
                aria-label="ছবি সরান"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      <TurnstileWidget onToken={setTurnstileToken} resetKey={turnstileResetKey} />

      <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex h-10 items-center justify-center rounded-lg border border-sand bg-ivory px-5 text-sm font-medium text-forest transition-colors hover:border-forest"
          >
            বাতিল
          </button>
        )}
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex h-10 items-center justify-center rounded-lg bg-terracotta px-6 text-sm font-medium text-[#FFFDF8] transition-colors hover:bg-forest hover:text-cream disabled:opacity-60"
        >
          {isPending ? "জমা হচ্ছে..." : "রিভিউ জমা দিন"}
        </button>
      </div>
    </form>
  );
}
