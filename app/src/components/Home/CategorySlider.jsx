"use client";
import React, { useEffect } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';

// Import Swiper styles
import 'swiper/css';
import 'swiper/css/pagination';
import 'swiper/css/navigation';

import '../Custom.css';

import { Pagination, Navigation } from 'swiper/modules';
import { Assets_Url, Image_Not_Found, Image_Url } from '../../const';
import AOS from "aos";
import 'aos/dist/aos.css';
import Link from 'next/link';
import SafeImage from '../SafeImage';

function CategorySlider({ products }) {
  

    useEffect(() => {
        AOS.init({ duration: 1000, delay: 0 });
    }, []);

    return (
        <>
            <Swiper
                breakpoints={{
                    320: {
                        slidesPerView: 2, // Show 2 slides on mobile
                    },
                    768: {
                        slidesPerView: 2, // Show 2 slides on tablet
                    },
                    1200: {
                        slidesPerView: 2, // Show 2 slides at 1200px width
                    },
                    1300: {
                        slidesPerView: 3, // Show 3 slides on larger screens
                    },
                }}
                spaceBetween={30}
                navigation={{
                    nextEl: '.category-slider-next',
                    prevEl: '.category-slider-prev',
                }}
                modules={[Pagination, Navigation]}
                className="mySwiper min-w-full min-h-[300px] md:min-h-[490px]"
            >
                {products.map((data, index) => (
                    <SwiperSlide key={index}>
                        <div className="mobileVeiw relative group hover:border-2 hover:border-[#1E7773] bg-[#32303e] p-3 md:pb-10 flex flex-col justifycenter items-center gap-3 w-full md:w-[250px] lg:w-[350px] h-[230px] hover:h-[270px] md:h-[407px] hover:md:h-[450px] text-white rounded-xl"
                            style={{ transition: 'height 0.5s ease, opacity 0.5s ease 0.3s' }}>

                            {/* Image and title container */}
                            <div className='flex flex-col items-center justifycenter w-full h-full'>
                                <Link href={data.is_customizeable ? `/customization/${data.slug}` : `/product/${data.slug}`}>
                                    <div className=" flex justify-center items-center w-[150px] h-[150px] md:w-[250px] md:h-[250px]">
                                        <SafeImage
                                            className="w-full h-full block group-hover:hidden rounded-xl object-cover"
                                            src={data.product_image[0]?.image ? `${Assets_Url}${data.product_image[0].image.startsWith("/") ? data.product_image[0].image : `/${data.product_image[0].image}`}` : Image_Not_Found}
                                            alt={data.name}
                                            style={{ transition: 'opacity 0.5s ease 0.3s' }}
                                            loading='lazy'
                                            width={500}
                                            height={500}
                                        />
                                        {data.product_image[1]?.image && (
                                            <SafeImage
                                                className="w-full h-full hidden group-hover:block rounded-xl object-cover"
                                                src={`${Assets_Url}${data.product_image[1].image.startsWith("/") ? data.product_image[1].image : `/${data.product_image[1].image}`}`}
                                                alt={data.name}
                                                style={{ transition: 'opacity 0.5s ease 0.3s' }}
                                                loading='lazy'
                                                width={500}
                                                height={500}
                                            />
                                        )}
                                    </div>
                                </Link>
                                <h3 className="font-bold w-full text-center text-sm md:text-xl mt-3">{data.name}</h3>
                            </div>


                            {/* Button with smooth scaling */}
                            <Link
                                href={data.is_customizeable ? `/customization/${data.slug}` : `/product/${data.slug}`}
                                className="absolute bottom-3 flex justify-center  transform scale-0 opacity-0 group-hover:opacity-100 group-hover:scale-100 duration-500 bg-[#1E7773] p-3 w-4/5 rounded-xl text-xs md:text-xl"
                                style={{ transition: 'opacity 0.5s ease, transform 0.5s ease' }}
                            >
                                <button>
                                    {"SHOP NOW"}
                                </button>
                            </Link>
                        </div>
                    </SwiperSlide>
                ))}
            </Swiper>

            {/* Custom navigation buttons */}
            <div className="absolute z-10 w-full hidden lg:block -mt-20">
                <button
                    type="button"
                    aria-label="Previous categories"
                    className="category-slider-prev swiper-button-prev px-4 "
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
                    aria-label="Next categories"
                    className="category-slider-next swiper-button-next px-4"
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
    );
}

export default CategorySlider;
