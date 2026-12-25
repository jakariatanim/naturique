import { getAuth0Config } from "@/lib/auth0-config";
import { getCurrentCustomer } from "@/lib/customer-auth";
import { getCategories, getProducts, getSiteConfig } from "@/lib/data";
import { dbGetCustomerAddresses, dbGetCustomerOrders } from "@/lib/db";
import { ProfileClient } from "@/components/profile/ProfileClient";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const config = await getSiteConfig();
  const categories = await getCategories();
  const products = await getProducts();
  const customer = await getCurrentCustomer();
  const auth0 = getAuth0Config();

  const addresses = customer
    ? await dbGetCustomerAddresses(customer.id)
    : [];
  const orders = customer
    ? await dbGetCustomerOrders(customer.id, customer.phone)
    : [];

  return (
    <ProfileClient
      config={config}
      categories={categories}
      products={products}
      initialCustomer={customer}
      initialAddresses={addresses}
      initialOrders={orders}
      auth0Configured={auth0.configured}
    />
  );
}
