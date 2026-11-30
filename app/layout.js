import "./globals.css";
import React, { Suspense } from "react";
import { CartProvider } from "../app/src/Context/CartContext";
import { WishlistProvider } from "../app/src/Context/WishlistContext";
import { UserProvider } from "../app/src/Context/UserContext";
import { BundleProvider } from "../app/src/Context/BundleContext";
import Header from "../app/src/components/Header/Header";
import Footer from "../app/src/components/Footer/Footer";
import { getSiteBaseUrl } from "./lib/getCanonicalUrl";

const siteOrigin = getSiteBaseUrl();

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata = {
  ...(siteOrigin ? { metadataBase: new URL(siteOrigin) } : {}),
  title: "Disposable Bazaar",
  description: "Quality disposable products",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta
          name="description"
          content="Shop disposable food packaging, containers, cups, and custom printing supplies online at Disposable Bazaar."
        />
      </head>
      <body suppressHydrationWarning>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[9999] focus:rounded focus:bg-white focus:px-4 focus:py-2 focus:text-black"
        >
          Skip to content
        </a>
        <UserProvider>
          <CartProvider>
            <BundleProvider>
              <WishlistProvider>
                <Suspense fallback={null}>
                  <Header />
                </Suspense>

                {/* Keep the footer inside the same boundary as page content so
                    streaming pages cannot paint the footer at the top first. */}
                <Suspense fallback={null}>
                  <main id="main-content">{children}</main>
                  <Footer />
                </Suspense>
              </WishlistProvider>
            </BundleProvider>
          </CartProvider>
        </UserProvider>
      </body>
    </html>
  );
}
