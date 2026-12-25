import { getCategories, getProducts, getSiteConfig } from "@/lib/data";
import { dbGetSettings } from "@/lib/db";
import { mergeReadyCombos } from "@/lib/combos";
import { PantryBuilderClient } from "@/components/pantry/PantryBuilderClient";

export const dynamic = "force-dynamic";

export default async function PantryPage() {
  const config = await getSiteConfig();
  const categories = await getCategories();
  const products = await getProducts();
  const settings = await dbGetSettings();
  const readyCombos = mergeReadyCombos(settings.family_combos_json);

  return (
    <PantryBuilderClient
      config={config}
      categories={categories}
      products={products}
      readyCombos={readyCombos}
    />
  );
}
