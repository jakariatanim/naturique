import { getAuth0Config } from "@/lib/auth0-config";
import { getCurrentCustomer } from "@/lib/customer-auth";
import { getCategories, getProducts, getSiteConfig } from "@/lib/data";
import { dbGetActiveCoupons, dbGetCustomerAddresses } from "@/lib/db";
import { CheckoutClient } from "@/components/checkout/CheckoutClient";

export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const config = await getSiteConfig();
  const categories = await getCategories();
  const products = await getProducts();
  const customer = await getCurrentCustomer();
  const auth0 = getAuth0Config();
  const savedAddresses = customer
    ? await dbGetCustomerAddresses(customer.id)
    : [];
  const coupons = await dbGetActiveCoupons();

  return (
    <CheckoutClient
      config={config}
      categories={categories}
      products={products}
      coupons={coupons}
      initialCustomer={customer}
      initialSavedAddresses={savedAddresses}
      auth0Configured={auth0.configured}
    />
  );
}
