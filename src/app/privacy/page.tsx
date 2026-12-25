import { getCategories, getProducts, getSiteConfig } from "@/lib/data";
import { dbGetSettings } from "@/lib/db";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";

export const dynamic = "force-dynamic";

export default async function PrivacyPage() {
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
            গোপনীয়তা নীতি
          </h1>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-cream/85 sm:text-base">
            {settings.privacy_policy_note ||
              "আপনার ব্যক্তিগত তথ্যের নিরাপত্তা ও গোপনীয়তা রক্ষায় আমাদের প্রতিশ্রুতি"}
          </p>
        </div>
      </section>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 lg:py-12">
        <div className="space-y-6 rounded-xl border border-sand bg-ivory p-6 text-sm leading-relaxed text-espresso-muted sm:p-8">
          <section className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-forest">
              ১. আমরা কী তথ্য সংগ্রহ করি
            </h2>
            <p>
              অর্ডার সম্পন্ন করতে ও ডেলিভারি পৌঁছে দিতে আমরা আপনার নাম, মোবাইল নম্বর এবং ডেলিভারি ঠিকানা সংগ্রহ করি।
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-forest">
              ২. তথ্যের ব্যবহার
            </h2>
            <p>
              আপনার তথ্য শুধুমাত্র অর্ডার কনফার্মেশন, কুরিয়ার ডেলিভারি এবং গ্রাহক সেবা প্রদানের কাজে ব্যবহৃত হয়। আমরা কোনো তৃতীয় পক্ষের কাছে আপনার ব্যক্তিগত তথ্য বিক্রি বা শেয়ার করি না।
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-forest">
              ৩. তথ্যের সুরক্ষা
            </h2>
            <p>
              আপনার সকল অর্ডার ও যোগাযোগের তথ্য আমাদের সুরক্ষিত ডাটাবেজে সংরক্ষিত থাকে। প্রয়োজনে তথ্য সংশোধন বা মুছে ফেলার জন্য {config.email} ঠিকানায় যোগাযোগ করতে পারবেন।
            </p>
          </section>
        </div>
      </main>

      <Footer config={config} categories={categories} />
      <MobileBottomNav config={config} />
    </div>
  );
}
