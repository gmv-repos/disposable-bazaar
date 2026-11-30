"use client";
import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { PiStarFill, PiStarThin } from 'react-icons/pi';
import { TbCameraPlus } from 'react-icons/tb';
import axios from '../../Utils/axios';
import { Rating } from './Rating';
import { Image_Url } from '../../const';
import { VscShare } from 'react-icons/vsc';
import { AiFillDislike, AiFillLike } from 'react-icons/ai';
import { useUser } from '../../Context/UserContext';
import { useRouter } from 'next/navigation';

function Review({ productId, setProductReview: setProductReviewProp, productReview: productReviewProp }) {
  const { user } = useUser();
  const [user_type] = useState(2);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [title, setTitle] = useState('');
  const [experience, setExperience] = useState('');
  const [ratingStars, setRatingStars] = useState(1);
  const [recommendation, setRecommendation] = useState(1);
  const [file, setFile] = useState(null);
  const [isReview, setIsReview] = useState([]);
  const [review, setReview] = useState(1);
  const [loading, setLoading] = useState(false);
  const [localProductReview, setLocalProductReview] = useState(null);
  const router = useRouter();

  const productReview = localProductReview ?? productReviewProp;

  const syncProductReview = (updater) => {
    setLocalProductReview((prev) => {
      const base = prev ?? productReviewProp;
      const next = typeof updater === 'function' ? updater(base) : updater;
      if (next?.data) setIsReview(next.data);
      return next;
    });
    if (typeof setProductReviewProp === 'function') {
      setProductReviewProp(updater);
    }
  };

  const refreshReviews = async (pid) => {
    if (!pid) return;
    const response = await fetch(`/api/product-reviews/${pid}/`, {
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return;
    const data = await response.json();
    if (data?.status === 'success') {
      syncProductReview(data);
    }
  };

  useEffect(() => {
    if (productReviewProp?.data) setIsReview(productReviewProp.data);
  }, [productReviewProp]);

  useEffect(() => {
    if (!productId) return;
    if (productReviewProp?.data?.length) return;
    if (localProductReview?.data?.length) return;
    refreshReviews(productId).catch((err) => console.warn('Failed to load reviews:', err));
  }, [productId]);

  const handleFileChange = (e) => {
    setFile(e.target.files?.[0] || null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!user) {
      router.push('/login');
      return;
    }

    const userId = user.id ?? user.user_id;
    if (!userId) {
      alert('Session expired. Please log in again.');
      router.push('/login');
      return;
    }

    if (!title.trim() || !experience.trim()) {
      alert('Please enter review title and review text.');
      return;
    }

    if (!productId) {
      alert('Product is still loading. Please wait and try again.');
      return;
    }

    const formData = new FormData();
    formData.append('user_type', user_type);
    formData.append('user_id', String(userId));
    formData.append('name', name);
    formData.append('email', email);
    formData.append('rating', ratingStars);
    formData.append('title_of_review', title);
    formData.append('description', experience);
    formData.append('do_your_recomended_this_product', recommendation);
    formData.append('product_id', String(productId));

    if (file) formData.append('image', file);

    try {
      setLoading(true);
      const response = await axios.public.post('review_add', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const body = response?.data;
      const newReview = body?.data && typeof body.data === 'object' && body.data.id ? body.data : null;
      const created =
        response.status === 200 &&
        (body?.status === 200 || body?.status === 'success' || body?.message?.includes?.('Created'));

      if (!created) {
        throw new Error(body?.message || 'Review could not be saved');
      }

      // Clear form
      setName('');
      setEmail('');
      setRatingStars(1);
      setTitle('');
      setExperience('');
      setRecommendation(1);
      const thumb = document.getElementById('thumnail');
      if (thumb) thumb.value = '';

      if (newReview) {
        syncProductReview((prev) => {
          if (!prev) return { data: [newReview], total_reviews: 1 };
          return { ...prev, data: [newReview, ...(prev.data || [])] };
        });
        setIsReview((prev) => [newReview, ...(prev || [])]);
      } else {
        await refreshReviews(productId);
      }

      setReview(2);
      setLoading(false);
    } catch (error) {
      setLoading(false);
      console.error('Error submitting the review:', error);
      alert('Failed to submit review. Please try again.');
    }
  };

  const handleLike = async (reviewId) => {
    if (!user) {
      router.push('/login');
      return;
    }
    try {
      const response = await axios.protected.post(`reviews/${reviewId}/like`, { is_like: 1 });
      if (response.status === 200) {
        const patch = (prev) => ({
          ...prev,
          data: (prev?.data || []).map(r => r.id === reviewId ? { ...r, likes_count: response.data.likes_count, dislikes_count: response.data.dislikes_count } : r),
        });
        syncProductReview(patch);
        setIsReview(prev => (prev || []).map(r => r.id === reviewId ? { ...r, likes_count: response.data.likes_count, dislikes_count: response.data.dislikes_count } : r));
      }
    } catch (err) {
      console.error('Error liking review:', err);
    }
  };

  const handleDislike = async (reviewId) => {
    if (!user) {
      router.push('/login');
      return;
    }
    try {
      const response = await axios.protected.post(`reviews/${reviewId}/like`, { is_like: 0 });
      if (response.status === 200) {
        const patch = (prev) => ({
          ...prev,
          data: (prev?.data || []).map(r => r.id === reviewId ? { ...r, likes_count: response.data.likes_count, dislikes_count: response.data.dislikes_count } : r),
        });
        syncProductReview(patch);
        setIsReview(prev => (prev || []).map(r => r.id === reviewId ? { ...r, likes_count: response.data.likes_count, dislikes_count: response.data.dislikes_count } : r));
      }
    } catch (err) {
      console.error('Error disliking review:', err);
    }
  };

  return (
    <div>
      {Array.isArray(isReview) && isReview.length ? (
        <Rating productReview={productReview} readOnly={true} />
      ) : (
        <h3 className='text-center text-4xl py-10 font-bazaar'>No Reviews Found</h3>
      )}

      <section>
        <div className="flex flex-row gap-4" role="tablist" aria-label="Reviews">
          <button
            type="button"
            role="tab"
            aria-selected={review === 1}
            onClick={() => setReview(1)}
            className={`text-lg ${review === 1 ? 'border-b-2 border-[#1E7773] text-[#6EE7D7]' : 'text-[#90909c]'} font-semibold py-2`}
          >
            Write a Review
          </button>

          {Array.isArray(isReview) && isReview.length > 0 && (
            <button
              type="button"
              role="tab"
              aria-selected={review === 2}
              onClick={() => setReview(2)}
              className={`text-lg ${review === 2 ? 'border-b-2 border-[#1E7773] text-[#6EE7D7]' : 'text-[#90909c]'} font-semibold py-2`}
            >
              View Review
            </button>
          )}
        </div>

        {review === 1 && (
          <form onSubmit={handleSubmit}>
            <div className="flex flex-col py-5 gap-3">
              <div className="md:w-1/2 flex flex-col md:flex-row gap-5">
                <div className="flex flex-col md:w-1/2">
                  <label className="text-[#90909c] text-md py-2" htmlFor="name">Name</label>
                  <input type="text" id="name" className="border border-[#90909c] rounded bg-transparent p-1" value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div className="flex flex-col md:w-1/2">
                  <label className="text-[#90909c] text-md py-2" htmlFor="email">Email</label>
                  <input type="email" id="email" className="border border-[#90909c] rounded bg-transparent p-1" value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
              </div>

              <div>
                <label className="text-[#90909c] text-md py-2">Rating</label>
                <div className="flex flex-row gap-0.5 py-2">
                  {Array(5).fill(0).map((_, index) => (
                    index < ratingStars ? (
                      <PiStarFill key={index} className="text-2xl cursor-pointer transition-colors text-yellow-500 duration-200" onClick={() => setRatingStars(index + 1)} />
                    ) : (
                      <PiStarThin key={index} className="text-2xl cursor-pointer transition-colors duration-200" onClick={() => setRatingStars(index + 1)} />
                    )
                  ))}
                </div>
              </div>

              <div className="flex flex-col w-full">
                <label className="text-[#90909c] text-md py-2" htmlFor="Title">Title of Review</label>
                <input type="text" id="Title" className="border border-[#90909c] rounded bg-transparent p-1" value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>

              <div className="flex flex-col w-full">
                <label className="text-[#90909c] text-md py-2" htmlFor="experience">How was your overall experience?</label>
                <textarea cols={4} rows={6} id="experience" className="border border-[#90909c] rounded bg-transparent p-1" value={experience} onChange={(e) => setExperience(e.target.value)} />
              </div>

              <div className="flex flex-row justify-between items-center">
                <div>
                  <p>Do you recommend this product?</p>
                  <div className="my-form flex flex-wrap gap-4 py-3 items-center">
                    <div className="flex flex-row items-center justify-center gap-2">
                      <input onChange={() => setRecommendation(1)} defaultChecked id="yes" type="radio" name="option" />
                      <label htmlFor="yes">Yes</label>
                    </div>
                    <div className="flex flex-row items-center justify-center gap-2">
                      <input onChange={() => setRecommendation(2)} id="no" type="radio" name="option" />
                      <label htmlFor="no">No</label>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap justify-center gap-1">
                  <div className="flex flex-col w-fit">
                    <div id="upload" className="flex flex-col relative w-fit h60 p-2 px-3 items-center justify-center border-2 border rounded-lg border-[#1E7773]">
                      <p className="font-bazaar flex flex-row gap-2 pt-1"><TbCameraPlus size={22} /> ADD PHOTOS</p>
                      <input type="file" id="thumnail" name="thumbnail" aria-label="Upload review image" accept="image/*" className="absolute inset-0 opacity-0 cursor-pointer" onChange={handleFileChange} />
                    </div>
                  </div>
                  <button type="submit" className="p-2 px-10 pt-3 cursor-pointer bg-[#1E7773] w-fit lg:text-[15px] font-bazaar text-xs rounded-md" disabled={loading}>
                    {loading ? 'SUBMITING' : 'SUBMIT'}
                  </button>
                </div>
              </div>
            </div>
          </form>
        )}

        {review === 2 && (
          <div className="border-b border-[#9F9F9F]">
            {isReview.map((r, idx) => (
              <div key={idx} className="py-10 border-b border-[#9F9F9F]">
                <div className="flex justify-start items-center">
                  <Image className="w-16 h-16 rounded-full" src="https://static.vecteezy.com/system/resources/previews/018/765/757/original/user-profile-icon-in-flat-style-member-avatar-illustration-on-isolated-background-human-permission-sign-business-concept-vector.jpg" alt={r.name || 'User'} width={500} height={500} />
                  <div className="ml-4 text-white">
                    <h2 className="text-2xl">{r.name}</h2>
                    <p className="text-md text-[#9F9F9F]">{r.created_at?.slice(0, 10)?.split('-')?.join('/')}</p>
                  </div>
                </div>

                <div className="flex gap-1 pt-2">
                  {[...Array(Math.round(parseFloat(r.rating) || 0))].map((_, i) => <PiStarFill key={i} className="text-yellow-500" size={'1.3rem'} />)}
                </div>

                <p className="text-xl text-white my-6">{r.description}</p>

                <div className="flex justify-between">
                  <div className="flex items-center gap-2 text-white text-xl">
                    <VscShare />
                    <h2>Share</h2>
                  </div>

                  <div className="flex items-center gap-2 text-white text-xl">
                    <h2 className="hidden md:block">Was this helpful?</h2>
                    <AiFillLike onClick={() => handleLike(r.id)} />
                    <span>{r.likes_count || 0}</span>
                    <AiFillDislike onClick={() => handleDislike(r.id)} />
                    <span>{r.dislikes_count || 0}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default Review;