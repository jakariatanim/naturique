import { getCategories, getProducts, getSiteConfig } from "@/lib/data";
import { TrackOrderClient } from "@/components/order/TrackOrderClient";

export const metadata = {
  title: "অর্ডার ট্র্যাক করুন — Naturique",
  description: "আপনার অর্ডার কোড ও মোবাইল নম্বর দিয়ে অর্ডারের বর্তমান অবস্থা জানুন।",
};

export default async function TrackOrderPage() {
  const config = await getSiteConfig();
  const categories = await getCategories();
  const products = await getProducts();

  return (
    <TrackOrderClient
      config={config}
      categories={categories}
      products={products}
    />
  );
}
