import { getCategories, getProducts, getSiteConfig } from "@/lib/data";
import { dbGetSettings } from "@/lib/db";
import { ContactClient } from "@/components/contact/ContactClient";

export const dynamic = "force-dynamic";

export default function ContactPage() {
  const config = getSiteConfig();
  const categories = getCategories();
  const products = getProducts();
  const settings = dbGetSettings();

  return (
    <ContactClient
      config={config}
      categories={categories}
      products={products}
      settings={settings}
    />
  );
}
