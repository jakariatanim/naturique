import { getCategories, getProducts, getSiteConfig } from "@/lib/data";
import { dbGetSettings } from "@/lib/db";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";

export const dynamic = "force-dynamic";

export default async function ReturnPolicyPage() {
  const config = await getSiteConfig();
  const categories = await getCategories();
  const products = await getProducts();
  const settings = await dbGetSettings();

  return (
    <div className="flex min-h-screen flex-col bg-linen text-forest">
      <Header config={config} products={products} categories={categories} />

      <section className="bg-forest text-cream">
        <div className="mx-auto max-w-4xl px-4 py-10 text-center sm:px-6 lg:py-12">
          <h1 className="font-display text-3xl font-semibold sm:text-4xl">
            রিটার্ন ও রিফান্ড নীতি
          </h1>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-cream/85 sm:text-base">
            {settings.return_policy_summary ||
              "পণ্যের মান বা ডেলিভারি সংক্রান্ত যেকোনো সমস্যায় সহজ পরিবর্তন ও রিটার্ন সুবিধা"}
          </p>
        </div>
      </section>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 lg:py-12">
        <div className="space-y-6 rounded-xl border border-sand bg-ivory p-6 text-sm leading-relaxed text-espresso-muted sm:p-8">
          <section className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-forest">
              ১. ডেলিভারির সময় যাচাই
            </h2>
            <p>
              ডেলিভারি ম্যানের সামনেই পণ্যের প্যাকেট ও সিল যাচাই করে নিন। কোনো পণ্য ক্ষতিগ্রস্ত, ভাঙা বা ভুল হলে ডেলিভারির সময়ই তা ফেরত দিতে পারবেন।
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-forest">
              ২. রিটার্ন ও পরিবর্তনের সময়সীমা
            </h2>
            <p>
              পণ্য গ্রহণের ৪৮ ঘণ্টার মধ্যে মান সংক্রান্ত কোনো অসংগতি পেলে ছবি বা ভিডিওসহ আমাদের সহায়তা ও অভিযোগ কেন্দ্রে জানান অথবা {config.phone} নম্বরে কল করুন। যাচাই সাপেক্ষে দ্রুত পণ্য পরিবর্তন বা রিফান্ড করা হবে।
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-forest">
              ৩. শর্তাবলি
            </h2>
            <p>
              খাদ্যপণ্যের ক্ষেত্রে মূল সিল অক্ষত থাকলে বা মানগত ত্রুটি প্রমাণিত হলে বিনা খরচে পরিবর্তন করে দেওয়া হবে।
            </p>
          </section>
        </div>
      </main>

      <Footer config={config} categories={categories} />
      <MobileBottomNav config={config} />
    </div>
  );
}
