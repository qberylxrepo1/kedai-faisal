import { StorefrontClient } from "@/components/StorefrontClient";
import { getCategories, getProducts, getShopSettings } from "@/lib/db";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const products = getProducts(false);
  const categories = getCategories();
  const settings = getShopSettings();

  return (
    <StorefrontClient
      initialProducts={products}
      categories={categories}
      settings={settings}
    />
  );
}
