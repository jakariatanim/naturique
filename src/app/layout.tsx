import type { Metadata } from "next";
import { Anek_Bangla, Plus_Jakarta_Sans } from "next/font/google";
import { LanguageProvider } from "@/lib/i18n";
import { CartProvider } from "@/context/CartContext";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { BackToTopButton } from "@/components/common/MotionPrimitives";
import { MotionConfig } from "framer-motion";
import { dbGetSettings } from "@/lib/db";
import "./globals.css";

const anekBangla = Anek_Bangla({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-anek-bangla",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  let settings: Record<string, string> = {};
  try {
    settings = await dbGetSettings();
  } catch {
    settings = {};
  }
  return {
    title:
      settings.seo_meta_title ||
      "Naturique — খাঁটি অর্গানিক ফুড ও গ্রোসারি স্টোর",
    description:
      settings.seo_meta_description ||
      "১০০% খাঁটি ঘি, মধু, সরিষার তেল, খেজুর ও অর্গানিক খাদ্যপণ্য। সারা দেশে ক্যাশ অন ডেলিভারি সুবিধা।",
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="bn"
      className={`${anekBangla.variable} ${plusJakarta.variable}`}
    >
      <body className="font-sans antialiased bg-linen text-espresso">
        <MotionConfig reducedMotion="user">
          <LanguageProvider>
            <CartProvider>
              {children}
              <CartDrawer />
              <BackToTopButton />
            </CartProvider>
          </LanguageProvider>
        </MotionConfig>
      </body>
    </html>
  );
}
