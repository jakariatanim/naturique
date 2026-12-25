"use client";

import { useEffect } from "react";

export default function GooglePopupPage() {
  useEffect(() => {
    const hash = window.location.hash.startsWith("#")
      ? window.location.hash.slice(1)
      : window.location.hash;
    const params = new URLSearchParams(hash);
    const idToken = params.get("id_token") || "";

    if (window.opener && idToken) {
      window.opener.postMessage(
        { type: "GOOGLE_ID_TOKEN", idToken },
        window.location.origin
      );
    }
    window.close();
  }, []);

  return (
    <div className="flex min-h-screen items-center justify-center bg-linen p-6 text-center text-sm text-forest">
      Google অ্যাকাউন্ট যাচাই হচ্ছে... এই উইন্ডোটি স্বয়ংক্রিয়ভাবে বন্ধ হয়ে যাবে।
    </div>
  );
}
