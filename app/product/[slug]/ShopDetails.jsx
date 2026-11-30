"use client";
import React, { useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import axios from '../../src/Utils/axios';
import Image from 'next/image';
import Link from 'next/link';
import { Assets_Url, Image_Url } from '../../src/const';
import { FaAngleDown, FaCircle, FaWhatsapp } from 'react-icons/fa';
import RcmdProduct from '../../src/components/Shop/RcmdProduct';
import Review from '../../src/components/Reviews/Review';
import { Loader } from '../../src/components/Loader';
import { useWishlist } from '../../src/Context/WishlistContext';
import { useCart } from '../../src/Context/CartContext';
import { useUser } from '../../src/Context/UserContext';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import DecodeTextEditor from '../../src/components/DecodeTextEditor';
import CartModal from '../../src/components/cart/CartModal';
import { FiX } from 'react-icons/fi';

/** CMS `product/s/details` expects slug with trailing slash. */
function productSlugForApi(raw) {
    if (raw == null || raw === '') return '';
    let s = String(raw).trim();
    try {
        s = decodeURIComponent(s);
    } catch {
        /* ignore */
    }
    s = s.replace(/^\/+|\/+$/g, '');
    if (!s) return '';
    return `${s}/`;
}

// ─── ShopDetails Client Component ────────────────────────────────────────────
// Accepts optional `initialData` from SSR page.jsx.
// When initialData is provided, skips the client-side fetch entirely.
// ─────────────────────────────────────────────────────────────────────────────

function ShopDetails({ initialData = null, initialReviews = null }) {
    const router = useRouter();

    const [productDetail, setProductDetail] = useState(initialData ?? null);
    const [productVariants, setProductVariants] = useState([]);
    const [selectedProductVariants, setSelectedProductVariants] = useState([]);
    const [productLids, setProductLids] = useState([]);
    const [recomendedProducts, setRecomendedProducts] = useState([]);
    const [brands, setBrands] = useState([]);
    const [selectedBrands, setSelectedBrands] = useState();
    const [selectedBrandId, setSelectedBrandId] = useState();
    const [productReview, setProductReview] = useState(initialReviews);
    const [productImages, setProductImages] = useState([]);
    const [productId, setProductId] = useState(0);
    const [selectedImage, setSelectedImage] = useState('');
    const [quantity, setQuantity] = useState(null);
    const [selectedVariantId, setSelectedVariantId] = useState(null);
    const [selectedVariantPrice, setSelectedVariantPrice] = useState(0);
    const [selectedVariant, setSelectedVariant] = useState(0);
    const [selectedLidId, setSelectedLidId] = useState(null);
    const [selectedLidPrice, setSelectedLidPrice] = useState(0);
    const [selectedLid, setSelectedLid] = useState(0);
    const [subQuantity, setSubQuantity] = useState(1);
    const [productTextDetail, setProductTextDetail] = useState('Description');
    // If initialData is provided from SSR, start with isLoading = false
    const [isLoading, setIsLoading] = useState(initialData ? false : true);
    const [brandsOpen, setBrandsOpen] = useState(false);

    const { addToCart } = useCart();
    const [isCartModalOpen, setIsCartModalOpen] = useState(false);
    const [showQtyModal, setShowQtyModal] = useState(false);
    const [isWishlisted, setIsWishlisted] = useState(false);
    const [wishlistId, setWishlistId] = useState(null);
    const [selectedSize, setSelectedSize] = useState(null);
    const { user } = useUser();
    const { addToWishlist, removeFromWishlist } = useWishlist();
    const [IsCustomizeable, setIsCustomizeable] = useState([]);
    const navigate = useRouter();
    const dropdownRef = useRef(null);
    const [productUrl, setProductUrl] = useState('');

    // Close dropdown if clicked outside
    useEffect(() => {
        function handleClickOutside(event) {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setBrandsOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    // ─── Hydrate state from initialData (SSR) ────────────────────────────────
    // When SSR data is passed in, populate all state from it immediately
    // so no client-side fetch is needed.
    useEffect(() => {
        if (initialData) {
            applyProductData(initialData);
        }
    }, [initialData]);

    const applyProductData = (resData) => {
        setProductDetail(resData);
        setSelectedImage(resData?.product?.product_image?.[0]?.image || '');
        setProductImages(resData?.product?.product_image || []);
        setRecomendedProducts(resData?.recommended_products || []);

        const productBrands = resData?.product?.product_brands || [];
        setBrands(productBrands.filter(i => i.status === 1));
        const selectedBrand = productBrands.find(i => i.status === 1);
        setSelectedBrands(selectedBrand?.name);
        setSelectedBrandId(selectedBrand?.id);

        setProductVariants(resData?.product?.product_variants || []);
        setProductLids(resData?.product?.product_lid_options || []);
        setProductId(resData?.product?.id);

        const seletedBrandId = selectedBrand?.id;
        if (seletedBrandId) {
            setSelectedProductVariants(
                resData.product.product_variants.filter(i => i.brand_id === seletedBrandId)
            );
        }

        const firstVariant = resData?.product?.product_variants?.find(i => i.brand_id === seletedBrandId)
            ?? resData?.product?.product_variants?.[0];
        if (firstVariant) {
            setQuantity(firstVariant.pack_size);
            setSelectedVariantId(firstVariant.id);
            setSelectedVariant(firstVariant.pack_size);
            setSelectedVariantPrice(Number(firstVariant.price_per_piece ?? firstVariant.price ?? 0));
        }

        // If no brand, still populate selectedProductVariants with all variants
        if (!seletedBrandId) {
            setSelectedProductVariants(resData?.product?.product_variants || []);
        }
    };

    const params = useParams();
    const slugSegment = params?.slug;
    const id = productSlugForApi(
        Array.isArray(slugSegment) ? slugSegment[0] : slugSegment ?? ''
    );

    const fetchDataById = async (id) => {
        setIsLoading(true);
        try {
            const response = await axios.public.post(`product/s/details`, {
                slug: id,
            });
            const resData = response.data?.data;
            if (resData) {
                applyProductData(resData);
                setIsCustomizeable((resData.product?.childProducts?.length || 0) > 0);
            }
        } catch (error) {
            console.log('Error fetching product details:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const fetchReviewsByProductId = async (pid) => {
        if (!pid) return;
        try {
            const res = await fetch(
                `/api/product-reviews/${pid}/`,
                { credentials: 'same-origin', headers: { Accept: 'application/json' } }
            );
            if (!res.ok) return;
            const json = await res.json();
            if (json?.status === 'success') {
                setProductReview(json);
            }
        } catch (error) {
            console.log('Error fetching product review:', error);
        }
    };

    useEffect(() => {
        if (!initialData && id) {
            fetchDataById(id);
        }
    }, [id, initialData]);

    useEffect(() => {
        if (productId) {
            fetchReviewsByProductId(productId);
        }
    }, [productId]);

    // Check if current variant is in wishlist
    useEffect(() => {
        const checkWishlistStatus = async () => {
            if (!user) return;
            try {
                const response = await axios.protected.get('user/wishlist/get');
                const wishlistItems = response.data?.data || [];
                const currentVariantId = selectedVariantId || (selectedProductVariants[0]?.id || productVariants[0]?.id);
                const foundItem = wishlistItems.find(item =>
                    item.product_variant_id === currentVariantId || item.product_variant?.id === currentVariantId
                );
                if (foundItem) {
                    setIsWishlisted(true);
                    setWishlistId(foundItem.id);
                } else {
                    setIsWishlisted(false);
                    setWishlistId(null);
                }
            } catch (error) {
                console.log("Error checking wishlist:", error);
            }
        };

        if (user && (selectedVariantId || selectedProductVariants.length > 0 || productVariants.length > 0)) {
            checkWishlistStatus();
        } else if (!user) {
            setIsWishlisted(false);
            setWishlistId(null);
        }
    }, [user, selectedVariantId, selectedProductVariants, productVariants]);



    const handleWishlist = async () => {
        if (!user) {
            router.push("/login");
            return;
        }

        const variantId = productDetail?.product?.id;
        if (!variantId) {
            toast.error("No product variant available");
            return;
        }
        try {
            if (isWishlisted && wishlistId) {
                await axios.protected.post(`user/wishlist/delete/${wishlistId}`);
                removeFromWishlist();
                setIsWishlisted(false);
                setWishlistId(null);
                toast.success('Product removed from wishlist');
            } else {
                const response = await axios.protected.post(`/user/wishlist/${variantId}/add`);
                if (response.status === 200) {
                    addToWishlist();
                    toast.success('Product added to wishlist');
                    const listRes = await axios.protected.get('user/wishlist/get');
                    const found = listRes.data?.data?.find(item => item.product_variant_id === variantId || item.product_variant?.id === variantId);
                    if (found) {
                        setWishlistId(found.id);
                        setIsWishlisted(true);
                    }
                }
            }
        } catch (error) {
            console.log(error);
            toast.error('An error occurred while updating wishlist');
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
    };

    const handleSelectedBrand = (data) => {
        setSelectedBrands(data.name);
        setSelectedBrandId(data.id);
        setSelectedProductVariants(productVariants.filter(i => i.brand_id === data.id));
        const firstVariant = productVariants.filter(i => i.brand_id === data.id)[0];
        if (firstVariant) {
            setQuantity(firstVariant.pack_size);
            setSelectedVariantId(firstVariant.id);
            setSelectedVariant(firstVariant.pack_size);
            setSelectedVariantPrice(Number(firstVariant.price_per_piece ?? firstVariant.price ?? 0));
        }
    };

    const handleImageClick = (image) => {
        setSelectedImage(image);
    };

    const handleCategoryLink = (item, parentSlug = null) => {
        if (parentSlug) {
            navigate(`/product-category/${parentSlug}/${item.slug}/`);
        } else {
            navigate(`/product-category/${item.slug}/`);
        }
    };

    const handleAddCart = (product) => {
        if (!selectedVariantId) {
            toast.warning("Please select pieces before adding to cart!");
            return;
        }
        const payload = {
            product_id: product?.id,
            product_name: product?.name,
            variant_id: selectedVariantId,
            variant_name: selectedVariant,
            quantity: quantity,
            variant_price: selectedVariantPrice,
            lid_id: selectedLidId,
            lid_name: selectedLid,
            lid_price: selectedLidPrice,
            total_price:
                (selectedVariantPrice * quantity) +
                (selectedLidPrice ? selectedLidPrice * quantity : 0),
        };
        setShowQtyModal(true);
    };

    const confirmAddToCart = () => {
        const product = productDetail.product;
        if (!product) return;

        const product_id = product.id;
        const product_name = product.name;
        const selectedVar = productVariants.find(v => v.id === selectedVariantId);
        const variantPrice = selectedVar ? Number(selectedVar.price_per_piece ?? selectedVar.price ?? 0) : 0;
        const pack_size = Number(selectedVariant);
        const product_quantity = Number(subQuantity);
        const total_pieces = pack_size * product_quantity;
        const baseTotal = (pack_size * subQuantity * variantPrice) + (pack_size * subQuantity * Number(selectedLidPrice || 0));
        let finalTotal = baseTotal;
        const discountPercentage = parseFloat(product?.activeDiscount?.discount_percentage);
        if (!isNaN(discountPercentage) && discountPercentage > 0) {
            finalTotal -= baseTotal * (discountPercentage / 100);
        }
        const product_total = finalTotal.toFixed(2);
        const product_img = selectedImage ? selectedImage : product.product_image?.[0]?.image;
        const lid = selectedLidId || null;
        const lid_Price = selectedLidPrice ? Number(selectedLidPrice) : 0;

        addToCart(
            product_id, product_name, product_quantity, pack_size, total_pieces,
            variantPrice, product_img, product_total, selectedProductVariants,
            null, null, selectedSize, null, null, productLids,
            lid, lid_Price, null, 0, false, product?.order_limit ?? 1000
        );

        setShowQtyModal(false);
        setIsCartModalOpen(true);
        toast.success(`${product.name} added to cart`);
    };

    useEffect(() => {
        setProductUrl(window.location.href);
    }, []);

    const whatsappNumber = "+923213850002";
    const inquiryMessage = encodeURIComponent(
        `Hello! I am interested in the following product:\n\n${productDetail?.product?.name}\n\n${productUrl}`
    );

    if (isLoading) return <Loader />;
    if (!productDetail?.product) {
        return (
            <div className="relative py-32 px-10 text-white">
                <p>Product not found.</p>
                <p className="mt-4">
                    <Link href="/shop/" className="text-[#1E7773] underline">Back to shop</Link>
                </p>
            </div>
        );
    }

    return (
        <div className="relative py-32 px-10 text-white overflow-hidden">
            <ToastContainer autoClose={500} />
            {/* Breadcrumb and Title */}
            <div className="flex flex-col py-5">
                <p>
                    <Link href="/">Home</Link> /{" "}
                    <Link href="/shop/">Shop</Link> /{" "}
                    <span
                        onClick={() => router.push(`/product-category/${productDetail?.product?.category?.slug}/`)}
                        className="inline cursor-pointer hover:text-[#1E7773]"
                    >
                        {productDetail?.product?.category?.name || ""}
                    </span>
                    {productDetail?.product?.subCategory?.name && (
                        <> / <span
                            onClick={() => handleCategoryLink(productDetail?.product?.subCategory, productDetail?.product?.category?.slug)}
                            className="inline cursor-pointer hover:text-[#1E7773]"
                        >
                            {productDetail.product?.subCategory.name || ''}
                        </span></>
                    )}{" "}
                    / {productDetail?.product?.name || "Product Name"}
                </p>
            </div>
            <div className=''>
                <section className='flex lg:flex-row flex-col gap-8'>
                    <div className="lg:w-3/5 md:h-[34rem] h-[20rem] flex flex-row md:gap-5 gap-2">
                        {/* Thumbnails */}
                        <div className="w-1/5 flex flex-col gap-1">
                            {!Array.isArray(productImages) ? (
                                <p>No images found</p>
                            ) : productImages.length === 0 ? (
                                <div className="w-full h-1/4 py-1">
                                    <Image
                                        src={productDetail?.product?.image_path
                                            ? `${Assets_Url.replace(/\/$/, "")}/${productDetail.product.image_path.replace(/^\/+/, "")}`
                                            : `${Image_Url}defaultImage.svg`}
                                        alt="Default Product Image"
                                        width={500}
                                        height={500}
                                        className="w-full h-full bg-[#32303e] rounded-xl border-2 border-[#1E7773] object-cover cursor-pointer"
                                    />
                                </div>
                            ) : (
                                productImages.slice(0, 4).map((prod, index) => (
                                    <div key={index} className="w-full h-1/4 py-1">
                                        <Image
                                            src={
                                                prod?.image
                                                    ? `${Assets_Url.replace(/\/$/, "")}/${prod.image.replace(/^\/+/, "")}`
                                                    : `${Image_Url}defaultImage.svg`
                                            }
                                            alt={prod?.image_alt || "Product Image"}
                                            width={500}
                                            height={500}
                                            className="w-full h-full bg-[#32303e] rounded-xl border-2 border-[#1E7773] object-cover cursor-pointer"
                                            onClick={() => handleImageClick(prod?.image)}
                                        />
                                    </div>
                                ))
                            )}
                        </div>
                        {/* Large Image Display */}
                        <div className="w-4/5 rounded-lg bg-[#32303e] relative min-h-[300px]">
                            {selectedImage ? (
                                <Image
                                    src={`${Assets_Url.replace(/\/$/, "")}/${selectedImage.replace(/^\/+/, "")}`}
                                    alt={productImages?.[0]?.image_alt || "Product Image"}
                                    className="w-full h-full object-cover rounded-lg absolute inset-0"
                                    width={500}
                                    height={500}
                                    priority
                                />
                            ) : (
                                <Image
                                    src={productDetail?.product?.image_path
                                        ? `${Assets_Url.replace(/\/$/, "")}/${productDetail.product.image_path.replace(/^\/+/, "")}`
                                        : `${Image_Url}defaultImage.svg`}
                                    alt={productImages?.[0]?.image_alt || "Product Image"}
                                    className="w-full h-full object-cover rounded-lg absolute inset-0"
                                    width={500}
                                    height={500}
                                    priority
                                />
                            )}
                        </div>
                    </div>

                    <div className="lg:w-2/5 flex flex-col gap-5 text-white h[300px]">
                        <div>
                            <p className='text-sm text-gray-300'>
                                {productDetail?.product?.stock_status === 1 ? "In Stock" : "Out Of Stock"}
                            </p>
                            <h1 className='md:text-5xl text-3xl font-semibold'>
                                {productDetail?.product?.name || 'Product Name'}
                            </h1>
                        </div>
                        <div className="relative w-fit" ref={dropdownRef}>
                            <button
                                type="button"
                                aria-expanded={brandsOpen}
                                onClick={() => setBrandsOpen(!brandsOpen)}
                                className="md:text-xl flex flex-row gap-4 cursor-pointer items-center text-md font-semibold border p-2 rounded-lg px-4"
                            >
                                Brand: {selectedBrands || "Brand Name"}
                                <FaAngleDown className={`${brandsOpen ? "rotate-180" : ""} duration-300`} />
                            </button>
                            {brandsOpen && (
                                <div className="absolute top-14 left-0 py-2 overflow-auto rounded-lg z-10 w-75 h-32 bg-white shadow-md border">
                                    {brands.map((data) => (
                                        <div
                                            key={data.id}
                                            onClick={() => handleSelectedBrand(data)}
                                            className="text-black px-4 py-2 text-md hover:bg-gray-200 cursor-pointer duration-100"
                                        >
                                            {data.name}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <p className='text-xl font-semibold'>
                            Rs {selectedVariantPrice > 0 ? selectedVariantPrice : (selectedProductVariants[0]?.price_per_piece ?? selectedProductVariants[0]?.price ?? 0)}
                        </p>

                        <form onSubmit={handleSubmit} className='max-w-130 w-full flex flex-col gap-5'>
                            {/* Quantity Selection */}
                            <div className="my-form border w-full border-[#1E7773] rounded-full flex items-stretch">
                                <p className="my-form-heading bg-[#1E7773] rounded-l-full h-full p-1 px-5 flex items-center">{productDetail.product.unit_type}</p>
                                <div className="flex flex-wrap gap-4 justify-start p-1 px-2 items-center">
                                    {selectedProductVariants && selectedProductVariants.length > 0 ? (
                                        selectedProductVariants.map((variant, index) => (
                                            <div key={variant.id} className="flex flex-row items-center gap-2">
                                                <input
                                                    id={`variant-${variant.id}`}
                                                    type="radio"
                                                    name="variant"
                                                    value={variant.id}
                                                    checked={selectedVariantId === variant.id}
                                                    onChange={() => {
                                                        setQuantity(variant.pack_size);
                                                        setSelectedVariantId(variant.id);
                                                        setSelectedVariantPrice(Number(variant.price_per_piece ?? variant.price ?? 0));
                                                        setSelectedVariant(variant.pack_size);
                                                        setSelectedSize(null);
                                                        if (variant.variantSizes && variant.variantSizes.length > 0) {
                                                            setSelectedSize(variant.variantSizes[0].size.size);
                                                        }
                                                    }}
                                                />
                                                <label htmlFor={`variant-${variant.id}`}>{variant.pack_size}  {variant.name}</label>
                                            </div>
                                        ))
                                    ) : (
                                        <p>No variants available.</p>
                                    )}
                                </div>
                            </div>

                            {/* Variant Size Selection */}
                            {selectedVariantId && (
                                <>
                                    {selectedProductVariants?.find(v => v.id === selectedVariantId)?.variantSizes?.length > 0 ? (
                                        <div className="my-form border w-full border-[#1E7773] rounded-full flex items-stretch">
                                            <p className="my-form-heading bg-[#1E7773] rounded-l-full h-full p-1 px-5 flex items-center whitespace-nowrap">
                                                Select Size
                                            </p>
                                            <div className="flex-1 p-1 px-2">
                                                <select
                                                    className="w-full h-full py-1.5 px-2 bg-transparent outline-none cursor-pointer"
                                                    value={selectedSize || ''}
                                                    onChange={(e) => setSelectedSize(e.target.value)}
                                                >
                                                    <option value="" disabled className="text-gray-400">Choose size</option>
                                                    {selectedProductVariants
                                                        .find(v => v.id === selectedVariantId)
                                                        ?.variantSizes?.map((sizeOption) => (
                                                            <option
                                                                key={sizeOption.id}
                                                                value={sizeOption.size.size}
                                                                className="text-black bg-white"
                                                            >
                                                                {sizeOption.size.size}
                                                            </option>
                                                        ))
                                                    }
                                                </select>
                                            </div>
                                        </div>
                                    ) : null}
                                    {selectedSize && selectedProductVariants
                                        ?.find(v => v.id === selectedVariantId)
                                        ?.variantSizes
                                        ?.filter(sizeOption => sizeOption.size.size === selectedSize)
                                        .map((sizeOption) => (
                                            <div key={sizeOption.id} className="text-sm text-white mt-1">
                                                {sizeOption.description}
                                            </div>
                                        ))
                                    }
                                </>
                            )}

                            {/* Product Lids Selection */}
                            {productLids && productLids.length > 0 && (
                                <>
                                    <div className="my-form border rounded-lg h32 w-2/7 md:w-[100%] border-[#1E7773]">
                                        <p className="bg-[#1E7773] rounded-t-lg py-0.5 px-5">Lids</p>
                                        <div className="flex flex-wrap gap-4 justify-start p-3 items-center">
                                            <input
                                                id="no-lids-option"
                                                type="radio"
                                                name="lid"
                                                checked={selectedLidId === null}
                                                onChange={() => {
                                                    setSelectedLidId(null);
                                                    setSelectedLidPrice(null);
                                                    setSelectedLid(null);
                                                    setSelectedImage(productDetail?.product?.product_image[0]?.image);
                                                }}
                                            />
                                            <label htmlFor="no-lids-option">No Lids</label>
                                            {productLids.map((lid) => (
                                                <div key={lid.id} className="flex flex-row items-center justify-center pr-3 gap-2">
                                                    <input
                                                        id={`lid-${lid.id}`}
                                                        type="radio"
                                                        name="lid"
                                                        checked={selectedLidId === lid.id}
                                                        onChange={() => {
                                                            setSelectedLidId(lid.id);
                                                            setSelectedLidPrice(lid.price);
                                                            setSelectedLid(lid.name);
                                                            setSelectedImage(lid.image);
                                                        }}
                                                    />
                                                    <label>{lid.name}</label>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                    {(selectedLidId && selectedVariant > 0) && (
                                        <p className='text-sm'>Lids Pieces {selectedVariant}</p>
                                    )}
                                </>
                            )}

                            <div className='flex flex-row gap-3'>
                                <div className="border border-[#1E7773] rounded-md flex flex-row justify-between items-center px-2 w-24 h-10">
                                    <button disabled={subQuantity === 1} onClick={() => setSubQuantity(subQuantity - 1)}>-</button>
                                    <p>{subQuantity}</p>
                                    <button
                                        onClick={() => {
                                            const limit = productDetail.product?.order_limit !== null ? productDetail.product?.order_limit : 1000;
                                            if (subQuantity < limit) {
                                                setSubQuantity(subQuantity + 1);
                                            } else {
                                                toast.warning(`Maximum order limit (${limit}) reached!`);
                                            }
                                        }}
                                    >+</button>
                                </div>
                                <button
                                    className='p-2 pt-3 px-20 bg-[#1E7773] cursor-pointer w-full lg:text-[15px] font-bazaar text-xs rounded-md'
                                    onClick={() => handleAddCart(productDetail.product)}
                                >
                                    ADD TO CART
                                </button>
                            </div>
                        </form>

                        <div>
                            <p className='text-sm'>
                                <span className='text-lg text-bolder'>
                                    ₨ {selectedLid
                                        ? quantity && selectedVariantPrice && selectedLidPrice && ((quantity * subQuantity * selectedVariantPrice) + (quantity * subQuantity * selectedLidPrice))
                                        : quantity && selectedVariantPrice && (quantity * subQuantity * selectedVariantPrice)}
                                    /
                                </span>
                                Per Piece: ₨ {Number(selectedVariantPrice) + Number(selectedLidPrice)}
                            </p>
                            {productDetail?.product?.activeDiscount && (
                                <p className='text-sm'>
                                    {Number(productDetail?.product?.activeDiscount?.discount_percentage)}% OFF (
                                    {productDetail?.product?.activeDiscount?.name})
                                </p>
                            )}
                        </div>

                        <div className="flex flex-row md:gap-5 gap-2 cursor-pointe">
                            <button
                                onClick={handleWishlist}
                                className={`p-2 pt-3 border-b-4 ${isWishlisted ? 'border-red-500 text-red-500' : 'border-[#1E7773]'} lg:text-[15px] font-bazaar cursor-pointer text-xs`}
                            >
                                {isWishlisted ? 'REMOVE FROM WISHLIST' : 'ADD TO WISHLIST'}
                            </button>
                            <button
                                className='p-3 border flex flex-row justify-between items-center gap-2 border-[#1E7773] w32 lg:text-[15px] font-bazaar text-xs rounded-md'
                                onClick={() => window.open(`https://wa.me/${whatsappNumber}?text=${inquiryMessage}`, '_blank')}
                            >
                                <FaWhatsapp size={25} className="text-[#1E7773]" />
                                <p className="pt-2 text-[12px] cursor-pointer">ORDER ON WHATSAPP</p>
                            </button>
                        </div>

                        {productDetail?.product?.childProducts?.length > 0 ? (
                            <Link href={`/customization/${productDetail?.product?.childProducts[0]?.slug}`}>
                            </Link>
                        ) : null}
                    </div>
                </section>

                {/* Product Description and Additional Information */}
                <section className='flex flex-col gap-8 md:py-20 py-5'>
                    <div className="flex flexrow w-full border-b border-[#1E7773] justify-center items-center">
                        <div className="flex flex-row justify-center md:gap-5 gap-2 items-center" role="tablist" aria-label="Product information">
                            <button type="button" role="tab" aria-selected={productTextDetail === 'Description'} onClick={() => setProductTextDetail('Description')} className={`font-bazaar cursor-pointer py-2 ${productTextDetail === 'Description' ? ' border-b-2 border-[#1E7773]' : 'text-gray-400'} md:text-xl text-xs`}>Product Description</button>
                            <button type="button" role="tab" aria-selected={productTextDetail === 'Additional information'} onClick={() => setProductTextDetail('Additional information')} className={`font-bazaar cursor-pointer py-2 ${productTextDetail === 'Additional information' ? ' border-b-2 border-[#1E7773]' : 'text-gray-400'} md:text-xl text-xs`}>Additional information</button>
                            <button type="button" role="tab" aria-selected={productTextDetail === 'Watch Product Video'} onClick={() => setProductTextDetail('Watch Product Video')} className={`font-bazaar cursor-pointer py-2 ${productTextDetail === 'Watch Product Video' ? ' border-b-2 border-[#1E7773]' : 'text-gray-400'} md:text-xl text-xs`}>Watch Product Video</button>
                        </div>
                    </div>
                    <div className="text-white">
                        {productTextDetail === 'Description' && (
                            <div className="flex flex-col gap-2">
                                {productDetail?.product?.description ? (
                                    <DecodeTextEditor body={productDetail.product.description} />
                                ) : (
                                    <p className="text-md">No Description Found</p>
                                )}
                            </div>
                        )}
                        {productTextDetail === 'Additional information' && (
                            <div className="flex flex-col gap-2">
                                {productDetail?.product?.additional_information ? (
                                    <DecodeTextEditor body={productDetail.product.additional_information} />
                                ) : (
                                    <p className="text-md">No Additional Information Found</p>
                                )}
                            </div>
                        )}
                        {productTextDetail === 'Watch Product Video' && (
                            <div className="flex flex-col gap-2">
                                {productDetail?.product?.product_video_url ? (
                                    <iframe
                                        className="w-full h-96"
                                        src={`https://www.youtube.com/embed/${productDetail.product.product_video_url.split('v=')[1]}`}
                                        title="Product Video"
                                        frameBorder="0"
                                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                        allowFullScreen
                                    />
                                ) : (
                                    <p>No Video Found</p>
                                )}
                            </div>
                        )}
                    </div>
                </section>

                {recomendedProducts.length === 0 ? (
                    <h2 className='text-center text-4xl py-10 font-bazaar'>No Related Product Found</h2>
                ) : (
                    <RcmdProduct products={recomendedProducts} setIsCartModalOpen={setIsCartModalOpen} />
                )}

                <div className="relative z-10"></div>
                <Review productId={productId} setProductReview={setProductReview} productReview={productReview} />
            </div>

            {/* Background decorations */}
            <div className="absolute top-[44rem] right-0 md:w-28 w-16 h-16 md:h-28 relative">
                <Image data-aos="fade-left" src={`${Image_Url}plateRight.svg`} alt="Plate" fill className="object-contain" />
            </div>
            <div className="absolute top-[100rem] left-0 lg:w-16 w-8 lg:h-16 h-8 relative">
                <Image data-aos="fade-right" src={`${Image_Url}leftCup.svg`} alt="Plate" fill className="object-contain" />
            </div>

            {/* Qty Modal */}
            {showQtyModal && (
                <div className="fixed inset-0 flex items-center justify-center bg-black/60 z-50">
                    <div className="bg-white p-6 rounded-xl shadow-lg w-[350px] text-center">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-lg font-bold text-gray-800">Add to Cart</h3>
                            <FiX className="cursor-pointer text-gray-500" onClick={() => setShowQtyModal(false)} />
                        </div>
                        <div className="mb-4">
                            <p className="text-gray-600 font-medium">{productDetail?.product?.name}</p>
                        </div>
                        <div className="flex items-center justify-center space-x-6 mb-6">
                            <button
                                onClick={() => setSubQuantity((prev) => Math.max(1, prev - 1))}
                                className="w-10 h-10 rounded-full bg-gray-200 cursor-pointer text-gray-800 text-2xl font-bold flex items-center justify-center hover:bg-gray-300 transition"
                            >-</button>
                            <span className="text-xl text-gray-900 font-semibold">{subQuantity}</span>
                            <button
                                onClick={() => {
                                    const limit = productDetail.product?.order_limit !== null ? productDetail.product?.order_limit : 1000;
                                    if (subQuantity < limit) {
                                        setSubQuantity(subQuantity + 1);
                                    } else {
                                        toast.warning(`Maximum order limit (${limit}) reached!`);
                                    }
                                }}
                                className="w-10 h-10 rounded-full bg-gray-200 cursor-pointer text-gray-800 text-2xl font-bold flex items-center justify-center hover:bg-gray-300 transition"
                            >+</button>
                        </div>
                        <div className="flex gap-4 mt-6">
                            <button
                                onClick={() => setShowQtyModal(false)}
                                className="flex-1 bg-gray-300 cursor-pointer hover:bg-gray-400 text-gray-800 font-semibold py-2 rounded-lg transition"
                            >Cancel</button>
                            <button
                                onClick={confirmAddToCart}
                                className="flex-1 bg-[#1E7773] cursor-pointer hover:bg-[#155e5b] text-white font-semibold py-2 rounded-lg transition"
                            >Add to Cart</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Cart Modal */}
            {isCartModalOpen && (
                <div className="fixed inset-0 flex items-center justify-center z-50" onClick={() => setIsCartModalOpen(false)}>
                    <div className="fixed md:top-32 md:right-4 bg-white shadow-lg p-4 rounded-lg z-50 w-[300px] transition-transform duration-500">
                        <div className='flex justify-between text-black'>
                            <h4 className="text-md font-bold">Added to Cart</h4>
                            <FiX size={24} onClick={() => setIsCartModalOpen(false)} />
                        </div>
                        <CartModal />
                        <div className="flex flex-row gap-2 mt-2">
                            <Link href='/shop/' className='p-1 flex justify-center items-center pt-2 border text-[#1E7773] border-[#1E7773] w-full lg:text-[15px] font-bazaar text-xs rounded-md'>
                                CONTINUE
                            </Link>
                            <Link href='/cart/' className='p-1 flex justify-center items-center pt-2 bg-[#1E7773] w-full lg:text-[15px] font-bazaar text-xs rounded-md'>
                                CART
                            </Link>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default ShopDetails;
