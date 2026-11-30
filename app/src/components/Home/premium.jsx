"use client";
import React, { useEffect, useState } from 'react'
import Image from 'next/image';
import { Swiper, SwiperSlide } from 'swiper/react';

// Import Swiper styles
import 'swiper/css';
import 'swiper/css/pagination';
import 'swiper/css/navigation';


import '../Custom.css'


import { Pagination, Navigation } from 'swiper/modules';
import axios from '../../Utils/axios';
import { Loader } from '../Loader';
import Link from 'next/link';
import { API_Image_BASE } from '@/constants/constants';

const IMG_BASE = `${API_Image_BASE}/public/Frontend/Assets/`;


// Premium Section
function Premium({ initialProducts = [] }) {
    return (

        <div className="md:p-20 md:pb-0 py-10 relative">
            <div className="flex md:flex-row md:flex-row flex-col justify-start md:gap-10 gap-2 my-16 text-white items-center">
                <h2 data-aos='fade-right' className='md:w-1/2 w-11/12 md:text-start text-center font-bazaar md:text-6xl text-4xl text-white'>Plastic Containers</h2>
                <p data-aos='fade-left' className='md:w-1/3 w-11/12 md:text-start text-center md:text-lg text-sm'>Discover our versatile range of high-quality plastic containers. Perfect for all your storage needs, combining style and functionality.</p>
            </div>
            <Image data-aos='fade-left' src={`${IMG_BASE}HomeAssets/PremiumAssets/shoper.svg`} className='absolute hidden md:block top-0 right-0 w-32' alt="" width={500} height={500} />
            <Image data-aos='fade-left' src={`${IMG_BASE}HomeAssets/PremiumAssets/shoper2.svg`} className='absolute md:hidden block top-0 right-0 w-24' alt="" width={500} height={500} />

            <Slider initialProducts={initialProducts} />

        </div>
    )
}

export default Premium


const FALLBACK_IMG = `${API_Image_BASE}/public/Frontend/Assets/defaultImage.svg`;
const BASE_URL = `${API_Image_BASE}`;

function getProductImage(product, index = 0) {
    const img = product?.product_image?.[index]?.image;
    if (!img) return FALLBACK_IMG;
    if (img.startsWith("http")) return img;
    return `${BASE_URL}${img.startsWith("/") ? "" : "/"}${img}`;
}
// SSR `initialProducts` se seed hota hai; client-side fallback bhi hai.

const PLASTIC_CATEGORY_ID = 28;

