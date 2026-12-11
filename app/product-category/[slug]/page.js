// ─── SERVER COMPONENT ─────────────────────────────────────────────────────────
// Product category page — crawler-safe SSR. Never throws 500.
// notFound() only for genuinely missing categories, not API failures.
// ─────────────────────────────────────────────────────────────────────────────

import { notFound } from "next/navigation";
import CustomHeroSection from "../../src/components/CustomHeroSection";
import CategoryPageClient from "./CategoryPageClient";
import { resolveCanonical } from "../../lib/getCanonicalUrl";
import { fetchJson } from "../../lib/fetchWithTimeout";
import { toCategorySummary, toProductSummary } from "../../lib/product-summaries";
import { API_BASE } from "../../../constants/constants";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const BLOCKED_SLUGS = new Set(["kraft-paper-rectangular-bowl"]);

const normalize = (s) =>
  decodeURIComponent(String(s || ""))
    .toLowerCase()
    .replace(/\/+$/, "");

function findCatBySlug(cats, targetSlug) {
  for (const c of cats) {
    if (normalize(c.slug) === normalize(targetSlug)) return c;
    if (c.subCategories?.length) {
      const found = findCatBySlug(c.subCategories, targetSlug);
      if (found) return found;
    }
  }
  return null;
}

async function getPageData(slug) {
  try {
    const { data: catData } = await fetchJson(`${API_BASE}/product/category`, {
      next: { revalidate: 300 },
    });

    if (!catData?.data)
      return { cat: null, products: [], category: null, apiDown: true };

    const cat = findCatBySlug(catData.data, slug);
    if (!cat)
      return { cat: null, products: [], category: null, apiDown: false };

    const { data: prodData } = await fetchJson(
      `${API_BASE}/search/product?category_id=${cat.id}&sort_by=1`,
      { next: { revalidate: 300 } },
    );

    const products = Array.isArray(prodData?.data)
      ? prodData.data.map(toProductSummary).filter(Boolean)
      : [];

    return {
      cat,
      products,
      category: toCategorySummary(prodData?.category || cat),
      apiDown: false,
    };
  } catch (err) {
    console.error("[category/page] getPageData error:", err?.message);
    return { cat: null, products: [], category: null, apiDown: true };
  }
}

export async function generateMetadata({ params }) {
  try {
    const { slug } = await params;
    if (BLOCKED_SLUGS.has(String(slug || "").replace(/\/+$/, ""))) {
      // return { robots: { index: false, follow: false } };
      return false;
    }

    const { cat, apiDown } = await getPageData(slug || "");
    const seo = cat?.categorySeoMetadata;
    const slugClean = String(slug || "").replace(/^\/+|\/+$/g, "");
    const canonical = resolveCanonical(
      seo?.canonical_url,
      `/product-category/${slugClean}/`,
    );
    const title =
      seo?.meta_title ||
      cat?.name ||
      (apiDown ? "Product Category - Disposable Bazaar" : "Product Category");
    const description =
      seo?.meta_description ||
      `Browse ${cat?.name || "products"} at Disposable Bazaar.`;

    return {
      title,
      description,
      alternates: canonical ? { canonical } : undefined,
      openGraph: { title, description, siteName: "Disposable Bazaar" },
      twitter: { card: "summary", title, description },
      // robots: {
      //   index: true,
      //   follow: true,
      //   googleBot: { index: true, follow: true },
      // },
    };
  } catch (err) {
    console.error("[category/page] generateMetadata error:", err?.message);
    return {
      title: "Product Category - Disposable Bazaar",
      description: "Browse our product categories at Disposable Bazaar.",
      // robots: { index: true, follow: true },
    };
  }
}

export default async function Page({ params }) {
  try {
    const { slug } = await params;
    const slugStr = String(slug || "");

    if (BLOCKED_SLUGS.has(slugStr.replace(/\/+$/, ""))) {
      notFound();
    }

    const { cat, products, category, apiDown } = await getPageData(slugStr);

    // Only 404 if category genuinely doesn't exist (API was up but returned nothing)
    if (!cat && !apiDown) notFound();

    let schema = null;
    try {
      const raw = cat?.categorySeoMetadata?.schema;
      if (raw) {
        JSON.parse(raw);
        schema = raw;
      }
    } catch {
      schema = null;
    }

    return (
      <>
        {schema && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: schema }}
          />
        )}
        <CustomHeroSection
          heading={category?.name || cat?.name || "Discover Our Product Range"}
          heroImage={category?.hero_banner_image || category?.image || cat?.hero_banner_image || cat?.image || ""}
          path="Shop"
          path2={category?.name || cat?.name}
          hideContent={true}
        />
        <CategoryPageClient
          initialData={cat ? { products, category } : null}
        />
      </>
    );
  } catch (err) {
    console.error("[category/page] render error:", err?.message);
    return (
      <div className="below-header">
        <CategoryPageClient initialData={null} />
      </div>
    );
  }
}
