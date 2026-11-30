"use client";
import React, { useEffect, useState } from "react";
import Image from "next/image";
import "../../../globals.css";
import { Image_Url } from "../../const";

const SLIDES = [
  {
    img: "HomeAssets/HeroSecton/Banner1.png",
    heading1Part1: "Elevate Your",
    heading1Part2: "Disposable Needs",
    heading2: "Quality you can trust, delivered to your doorstep",
    heading3:
      "Explore our wide range of eco-friendly disposable products perfect for every occasion.",
  },
  {
    img: "HomeAssets/HeroSecton/Banner2.png",
    heading1Part1: "Elevate Your",
    heading1Part2: "Disposable Needs",
    heading2: "Quality you can trust, delivered to your doorstep",
    heading3:
      "Explore our wide range of eco-friendly disposable products perfect for every occasion.",
  },
  {
    img: "HomeAssets/HeroSecton/Banner3.png",
    heading1Part1: "Elevate Your",
    heading1Part2: "Disposable Needs",
    heading2: "Quality you can trust, delivered to your doorstep",
    heading3:
      "Explore our wide range of eco-friendly disposable products perfect for every occasion.",
  },
  {
    img: "HomeAssets/HeroSecton/Banner4.png",
    heading1Part1: "Elevate Your",
    heading1Part2: "Disposable Needs",
    heading2: "Quality you can trust, delivered to your doorstep",
    heading3:
      "Explore our wide range of eco-friendly disposable products perfect for every occasion.",
  },
  {
    img: "HomeAssets/HeroSecton/Banner5.png",
    heading1Part1: "Elevate Your",
    heading1Part2: "Disposable Needs",
    heading2: "Quality you can trust, delivered to your doorstep",
    heading3:
      "Explore our wide range of eco-friendly disposable products perfect for every occasion.",
  },
];

function HeroSlider() {
  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % SLIDES.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="relative w-screen h-[500px] md:h-[600px] overflow-hidden">
      {SLIDES.map((slide, index) => {
        const isCurrent = index === currentSlide;
        const isFirst = index === 0;
        return (
          <div
            key={slide.img}
            aria-hidden={!isCurrent}
            className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
              isCurrent ? "opacity-100 z-20" : "opacity-0 z-10"
            }`}
          >
            <Image
              src={`${Image_Url}${slide.img}`}
              alt=""
              fill
              priority={isFirst}
              fetchPriority={isFirst ? "high" : "auto"}
              loading={isFirst ? "eager" : "lazy"}
              sizes="100vw"
              className="object-cover object-center"
            />
          </div>
        );
      })}

      <div className="absolute inset-0 z-30 flex flex-col justify-center items-center lg:items-start lg:w-[800px] p-6 md:p-12 lg:p-24 text-white bg-black/30 lg:bg-transparent">
        <h1 className="text-3xl md:text-5xl lg:text-6xl font-bazaar font-bold mb-6 text-center lg:text-left">
          {SLIDES[currentSlide].heading1Part1} <br />
          {SLIDES[currentSlide].heading1Part2}
        </h1>
        <p className="font-semibold text-md md:text-xl lg:text-xl text-center lg:text-left">
          {SLIDES[currentSlide].heading2}
        </p>
        <p className="text-xs lg:text-lg lg:w-3/4 my-4 text-center lg:text-left">
          {SLIDES[currentSlide].heading3}
        </p>
      </div>
    </div>
  );
}

export default HeroSlider;