function Slider({ initialProducts = [] }) {
    const seeded = Array.isArray(initialProducts) ? initialProducts : [];
    const [products, setProducts] = useState(seeded);
    const [isLoading, setIsLoading] = useState(seeded.length === 0);

    useEffect(() => {
        // The server already rendered a compact product seed; avoid downloading
        // the full upstream catalog again during hydration.
        if (seeded.length > 0) return;
        let cancelled = false;
        const fetchData = async () => {
            if (seeded.length === 0) setIsLoading(true);
            try {
                const response = await axios.public.get('search/product', {
                    params: { category_id: PLASTIC_CATEGORY_ID, sort_by: 1 },
                });
                const data = response?.data?.data;
                if (!cancelled && Array.isArray(data)) {
                    setProducts(data);
                }
            } catch (error) {
                console.log(error);
            } finally {
                if (!cancelled) setIsLoading(false);
            }
        };
        fetchData();
        return () => { cancelled = true; };
    }, []);

    if (isLoading) return <Loader />

    return (
        <>
            <Swiper
                breakpoints={{

                    320: {
                        slidesPerView: 2,
                    },
                    768: {
                        slidesPerView: 3,
                    },
                    1000: {
                        slidesPerView: 4,
                    },
                }}
                spaceBetween={30}
                navigation={{
                    nextEl: '.plastic-slider-next',
                    prevEl: '.plastic-slider-prev',
                }}
                pagination={{ clickable: true }}
                modules={[Pagination, Navigation]}
                className="plastic-containers-swiper mySwiper min-h-[280px] md:min-h-[500px] min-w-full pb-12"
            >
                {products.map((product) => (
                    <SwiperSlide key={product.id ?? product.slug}>
                        <div className="mobileVeiw group hover:border-2 hover:border-[#1E7773] bg-[#32303e] p-3 flex flex-col justify-center gap-3 items-center w-full md:w-[250px] lg:w-[350px] h-[200px] hover:h-[260px] md:h-[407px] hover:md:h-[450px] text-white rounded-xl"
                            style={{ transition: 'height 0.5s ease, opacity 0.5s ease 0.3s' }}>
                            {/* <div className="relative flex justify-center items-center w-[150px] h-[150px] md:w-[250px] md:h-[250px]">
                                <img
                                    className="absolute w-full block group-hover:hidden rounded-xl object-cover"
                                    src={`${Assets_Url}${product.product_image[0]?.image}`}
                                    alt={product.name}
                                    style={{ transition: 'opacity 0.5s ease 0.3s' }}
                                    loading='lazy'
                                />
                                <img
                                    className="absolute w-full hidden group-hover:block rounded-xl object-cover"
                                    src={`${Assets_Url}${product.product_image[1]?.image}`}  // Replace with hover image if available
                                    alt={product.name}
                                    style={{ transition: 'opacity 0.5s ease 0.3s' }}
                                    loading='lazy'
                                />
                            </div> */}
                            <div className='flex flex-col items-center justifycenter w-full h-full'>
                                <Link href={`/product/${product.slug}`} aria-label={product.name || "View product"}>
                                    <div className="relative p-5 flex justify-center items-center w-[150px] h-[150px] md:w-[250px] md:h-[250px]">
                                        <Image
                                            className=" w-full h-full block group-hover:hidden rounded-xl object-cover"
                                            src={getProductImage(product, 0)}
                                            alt=""
                                            style={{ transition: 'opacity 0.5s ease 0.3s' }}
                                            loading='lazy'
                                            width={500} height={500}
                                        />
                                        <Image
                                            className=" w-full h-full hidden group-hover:block rounded-xl object-cover"
                                            src={getProductImage(product, 1) || getProductImage(product, 0)}
                                            alt=""
                                            style={{ transition: 'opacity 0.5s ease 0.3s' }}
                                            loading='lazy'
                                            width={500} height={500}
                                        />
                                    </div>
                                </Link>
                            </div>
                            <h3 className="font-bold text-center text-sm md:text-lg ">{product.name}</h3>
                            <Link
                                href={`/product/${product.slug}`}
                                className="transform scale-0 flex justify-center opacity-0 group-hover:opacity-100 group-hover:scale-100 duration-500 bg-[#1E7773] p-3 w-4/5 rounded-xl md:my-4 text-xs md:text-xl"
                                style={{ transition: 'opacity 0.5s ease, transform 0.5s ease' }}
                            >
                                SHOP NOW
                            </Link>
                        </div>
                    </SwiperSlide>
                ))}
            </Swiper >

            {/* Unique selectors — avoids clash with Categories slider on the same page */}
            <div className="absolute z-10 top-[30rem] w-full left-0 hidden lg:block">
                <button
                    type="button"
                    aria-label="Previous plastic container products"
                    className="plastic-slider-prev swiper-button-prev px-4"
                    style={{
                        backgroundColor: '#1E7773',
                        color: '#FFFFFF',
                        borderRadius: '100%',
                        left: '25px',
                        width: '2.5rem',
                    }}
                />
                <button
                    type="button"
                    aria-label="Next plastic container products"
                    className="plastic-slider-next swiper-button-next px-4"
                    style={{
                        backgroundColor: '#1E7773',
                        color: '#FFFFFF',
                        borderRadius: '100%',
                        right: '25px',
                        width: '2.5rem',
                    }}
                />
            </div>

        </>
    )
}


