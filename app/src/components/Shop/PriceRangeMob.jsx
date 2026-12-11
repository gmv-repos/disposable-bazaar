"use client";
import React, { useEffect, useState } from 'react';
import './Shop.css';
import { FaCheck } from 'react-icons/fa';
import { CiSearch } from 'react-icons/ci';
import { RxCross2 } from 'react-icons/rx';
import axios from '../../Utils/axios';

const PriceRangeMob = ({ isFilter, setIsFilter, onFilter, isCategoryShown, initialCategories = [] }) => {
    const min = 0;
    const max = 100000;
    const [priceFrom, setPriceFrom] = useState(min);
    const [priceTo, setPriceTo] = useState(max);
    const [selected, setSelected] = useState(1);
    const [searchTerm, setSearchTerm] = useState('');
    const [category_Id, setCategory_Id] = useState();
    const [categories, setCategories] = useState(initialCategories);
    const [filteredCategories, setFilteredCategories] = useState(initialCategories);

    useEffect(() => {
        // Skip fetch if SSR categories already provided
        if (initialCategories.length > 0) return;
        const fetchData = async () => {
            try {
                const response = await axios.public.get('product/category');
                const categoryData = response.data.data;
                setCategories(categoryData);
                setFilteredCategories(categoryData);
            } catch (error) {
                console.log(error);
            }
        };
        fetchData();
    }, []);

    // Handle the min price change
    const handleMinChange = (e) => {
        const value = Math.min(Number(e.target.value), priceTo - 1); // Prevent overlap
        setPriceFrom(value);
        onFilter({ price_from: value, price_to: priceTo, selected, searchTerm, category_Id });
    };

    // Handle the max price change
    const handleMaxChange = (e) => {
        const value = Math.max(Number(e.target.value), priceFrom + 1); // Prevent overlap
        setPriceTo(value);
        onFilter({ price_from: priceFrom, price_to: value, selected, searchTerm, category_Id });
    };

    // Handle sorting checkbox change
    const handleChange = (value) => {
        setIsFilter(false)
        setSelected(value);
        onFilter({ price_from: priceFrom, price_to: priceTo, selected: value, searchTerm, category_Id });
    };

    const handleSearch = (e) => {
        const value = e.target.value;
        setSearchTerm(value);

        // Filter categories based on the search term
        const filtered = categories.filter((category) =>
            category.name.toLowerCase().includes(value.toLowerCase())
        );
        setFilteredCategories(filtered);
        onFilter({ price_from: priceFrom, price_to: priceTo, selected, searchTerm, category_Id });
    };

    const handleFilterCategory = (cate) => {
        setIsFilter(false)
        setCategory_Id(cate.id);
        onFilter({ price_from: priceFrom, price_to: priceTo, selected, searchTerm, category_Id: cate.id });
    };

    // // Handle the max price change
    // const handleMaxChange = (e) => {
    //     const value = Math.max(Number(e.target.value), minPrice + 1); // Prevent overlap
    //     setMaxPrice(value);
    // };

    // // Handle checkbox change
    // const handleChange = (value) => {
    //     setSelected(value);
    // };

    return (
        <div className={`fixed lg:hidden flex min-h-screen h-full top-0 z-50 flex flex-col gap-4 sm:w-80 w-full right-0  pt-4 pb-8 px-4 transition-transform duration-300 border-l-2 border-[#1E7773] bg-[#20202c]  bg-opacity-100 overflow-y-auto ${isFilter ? 'translate-x-0' : 'translate-x-full'}`}>
            <div className="py-4 w-full flex flex-col gap2 text-white rounded-lg">
                {/* preventDefault: Enter in the search box must not reload the page */}
                <form onSubmit={(e) => e.preventDefault()}>
                    <div>
                        <div className="flex justify-between items-center">
                            <h2 className='text-4xl'>Filter</h2>
                            <button onClick={() => setIsFilter(false)} type="button" aria-label="Close filters">
                                <RxCross2 className='text-4xl rounded-full p-2 bg-white text-[#1E7773]' />
                            </button>
                        </div>
                        <h3 className="text-xl font-bazaar text-[#9F9F9F] mt-4">Price</h3>

                        {/* Slider */}
                        <div className="flex justify-between py-3">
                            <h2>{min}</h2>
                            <h2>{max}</h2>
                        </div>

                        <div className="relative mb-3 h-6">
                            {/* Min price input */}
                            <input
                                type="range"
                                min={min}
                                max={max}
                                value={priceFrom}
                                onChange={handleMinChange}
                                aria-label="Minimum price"
                                className="absolute w-full h-6 appearance-none slider-thumb-custom min-thumb"
                                style={{ zIndex: priceFrom > priceTo ? 5 : 3 }}
                            />

                            {/* Max price input */}
                            <input
                                type="range"
                                min={min}
                                max={max}
                                value={priceTo}
                                onChange={handleMaxChange}
                                aria-label="Maximum price"
                                className="absolute w-full h-6 appearance-none slider-thumb-custom max-thumb"
                                style={{ zIndex: priceFrom < priceTo ? 5 : 3 }}
                            />

                            {/* Track */}
                            <div className="absolute top-0 h-1.5 w-full bg-gray-300 rounded"></div>

                            {/* Filled range between min and max */}
                            <div
                                className="absolute top-0 h-1.5 bg-[#1E7773] rounded"
                                style={{
                                    left: `${((priceFrom - min) / (max - min)) * 100}%`,
                                    right: `${100 - ((priceTo - min) / (max - min)) * 100}%`,
                                }}
                            ></div>
                        </div>

                        {/* Display the price values */}
                        <div className="flex items-center gap-2 justify-center">
                            <span>From</span>
                            <div className="p-2 bg-white text-[#1E7773] rounded-md">
                                Rs: {priceFrom}
                            </div>

                            <span>To</span>
                            <div className="p-2 bg-white text-[#1E7773] rounded-md">
                                Rs: {priceTo}
                            </div>
                        </div>
                    </div>

                    <hr className='my-2 border border-white' />

                    <div className="py-4">
                        <div className="flex flex-col gap-2">
                            <p className="text-xl font-bazaar text-[#9F9F9F] mt4">Sort By</p>

                            {/* A to Z Checkbox */}
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={selected === 1}
                                    onChange={() => handleChange(1)}
                                    className="hidden"
                                />
                                <span className={`custom-checkbox ${selected === 1 ? 'checked' : ''}`}>
                                    {selected === 1 && <span className="checkmark text-white"><FaCheck size={10} /></span>}
                                </span>
                                <span>A to Z</span>
                            </label>

                            {/* Z to A Checkbox */}
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={selected === 2}
                                    onChange={() => handleChange(2)}
                                    className="hidden"
                                />
                                <span className={`custom-checkbox ${selected === 2 ? 'checked' : ''}`}>
                                    {selected === 2 && <span className="checkmark text-white"><FaCheck size={10} /></span>}
                                </span>
                                <span>Z to A</span>
                            </label>
                        </div>
                    </div>

                    {isCategoryShown && (
                        <>
                            <hr className='my-2 border border-white' />

                            {/* Product Categories Section */}
                            <div className="py-4">
                                <h3 className="text-[#9F9F9F] text-xl font-bazaar mt-4">Product Categories</h3>
                                <div className="relative">
                                    <input
                                        type="text"
                                        value={searchTerm}
                                        onChange={handleSearch}
                                        className="w-full p-1.5 text-white rounded my-2"
                                        placeholder="Product name"
                                        aria-label="Search product categories"
                                    />
                                    <button type="button" aria-label="Search categories">
                                        <CiSearch className="absolute text-xl text-[#606060] top-4 right-2" />
                                    </button>
                                </div>
                                <div className="flex flex-col gap-1 py-3">
                                    {filteredCategories.length > 0 ? (
                                        filteredCategories.map((cate) => (
                                            <h2
                                                className="hover:text-gray-400 cursor-pointer border-b border-gray-500 py-1"
                                                onClick={() => handleFilterCategory(cate)}
                                                key={cate.id}
                                            >
                                                {cate.name}
                                            </h2>
                                        ))
                                    ) : (
                                        <h2>No result found</h2>
                                    )}
                                </div>
                            </div>
                        </>
                    )}
                </form>
            </div>
        </div>
    );
};

export default PriceRangeMob;
