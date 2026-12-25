"use client";

import { useState, useTransition } from "react";
import { ImagePlus, Plus, Trash2, X } from "lucide-react";
import { CustomSelect } from "@/components/common/CustomSelect";
import {
  createCategoryAction,
  createProductAction,
  updateProductAction,
} from "@/app/actions/products";
import {
  getProductTrustMeta,
  getProductVariants,
  type ProductVariant,
} from "@/lib/variants";
import type { Category, Product } from "@/types";

interface ProductEditorModalProps {
  mode: "create" | "edit";
  product?: Product;
  categories: Category[];
  onCategoriesChange: (next: Category[]) => void;
  onClose: () => void;
  onSaved: (message: string) => void;
}

const MAX_IMAGES = 3;

export function ProductEditorModal({
  mode,
  product,
  categories,
  onCategoriesChange,
  onClose,
  onSaved,
}: ProductEditorModalProps) {
  const initialVariants: ProductVariant[] = product
    ? getProductVariants(product)
    : [
        {
          id: "v-1",
          label: "১০০ গ্রাম",
          price: 0,
          regularPrice: 0,
          unitValue: 100,
          unitType: "weight",
        },
        {
          id: "v-2",
          label: "২৫০ গ্রাম",
          price: 0,
          regularPrice: 0,
          unitValue: 250,
          unitType: "weight",
        },
        {
          id: "v-3",
          label: "৫০০ গ্রাম",
          price: 0,
          regularPrice: 0,
          unitValue: 500,
          unitType: "weight",
        },
      ];

  const initialTrust = product
    ? getProductTrustMeta(product)
    : {
        origin: "",
        process: "",
        quality: "",
        storage: "",
        shelfLife: "",
        promiseIntro: "",
        promisePoints: [],
      };

  const [name, setName] = useState(product?.name || "");
  const [price, setPrice] = useState(product ? String(product.price) : "");
  const [regularPrice, setRegularPrice] = useState(
    product ? String(product.regular_price) : ""
  );
  const [costPrice, setCostPrice] = useState(
    product && product.cost_price ? String(product.cost_price) : ""
  );
  const [categorySlug, setCategorySlug] = useState(
    product?.category_slugs[0] || categories[0]?.slug || "ghee"
  );
  const [inStock, setInStock] = useState(product ? product.in_stock : true);
  const [shortDescription, setShortDescription] = useState(
    product?.short_description || ""
  );

  // Inline new category creation
  const [showNewCat, setShowNewCat] = useState(false);
  const [newCatName, setNewCatName] = useState("");

  // Images (max 3 total: existing kept URLs + newly selected files)
  const [existingImages, setExistingImages] = useState<string[]>(
    product ? Array.from(new Set(product.images.filter(Boolean))).slice(0, MAX_IMAGES) : []
  );
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [newPreviews, setNewPreviews] = useState<string[]>([]);

  // Variants
  const [variants, setVariants] = useState<ProductVariant[]>(initialVariants);

  // Trust & Purity Metadata
  const [origin, setOrigin] = useState(initialTrust.origin);
  const [process, setProcess] = useState(initialTrust.process);
  const [quality, setQuality] = useState(initialTrust.quality);
  const [storage, setStorage] = useState(initialTrust.storage);
  const [shelfLife, setShelfLife] = useState(initialTrust.shelfLife);
  const [promiseIntro, setPromiseIntro] = useState(initialTrust.promiseIntro);
  const [promisePointsText, setPromisePointsText] = useState(
    initialTrust.promisePoints.join("\n")
  );

  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  const totalImageCount = existingImages.length + newFiles.length;
  const remainingSlots = Math.max(0, MAX_IMAGES - totalImageCount);

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files || []);
    if (picked.length === 0) return;
    const allowed = picked.slice(0, remainingSlots);
    setNewFiles((prev) => [...prev, ...allowed]);
    setNewPreviews((prev) => [
      ...prev,
      ...allowed.map((f) => URL.createObjectURL(f)),
    ]);
    e.target.value = "";
  };

  const handleAddCategory = () => {
    if (!newCatName.trim()) return;
    setError("");
    startTransition(async () => {
      const res = await createCategoryAction(newCatName.trim());
      if (!res.ok || !res.category) {
        setError(res.error || "ক্যাটাগরি যোগ করা যায়নি");
        return;
      }
      if (res.categories) onCategoriesChange(res.categories);
      setCategorySlug(res.category.slug);
      setNewCatName("");
      setShowNewCat(false);
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const numPrice = Number(price);
    if (!name.trim() || !Number.isFinite(numPrice) || numPrice <= 0) {
      setError("পণ্যের সঠিক নাম ও বিক্রয় মূল্য দিন");
      return;
    }

    const fd = new FormData();
    if (mode === "edit" && product) {
      fd.set("id", String(product.id));
    }
    fd.set("name", name.trim());
    fd.set("price", String(Math.round(numPrice)));
    fd.set(
      "regular_price",
      String(Math.round(Number(regularPrice) || numPrice))
    );
    fd.set("cost_price", String(Math.max(0, Math.round(Number(costPrice) || 0))));
    fd.set("category_slug", categorySlug);
    fd.set("in_stock", inStock ? "1" : "0");
    fd.set("short_description", shortDescription.trim());
    fd.set("description", shortDescription.trim());
    fd.set("existing_images_json", JSON.stringify(existingImages));

    for (const file of newFiles) {
      fd.append("images", file);
    }

    const validVariants = variants
      .filter((v) => v.label.trim() && Number(v.price) > 0)
      .map((v, i) => ({
        ...v,
        id: v.id || `var-${i + 1}`,
        label: v.label.trim(),
        price: Math.round(Number(v.price)),
        regularPrice: Math.round(Number(v.regularPrice) || Number(v.price)),
        unitValue: Number(v.unitValue) || 100,
      }));
    fd.set("variants_json", JSON.stringify(validVariants));

    const trustPayload = {
      origin: origin.trim(),
      process: process.trim(),
      quality: quality.trim(),
      storage: storage.trim(),
      shelfLife: shelfLife.trim(),
      promiseIntro: promiseIntro.trim(),
      promisePoints: promisePointsText
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean),
    };
    fd.set("trust_meta_json", JSON.stringify(trustPayload));

    startTransition(async () => {
      const res =
        mode === "edit"
          ? await updateProductAction(fd)
          : await createProductAction(fd);
      if (!res.ok) {
        setError(res.error || "সেভ করা যায়নি");
        return;
      }
      onSaved(
        mode === "edit"
          ? `"${name.trim()}" সফলভাবে আপডেট হয়েছে`
          : `"${name.trim()}" সফলভাবে যোগ হয়েছে`
      );
      onClose();
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-forest-dark/50 p-3 backdrop-blur-xs sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-sand bg-ivory p-5 shadow-md sm:p-7">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-sand pb-4">
          <h2 className="font-display text-xl font-semibold text-forest">
            {mode === "edit" ? "পণ্য সম্পাদনা করুন" : "নতুন পণ্য যোগ করুন"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="rounded-lg p-1.5 text-espresso-muted hover:bg-linen hover:text-forest"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-terracotta/40 bg-terracotta/10 px-4 py-2.5 text-sm text-terracotta-dark">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-6">
          {/* 1. Basic Info */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-forest">
                পণ্যের নাম *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="যেমন: অর্গানিক চিয়া সিড"
                className="mt-1 h-10 w-full rounded-lg border border-sand bg-linen/60 px-3 text-sm text-espresso focus:border-forest focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-forest">
                মূল বিক্রয় মূল্য (৳) *
              </label>
              <input
                type="number"
                required
                min={1}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="220"
                className="mt-1 h-10 w-full rounded-lg border border-sand bg-linen/60 px-3 text-sm tabular-nums focus:border-forest focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-forest">
                নিয়মিত মূল্য (৳)
              </label>
              <input
                type="number"
                min={1}
                value={regularPrice}
                onChange={(e) => setRegularPrice(e.target.value)}
                placeholder="260"
                className="mt-1 h-10 w-full rounded-lg border border-sand bg-linen/60 px-3 text-sm tabular-nums focus:border-forest focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-forest">
                কেনা মূল্য / ক্রয় খরচ (৳)
              </label>
              <input
                type="number"
                min={0}
                value={costPrice}
                onChange={(e) => setCostPrice(e.target.value)}
                placeholder="যেমন: 150 (শুধু অ্যাডমিন দেখবে)"
                className="mt-1 h-10 w-full rounded-lg border border-sand bg-linen/60 px-3 text-sm tabular-nums focus:border-forest focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-forest">
                ক্যাটাগরি *
              </label>
              <CustomSelect
                value={categorySlug}
                onChange={(val) => {
                  if (val === "__new__") {
                    setShowNewCat(true);
                  } else {
                    setCategorySlug(val);
                    setShowNewCat(false);
                  }
                }}
                options={[
                  ...categories.map((cat) => ({
                    value: cat.slug,
                    label: cat.name,
                  })),
                  { value: "__new__", label: "+ নতুন ক্যাটাগরি যোগ করুন" },
                ]}
                wrapperClassName="mt-1"
                className="h-10 rounded-lg border border-sand bg-linen/60 px-3 text-sm text-espresso focus:border-forest focus:outline-none"
              />

              {showNewCat && (
                <div className="mt-2 flex gap-2">
                  <input
                    type="text"
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    placeholder="নতুন ক্যাটাগরির নাম লিখুন"
                    className="h-9 flex-1 rounded-lg border border-forest/40 bg-white px-3 text-xs focus:border-forest focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddCategory}
                    disabled={isPending}
                    className="h-9 rounded-lg bg-forest px-3.5 text-xs font-medium text-cream hover:bg-terracotta"
                  >
                    যোগ করুন
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-end sm:col-span-2">
              <label className="flex h-10 cursor-pointer items-center gap-2.5 rounded-lg border border-sand bg-linen/60 px-3.5 text-sm font-medium text-forest">
                <input
                  type="checkbox"
                  checked={inStock}
                  onChange={(e) => setInStock(e.target.checked)}
                  className="h-4 w-4 accent-forest"
                />
                <span>{inStock ? "স্টকে আছে" : "স্টক শেষ"}</span>
              </label>
            </div>
          </div>

          {/* 2. Photos Upload (Up to 3) */}
          <div className="border-t border-sand pt-4">
            <label className="block text-sm font-semibold text-forest">
              পণ্যের ছবি (সর্বোচ্চ ৩টি আপলোড করতে পারবেন)
            </label>
            <div className="mt-2.5 flex flex-wrap items-center gap-3">
              {existingImages.map((url, idx) => (
                <div
                  key={url + idx}
                  className="relative h-20 w-20 overflow-hidden rounded-lg border border-sand bg-photo-tile"
                >
                  <img
                    src={url}
                    alt={`ছবি ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setExistingImages((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="absolute right-1 top-1 rounded-full bg-black/65 p-1 text-white hover:bg-terracotta"
                    aria-label="ছবি সরান"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}

              {newPreviews.map((url, idx) => (
                <div
                  key={url}
                  className="relative h-20 w-20 overflow-hidden rounded-lg border border-forest/40 bg-photo-tile"
                >
                  <img
                    src={url}
                    alt={`নতুন ছবি ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setNewFiles((prev) => prev.filter((_, i) => i !== idx));
                      setNewPreviews((prev) => prev.filter((_, i) => i !== idx));
                    }}
                    className="absolute right-1 top-1 rounded-full bg-black/65 p-1 text-white hover:bg-terracotta"
                    aria-label="ছবি সরান"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}

              {remainingSlots > 0 && (
                <label className="flex h-20 w-28 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-sand bg-linen/60 text-xs font-medium text-espresso-muted transition-colors hover:border-forest hover:text-forest">
                  <ImagePlus className="h-5 w-5" />
                  <span>ছবি আপলোড</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={handleFilePick}
                    className="hidden"
                  />
                </label>
              )}
            </div>
          </div>

          {/* 3. Short Description */}
          <div className="border-t border-sand pt-4">
            <label className="block text-sm font-semibold text-forest">
              সংক্ষিপ্ত বিবরণ (দামের নিচে ৩–৪ লাইনে দেখাবে)
            </label>
            <textarea
              rows={3}
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              placeholder="পণ্যের উপকারিতা ও মূল বৈশিষ্ট্য এখানে সুন্দরভাবে লিখুন..."
              className="mt-1.5 w-full rounded-lg border border-sand bg-linen/60 px-3.5 py-2.5 text-sm text-espresso focus:border-forest focus:outline-none"
            />
          </div>

          {/* 4. Size / Weight Variants */}
          <div className="border-t border-sand pt-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-forest">
                  সাইজ / পরিমাণ ও দাম (১০০ গ্রাম, ২৫০ গ্রাম, ৫০০ গ্রাম ইত্যাদি)
                </h3>
                <p className="text-xs text-espresso-muted">
                  কোন পরিমাণে কত টাকা হবে এখানে নির্ধারণ করুন
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setVariants((prev) => [
                    ...prev,
                    {
                      id: `var-${Date.now()}`,
                      label: "",
                      price: 0,
                      regularPrice: 0,
                      unitValue: 100,
                      unitType: "weight",
                    },
                  ])
                }
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-forest bg-ivory px-3 text-xs font-medium text-forest hover:bg-forest hover:text-cream"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>সাইজ যোগ</span>
              </button>
            </div>

            <div className="mt-3 space-y-2.5">
              {variants.map((v, idx) => (
                <div
                  key={v.id + idx}
                  className="grid grid-cols-2 gap-2 rounded-lg border border-sand bg-linen/50 p-2.5 sm:grid-cols-12 sm:items-center"
                >
                  <input
                    type="text"
                    placeholder="যেমন: ১০০ গ্রাম"
                    value={v.label}
                    onChange={(e) => {
                      const val = e.target.value;
                      setVariants((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, label: val } : item
                        )
                      );
                    }}
                    className="col-span-2 h-9 rounded-md border border-sand bg-white px-2.5 text-xs sm:col-span-3"
                  />
                  <input
                    type="number"
                    min={1}
                    placeholder="বিক্রয় দাম (৳)"
                    value={v.price || ""}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setVariants((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, price: val } : item
                        )
                      );
                    }}
                    className="h-9 rounded-md border border-sand bg-white px-2.5 text-xs tabular-nums sm:col-span-2"
                  />
                  <input
                    type="number"
                    min={1}
                    placeholder="আসল দাম (৳)"
                    value={v.regularPrice || ""}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setVariants((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, regularPrice: val } : item
                        )
                      );
                    }}
                    className="h-9 rounded-md border border-sand bg-white px-2.5 text-xs tabular-nums sm:col-span-2"
                  />
                  <input
                    type="number"
                    min={1}
                    placeholder="পরিমাণ (যেমন 100)"
                    value={v.unitValue || ""}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setVariants((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, unitValue: val } : item
                        )
                      );
                    }}
                    className="h-9 rounded-md border border-sand bg-white px-2.5 text-xs tabular-nums sm:col-span-2"
                  />
                  <CustomSelect
                    value={v.unitType}
                    onChange={(val) => {
                      const unitType = val as ProductVariant["unitType"];
                      setVariants((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, unitType } : item
                        )
                      );
                    }}
                    options={[
                      { value: "weight", label: "গ্রাম/কেজি" },
                      { value: "volume", label: "মি.লি./লিটার" },
                      { value: "pack", label: "পিস/প্যাক" },
                    ]}
                    wrapperClassName="sm:col-span-2"
                    className="h-9 rounded-md border border-sand bg-white px-2 text-xs text-espresso focus:border-forest focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setVariants((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="inline-flex h-9 items-center justify-center rounded-md border border-sand text-espresso-muted hover:border-terracotta hover:text-terracotta sm:col-span-1"
                    aria-label="সাইজ মুছুন"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* 5. Trust & Purity Info + Purity Promise */}
          <div className="grid grid-cols-1 gap-5 border-t border-sand pt-4 lg:grid-cols-2">
            <div className="space-y-2.5">
              <h3 className="text-sm font-semibold text-forest">
                সংগ্রহ ও বিশুদ্ধতা তথ্য
              </h3>
              <input
                type="text"
                placeholder="উৎস (যেমন: বাছাইকৃত প্রিমিয়াম অর্গানিক চিয়া ফসল)"
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
                className="h-9 w-full rounded-lg border border-sand bg-linen/60 px-3 text-xs focus:border-forest focus:outline-none"
              />
              <input
                type="text"
                placeholder="প্রক্রিয়াকরণ"
                value={process}
                onChange={(e) => setProcess(e.target.value)}
                className="h-9 w-full rounded-lg border border-sand bg-linen/60 px-3 text-xs focus:border-forest focus:outline-none"
              />
              <input
                type="text"
                placeholder="মান নিশ্চয়তা"
                value={quality}
                onChange={(e) => setQuality(e.target.value)}
                className="h-9 w-full rounded-lg border border-sand bg-linen/60 px-3 text-xs focus:border-forest focus:outline-none"
              />
              <input
                type="text"
                placeholder="সংরক্ষণ নিয়ম"
                value={storage}
                onChange={(e) => setStorage(e.target.value)}
                className="h-9 w-full rounded-lg border border-sand bg-linen/60 px-3 text-xs focus:border-forest focus:outline-none"
              />
              <input
                type="text"
                placeholder="মেয়াদ (যেমন: প্যাকিং থেকে ২৪ মাস)"
                value={shelfLife}
                onChange={(e) => setShelfLife(e.target.value)}
                className="h-9 w-full rounded-lg border border-sand bg-linen/60 px-3 text-xs focus:border-forest focus:outline-none"
              />
            </div>

            <div className="space-y-2.5">
              <h3 className="text-sm font-semibold text-forest">
                আমাদের বিশুদ্ধতার প্রতিশ্রুতি
              </h3>
              <input
                type="text"
                placeholder="মূল লাইন (সংক্ষিপ্ত পরিচিতি)"
                value={promiseIntro}
                onChange={(e) => setPromiseIntro(e.target.value)}
                className="h-9 w-full rounded-lg border border-sand bg-linen/60 px-3 text-xs focus:border-forest focus:outline-none"
              />
              <textarea
                rows={5}
                placeholder="প্রতি লাইনে একটি করে পয়েন্ট লিখুন..."
                value={promisePointsText}
                onChange={(e) => setPromisePointsText(e.target.value)}
                className="w-full rounded-lg border border-sand bg-linen/60 px-3 py-2 text-xs leading-relaxed focus:border-forest focus:outline-none"
              />
            </div>
          </div>

          {/* Submit Row */}
          <div className="flex flex-wrap justify-end gap-3 border-t border-sand pt-4">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-10 items-center justify-center rounded-lg border border-sand bg-linen px-5 text-sm font-medium text-forest hover:border-forest"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex h-10 items-center justify-center rounded-lg bg-terracotta px-7 text-sm font-medium text-[#FFFDF8] transition-colors hover:bg-forest hover:text-cream disabled:opacity-60"
            >
              {isPending
                ? "সেভ হচ্ছে..."
                : mode === "edit"
                ? "পরিবর্তন সেভ করুন"
                : "পণ্য যোগ করুন"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
