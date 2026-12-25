import { getCategories, getProducts, getSiteConfig } from "@/lib/data";
import { dbGetSettings } from "@/lib/db";
import { ContactClient } from "@/components/contact/ContactClient";

export const dynamic = "force-dynamic";

export default async function ContactPage() {
  const config = await getSiteConfig();
  const categories = await getCategories();
  const products = await getProducts();
  const settings = await dbGetSettings();

  return (
    <ContactClient
      config={config}
      categories={categories}
      products={products}
      settings={settings}
    />
  );
}
