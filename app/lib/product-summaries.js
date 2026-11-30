/**
 * Compact product/category payloads for client rendering.
 *
 * The upstream search/product endpoint returns full product records with long
 * HTML descriptions (~2.6 MB for 224 products). Passing those through the RSC
 * payload creates inline scripts over Lighthouse's 512 KB source-map threshold.
 * These helpers keep only the fields the shop and inquiry UI actually use.
 */

import { API_BASE } from "../../constants/constants";
import { fetchJson } from "./fetchWithTimeout";

// Upstream search/product responses are >2 MB, so Next's data cache refuses
// them. Cache the compacted result in-process instead and dedupe in-flight
// requests from metadata + page renders.
const CACHE_TTL_MS = 5 * 60 * 1000;
const cache = new Map();

async function cached(key, loader) {
  const now = Date.now();
  const entry = cache.get(key);
  if (entry?.value && entry.expires > now) return entry.value;
  if (entry?.promise) return entry.promise;

  const promise = loader()
    .then((value) => {
      cache.set(key, { value, expires: Date.now() + CACHE_TTL_MS });
      return value;
    })
    .catch((error) => {
      cache.delete(key);
      throw error;
    });
  cache.set(key, { promise });
  return promise;
}

function compactVariant(variant) {
  if (!variant || typeof variant !== "object") return null;
  return {
    id: variant.id,
    pack_size: variant.pack_size,
    price: variant.price,
    price_per_piece: variant.price_per_piece,
  };
}

function compactProduct(product) {
  if (!product || typeof product !== "object") return null;
  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    is_customizeable: product.is_customizeable,
    image_path: product.image_path,
    category: product.category
      ? {
          id: product.category.id,
          name: product.category.name,
          slug: product.category.slug,
        }
      : null,
    product_image: (Array.isArray(product.product_image)
      ? product.product_image
      : []
    )
      .slice(0, 2)
      .map((image) => ({
        image: image?.image,
        image_alt: image?.image_alt,
      })),
    product_variants: (Array.isArray(product.product_variants)
      ? product.product_variants
      : []
    )
      .map(compactVariant)
      .filter(Boolean),
  };
}

function compactCategory(category) {
  if (!category || typeof category !== "object") return null;
  return {
    id: category.id,
    parent_id: category.parent_id,
    name: category.name,
    slug: category.slug,
    image: category.image,
    hero_banner_image: category.hero_banner_image,
    subCategories: (Array.isArray(category.subCategories)
      ? category.subCategories
      : []
    )
      .map(compactCategory)
      .filter(Boolean),
  };
}

export async function fetchCompactProducts(query = "") {
  const suffix = query.startsWith("?") || query === "" ? query : `?${query}`;
  return cached(`products:${suffix}`, async () => {
    const { data } = await fetchJson(
      `${API_BASE}/search/product${suffix}`,
      { cache: "no-store" },
      15000,
    );

    const raw = data?.data;
    const products = Array.isArray(raw)
      ? raw
      : Array.isArray(raw?.is_customizeable)
        ? raw.is_customizeable
        : [];

    return products.map(compactProduct).filter(Boolean);
  });
}

export async function fetchHomeProducts(query = "category_id=28&sort_by=1") {
  const products = await fetchCompactProducts(query);
  return products.map((product) => ({
    id: product.id,
    name: product.name,
    slug: product.slug,
    product_image: product.product_image,
  }));
}

export async function fetchCompactCategories() {
  return cached("categories", async () => {
    const { data } = await fetchJson(
      `${API_BASE}/product/category`,
      { cache: "no-store" },
      15000,
    );

    const categories = Array.isArray(data?.data) ? data.data : [];
    return categories.map(compactCategory).filter(Boolean);
  });
}

export {
  compactProduct as toProductSummary,
  compactCategory as toCategorySummary,
};
