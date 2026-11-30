// ─── SERVER COMPONENT ─────────────────────────────────────────────────────────
// Blog listing — blogs fetched server-side, titles visible in initial HTML.
// ─────────────────────────────────────────────────────────────────────────────

import BlogClient from "../src/Pages/Blog";
import CustomHeroSection from "../src/components/CustomHeroSection";

// export const revalidate = 300;

// ─── Server fetch ─────────────────────────────────────────────────────────────
async function getPageData() {
  try {
    const [metaRes, blogsRes] = await Promise.all([
      fetch(`${API_BASE}/page/detail/10`, { next: { revalidate: 300 } }),
      fetch(`${API_BASE}/blogs/index`, { next: { revalidate: 300 } }),
    ]);

    const meta = metaRes.ok ? await metaRes.json() : null;
    const blogs = blogsRes.ok ? await blogsRes.json() : null;
    console.log("blogs data", blogs);

    return {
      meta: meta?.data || null,
      blogs: blogs?.data || [],
      totalPages: blogs?.pagination?.last_page || 1,
    };
  } catch {
    return { meta: null, blogs: [], totalPages: 1 };
  }
}

import { resolveCanonical } from "../lib/getCanonicalUrl";
import { API_BASE } from "../../constants/constants";

// ─── Metadata ─────────────────────────────────────────────────────────────────
export async function generateMetadata() {
  const { meta } = await getPageData();
  const canonical = resolveCanonical(meta?.canonical_url, "/blog/");

  return {
    title: meta?.meta_title || "Blog - Disposable Bazar",
    description: meta?.meta_description || "Read our latest blog posts.",
    ...(meta?.focus_keyword ? { keywords: meta.focus_keyword } : {}),
    alternates: canonical ? { canonical } : undefined,
    // robots: {
    //   index: meta?.robots_index !== "noindex",
    //   follow: meta?.robots_follow !== "nofollow",
    //   googleBot: {
    //     index: meta?.robots_index !== "noindex",
    //     follow: meta?.robots_follow !== "nofollow",
    //   },
    // },
  };
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default async function Page() {
  const { blogs, totalPages } = await getPageData();

  // Also fetch categories for sidebar — avoids client-side fetch
  let categories = [];
  try {
    const catRes = await fetch(`${API_BASE}/product/category`, { next: { revalidate: 3600 } });
    if (catRes.ok) {
      const catJson = await catRes.json();
      categories = catJson?.data || [];
    }
  } catch { categories = []; }

  return (
    <>
      {/* ✅ Inject ALL blog schemas safely */}
      {blogs?.map((blog) => {
        let parsedSchema = null;

        try {
          parsedSchema = blog?.blogSeoMetadata?.schema
            ? JSON.stringify(JSON.parse(blog.blogSeoMetadata.schema))
            : null;
        } catch (e) {
          parsedSchema = null;
        }

        return (
          parsedSchema && (
            <script
              key={blog.id}
              type="application/ld+json"
              dangerouslySetInnerHTML={{ __html: parsedSchema }}
            />
          )
        );
      })}

      {/* ✅ SSR fallback for SEO */}
      <noscript>
        <ul>
          {blogs.slice(0, 10).map((b) => (
            <li key={b.id}>
              <a href={`/${b.slug}`}>{b.title}</a>
            </li>
          ))}
        </ul>
      </noscript>

      <CustomHeroSection heading="Hot Topics" path="Blog " bgImage="CustomHeroAssets/banners.png" />

      {/* ✅ Client component — receives SSR data as props */}
      <BlogClient initialBlogs={blogs} initialCategories={categories} initialTotalPages={totalPages} />
    </>
  );
}