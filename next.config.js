/** @type {import('next').NextConfig} */
const nextConfig = {
  trailingSlash: true,
  // Keep static files such as /robots.txt and /sitemap.xml from being
  // redirected to a trailing-slash route handled by the catch-all page.
  skipTrailingSlashRedirect: true,
  productionBrowserSourceMaps: true,

  transpilePackages: [
    "@react-google-maps/api",
    "@react-oauth/google",
    "aos",
    "axios",
    "dompurify",
    "framer-motion",
    "html-react-parser",
    "html2canvas",
    "isomorphic-dompurify",
    "js-confetti",
    "leaflet",
    "react-icons",
    "react-leaflet",
    "react-toastify",
    "swiper",
    "uuid",
    "lucide-react",
  ],

  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "dbapi.xstoreo.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "ecommerce-inventory.thegallerygen.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "static.vecteezy.com",
        pathname: "/**",
      },
    ],
    deviceSizes: [640, 750, 828, 1080, 1200],
    imageSizes: [16, 32, 48, 64, 96, 128, 256],
    formats: ["image/webp"],
    minimumCacheTTL: 3600,
  },

  async headers() {
    const isProd = process.env.NODE_ENV === "production";
    return [
      // Only in production: dev chunk filenames don't change when code changes,
      // so an "immutable" header makes the browser keep running stale JS.
      ...(isProd
        ? [
            {
              source: "/_next/static/(.*)",
              headers: [
                {
                  key: "Cache-Control",
                  value: "public, max-age=31536000, immutable",
                },
              ],
            },
          ]
        : []),
    ];
  },

  compress: true,

  compiler: {
    removeConsole: false,
  },
};

module.exports = nextConfig;
