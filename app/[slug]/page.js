// ─── SERVER COMPONENT ─────────────────────────────────────────────────────────
// Blog detail — crawler-safe SSR. Never throws 500.
// ─────────────────────────────────────────────────────────────────────────────

import Image from "next/image";
import BlogDetailPage from "./BlogDetailPage";
import { resolveCanonical } from "../lib/getCanonicalUrl";
import { fetchJson } from "../lib/fetchWithTimeout";
import { Assets_Url, assetUrl, Image_Url } from "../src/const";
import { API_BASE, API_Image_BASE } from "../../constants/constants";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const SITE = "https://dispasible-bazar-persnal.vercel.app";

async function getBlogData(slug) {
  try {
    const { data } = await fetchJson(`${API_BASE}/blogs/s/details`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug: `${slug}/` }),
      cache: "no-store",
    });

    if (!data || data.status !== "success") return null;
    const blogData = data.data || null;

    // Fetch main_image from listing if missing
    if (blogData?.blog && !blogData.blog.main_image) {
      try {
        const { data: listData } = await fetchJson(`${API_BASE}/blogs/index`, {
          cache: "no-store",
        });
        const match = listData?.data?.find?.(
          (b) => b.slug === `${slug}/` || b.slug === slug,
        );
        if (match?.main_image) {
          blogData.blog.main_image = match.main_image.replace(/\/+$/, "");
        }
      } catch {
        /* ignore */
      }
    }

    return blogData;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }) {
  try {
    const { slug } = await params;
    const data = await getBlogData(slug || "");
    const seo = data?.blog?.blogSeoMetadata;
    const blog = data?.blog;

    const title = seo?.meta_title || blog?.title || "Blog - Disposable Bazaar";
    const description =
      seo?.meta_description ||
      blog?.excerpt ||
      "Read the latest articles from Disposable Bazaar.";
    const fallbackPath = slug
      ? `/${String(slug).replace(/^\/+|\/+$/g, "")}/`
      : "/blog/";
    const canonical = resolveCanonical(seo?.canonical_url, fallbackPath);

    const imageUrl = blog?.main_image
      ? `${API_Image_BASE}/${String(blog.main_image).replace(/^\/+/, "")}`
      : `${SITE}/og-default.jpg`;

    return {
      title,
      description,
      ...(seo?.focus_keyword ? { keywords: seo.focus_keyword } : {}),
      alternates: canonical ? { canonical } : undefined,
      openGraph: {
        title,
        description,
        images: [imageUrl],
        type: "article",
        siteName: "Disposable Bazaar",
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: [imageUrl],
      },
      // robots: {
      //   index: true,
      //   follow: true,
      //   googleBot: { index: true, follow: true },
      // },
    };
  } catch (err) {
    console.error("[slug/page] generateMetadata error:", err?.message);
    return {
      title: "Blog - Disposable Bazaar",
      description: "Read the latest articles from Disposable Bazaar.",
      // robots: { index: true, follow: true },
    };
  }
}

export default async function Page({ params }) {
  try {
    const { slug } = await params;
    const data = await getBlogData(slug || "");
    const blog = data?.blog || null;
    const recommendedBlogs = data?.recommended_blogs || [];

    let schema = null;
    try {
      const raw = blog?.blogSeoMetadata?.schema;
      if (raw) {
        schema = JSON.stringify(JSON.parse(raw)).replace(/</g, "\\u003c");
      }
    } catch {
      schema = null;
    }

    const coverImageUrl = blog?.main_image
      ? `${assetUrl(String(blog.main_image).replace(/^\/+/, ""))}`.replace(/\/+$/, "")
      : `${Image_Url}BlogsSection/BlogCover.svg`;
    const hero = blog ? (
      <div
        className="flex items-end relative min-h-[250px] sm:min-h-[350px] md:min-h-[450px] lg:min-h-[550px] text-white w-full bg-[#20202c]"
        style={{ width: "100%", height: "25rem" }}
      >
        <Image
          fill
          priority
          src={coverImageUrl}
          alt=""
          className="object-cover"
          sizes="100vw"
        />
        <div className="absolute inset-0 bg-black/55" />
        <div className="px-4 sm:px-6 md:px-10 lg:pl-32 lg:pb-24 pb-12 relative z-10 w-full">
          <div className="flex gap-2 flex-wrap text-sm sm:text-base">
            <p>Categories: {blog.category} -</p>
            <p>{blog.date}</p>
          </div>
          <h1 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl lg:w-2/3 w-full">{blog.title}</h1>
        </div>
      </div>
    ) : null;

    return (
      <>
        {schema && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: schema }}
          />
        )}
        <BlogDetailPage
          initialBlog={blog}
          initialRecommended={recommendedBlogs}
          hero={hero}
        />
      </>
    );
  } catch (err) {
    console.error("[slug/page] render error:", err?.message);
    return (
      <BlogDetailPage initialBlog={null} initialRecommended={[]} />
    );
  }
}
