import type { ReviewRecord } from "@/lib/db";
import type { Product } from "@/types";

const REVIEWER_PROFILES = [
  { name: "তানভীর আহমেদ", location: "মিরপুর, ঢাকা" },
  { name: "ফারজানা রহমান", location: "ধানমন্ডি, ঢাকা" },
  { name: "কামরুল হাসান", location: "উত্তরা, ঢাকা" },
  { name: "নুসরাত জাহান", location: "আগ্রাবাদ, চট্টগ্রাম" },
  { name: "সাইফুল ইসলাম", location: "জিন্দাবাজার, সিলেট" },
  { name: "মেহজাবীন আক্তার", location: "বনানী, ঢাকা" },
];

export function getSampleProductReviews(product: Product): ReviewRecord[] {
  const seed = product.id % REVIEWER_PROFILES.length;
  const p1 = REVIEWER_PROFILES[seed];
  const p2 = REVIEWER_PROFILES[(seed + 1) % REVIEWER_PROFILES.length];
  const p3 = REVIEWER_PROFILES[(seed + 2) % REVIEWER_PROFILES.length];

  const categorySlug = product.category_slugs[0] || "";
  const specificComment = categorySlug.includes("ghee")
    ? "দানা ও আসল ঘ্রাণ একদম খাঁটি ঘিয়ের মতো। প্যাকেজিং খুব নিরাপদ ছিল, কোনো লিক হয়নি"
    : categorySlug.includes("honey")
    ? "মধুর ঘনত্ব ও স্বাদ অসাধারণ। বাচ্চারা খুব পছন্দ করেছে, আবার অর্ডার করবো"
    : categorySlug.includes("oil")
    ? "রান্নায় দারুণ ঝাঁঝ ও আসল ঘ্রাণ পাওয়া যায়। বোতলটি ভালোভাবে সিল করা ছিল"
    : categorySlug.includes("dates")
    ? "খেজুরগুলো একদম তাজা ও নরম। কোনো শুকনো বা নষ্ট খেজুর পাইনি, প্যাকিং খুব ভালো"
    : categorySlug.includes("nuts")
    ? "বাদামগুলো একদম মচমচে ও ফ্রেশ। দাম অনুযায়ী মান বেশ ভালো লেগেছে"
    : "পণ্যের মান খুবই ভালো ও পরিচ্ছন্ন প্যাকেজিংয়ে ঠিক সময়ে হাতে পেয়েছি। পরিবারের সবার পছন্দ হয়েছে";

  return [
    {
      id: -(product.id * 10 + 1),
      product_id: product.id,
      product_name: product.name,
      customer_name: p1.name,
      location: p1.location,
      rating: 5,
      comment: specificComment,
      image_path: product.thumbnail || "/images/combo-box.jpg",
      status: "approved",
      created_at: "",
    },
    {
      id: -(product.id * 10 + 2),
      product_id: product.id,
      product_name: product.name,
      customer_name: p2.name,
      location: p2.location,
      rating: 4.5,
      comment:
        "ডেলিভারি দ্রুত পেয়েছি এবং বক্সের প্যাকেজিং বেশ পরিচ্ছন্ন ছিল। মান দেখে মনে হয়েছে আসল পণ্য",
      image_path:
        product.id % 2 === 0
          ? "/images/reviews/delivery-unboxed-1.jpg"
          : "/images/combo-box.jpg",
      status: "approved",
      created_at: "",
    },
    {
      id: -(product.id * 10 + 3),
      product_id: product.id,
      product_name: product.name,
      customer_name: p3.name,
      location: p3.location,
      rating: 4.5,
      comment:
        "নিয়মিত ব্যবহারের জন্য ভালো একটি পণ্য। ক্যাশ অন ডেলিভারিতে দেখে নিয়ে তারপর পেমেন্ট করেছি",
      image_path: "/images/reviews/delivery-parcel-1.jpg",
      status: "approved",
      created_at: "",
    },
  ];
}
