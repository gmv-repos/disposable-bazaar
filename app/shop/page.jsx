// ─── SERVER COMPONENT ─────────────────────────────────────────────────────────
import CustomHeroSection from "../src/components/CustomHeroSection";
import ShopClient from "../src/Pages/ShopClient";
import { resolveCanonical } from "../lib/getCanonicalUrl";
import {
  fetchCompactCategories,
  fetchCompactProducts,
} from "../lib/product-summaries";
import { API_BASE } from "../../constants/constants";
// import ShopClient from "../src/Pages/ShopClient";

export const dynamic = "force-dynamic";
export const revalidate = 0;

// ─── Shared data fetch (metadata + schema + products) ─────────────────────────
async function getPageData() {
  try {
    const res = await fetch(`${API_BASE}/page/detail/1`, {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.data || null;
  } catch {
    return null;
  }
}

async function fetchProducts() {
  return fetchCompactProducts("?sort_by=1");
}

async function fetchCategories() {
  return fetchCompactCategories();
}

export async function generateMetadata() {
  const pageData = await getPageData();
  const canonical = resolveCanonical(pageData?.canonical_url, "/shop/");
  return {
    title: pageData?.meta_title || "Shop - Disposable Bazar",
    description:
      pageData?.meta_description ||
      "Browse our full collection of disposable products.",
    ...(pageData?.focus_keyword ? { keywords: pageData.focus_keyword } : {}),
    alternates: canonical ? { canonical } : undefined,
    // robots: {
    //   index: pageData?.robots_index !== "noindex",
    //   follow: pageData?.robots_follow !== "nofollow",
    //   googleBot: {
    //     index: pageData?.robots_index !== "noindex",
    //     follow: pageData?.robots_follow !== "nofollow",
    //   },
    // },
  };
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default async function Page() {
  const [pageData, products, categories] = await Promise.all([
    getPageData(),
    fetchProducts(),
    fetchCategories(),
  ]);

  return (
    <>
      {/* JSON-LD Schema — injected into <head>, Google reads for rich results */}
      {pageData?.schema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: pageData.schema }}
        />
      )}

      <div className="pt-1 md:pt-4">
        <CustomHeroSection
          heading="Shop All"
          path="Shop"
          custom="shop"
          bgImage="/CustomHeroAssets/shopbanner.jpeg"
          hideContent={true}
        />

        {/* SSR product links — Google indexes these immediately */}
        <noscript>
          <ul className="sr-only">
            {products.slice(0, 12).map((p) => (
              <li key={p.id}>
                <a
                  href={
                    p.is_customizeable
                      ? `/customization/${p.slug}`
                      : `/product/${p.slug}`
                  }
                >
                  {p.name}
                </a>
              </li>
            ))}
          </ul>
        </noscript>

        <ShopClient initialProducts={products} initialCategories={categories} />
      </div>
    </>
  );
}
