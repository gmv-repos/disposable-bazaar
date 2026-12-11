import React from "react";
import { assetUrl, Image_Url } from "../const";
import Link from "next/link";
import SafeImage from "./SafeImage";

// Was `${Assets_Url}CustomHeroAssets/...` (no slash → invalid host → page crash,
// and the file actually lives under /public/Frontend/Assets/).
const DEFAULT_HERO_BG = `${Image_Url}CustomHeroAssets/CustomHeroBgImg.svg`;

function CustomHeroSection({
    heading,
    path,
    path2,
    title,
    bgImage,
    heroImage,
    custom,
    hideContent,
}) {
    const backgroundImageUrl = custom === "customization" ? "/images/customization-banner.jpeg" : custom === "shop" ? "/images/shop-all-banner.jpeg" : heroImage
        ? `${assetUrl(heroImage)}`
        : bgImage
            ? bgImage.startsWith("http") || bgImage.startsWith("/")
                ? bgImage
                : `${Image_Url}${bgImage}`
            : DEFAULT_HERO_BG;

    const isWideHero = custom === "shop" || custom === "customization";
    const isExternalHero = /^https?:\/\//.test(backgroundImageUrl) && !backgroundImageUrl.includes("dbapi.xstoreo.com");

    return (
        <div className={`w-full flex items-center text-black relative bg-[#20202c]
    ${isWideHero ? "h-auto" : "h-[250px] md:h-[500px] overflow-hidden"}
    ${isWideHero ? "" : "2xl:h-[500px]"}`}

            style={{
                marginTop: "90px",
                ...(isWideHero ? { aspectRatio: "3 / 1" } : {}),
            }}
        >
            {/* SafeImage: if the banner file is missing (e.g. 422 from the API host),
                fall back to the default hero background instead of an empty box. */}
            <SafeImage
                fill
                priority
                unoptimized={isExternalHero}
                src={backgroundImageUrl}
                fallbackSrc={DEFAULT_HERO_BG}
                alt=""
                className={isWideHero ? "object-contain object-top" : "object-cover"}
                sizes="100vw"
            />
            {/* Dark overlay for text readability — only when content is visible */}
            {!hideContent && <div className="absolute inset-0 bg-black/50" />}

            {/* Left text content */}
            {hideContent ? null : (
                <div className="md:w-[40%] md:pl-20 pl-10 relative z-10">
                    {heading && (
                        <h1 className="md:text-6xl text-5xl font-bazaar text-white">
                            {heading}
                        </h1>
                    )}
                    {/* Optional subtitle: avoid rendering an empty heading when no title is provided. */}
                    {title && (
                        <h1 className="md:text-5xl text-4xl font-bazaar text-white">
                            {title}
                        </h1>
                    )}

                    {path2 ? (
                        <p className="text-lg text-white">
                            <Link aria-label="Home" href={"/"}>Home</Link> /{" "}
                            <Link aria-label={path} href={"/shop"}>{path}</Link> / {path2}
                        </p>
                    ) : (
                        <p className="text-lg text-white">
                            <Link aria-label="Home" href={"/"}>Home</Link> / {path}
                        </p>
                    )}
                </div>
            )}

            {/* Decorative images */}
            {/* <img data-aos='fade-right' src={`${Image_Url}CustomHeroAssets/Cup.svg`} className='absolute -bottom-10 left-0 w-18' alt="" />
      <img data-aos='fade-down' src={`${Image_Url}CustomHeroAssets/glass.svg`} className='absolute top-6 md:right-36 right-0 w-18' alt="" />
      <img data-aos='fade-left' src={`${Image_Url}CustomHeroAssets/shopper.svg`} className='absolute md:bottom-16 bottom-8 right-0 w-18' alt="" />
      <img data-aos='fade-up' src={`${Image_Url}CustomHeroAssets/basket.svg`} className='absolute hidden md:block bottom-16 right-[30rem] w-18' alt="" /> */}
        </div>
    );
}

export default CustomHeroSection;
