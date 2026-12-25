import { getCategories, getProducts, getSiteConfig } from "@/lib/data";
import { dbGetSettings } from "@/lib/db";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";

export const dynamic = "force-dynamic";

export default async function TermsPage() {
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
            শর্তাবলি
          </h1>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-cream/85 sm:text-base">
            {settings.terms_note ||
              "Naturique থেকে পণ্য অর্ডার ও সেবা গ্রহণের সাধারণ নিয়মাবলি"}
          </p>
        </div>
      </section>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 lg:py-12">
        <div className="space-y-6 rounded-xl border border-sand bg-ivory p-6 text-sm leading-relaxed text-espresso-muted sm:p-8">
          <section className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-forest">
              ১. অর্ডার ও মূল্য
            </h2>
            <p>
              ওয়েবসাইটে প্রদর্শিত সকল পণ্যের মূল্য বাংলাদেশি টাকায় (৳) নির্ধারিত। স্টক ও বাজার পরিস্থিতি অনুযায়ী মূল্য বা অফার পূর্ব ঘোষণা ছাড়াই পরিবর্তিত হতে পারে।
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-forest">
              ২. ডেলিভারি ও ক্যাশ অন ডেলিভারি
            </h2>
            <p>
              ঢাকার ভেতরে সাধারণত ২৪–৪৮ ঘণ্টার মধ্যে (ডেলিভারি চার্জ ৳{config.delivery_inside_dhaka}) এবং ঢাকার বাইরে ৪৮–৭২ ঘণ্টার মধ্যে (ডেলিভারি চার্জ ৳{config.delivery_outside_dhaka}) পণ্য পৌঁছে দেওয়া হয়। পণ্য হাতে পেয়ে যাচাই করে মূল্য পরিশোধের সুবিধা রয়েছে।
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-forest">
              ৩. কুপন ও কম্বো অফার
            </h2>
            <p>
              নির্দিষ্ট কুপন কোড বা কম্বো অফার শুধুমাত্র নির্ধারিত শর্ত ও সময়সীমার মধ্যে প্রযোজ্য হবে। একসাথে একাধিক কুপন কোড ব্যবহার করা যাবে না।
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-forest">
              ৪. যোগাযোগ
            </h2>
            <p>
              যেকোনো প্রশ্ন বা সহায়তার জন্য কল করুন {config.phone} নম্বরে অথবা ইমেইল করুন {config.email} ঠিকানায়।
            </p>
          </section>
        </div>
      </main>

      <Footer config={config} categories={categories} />
      <MobileBottomNav config={config} />
    </div>
  );
}
