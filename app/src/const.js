import { API_Image_BASE } from "@/constants/constants";

export const Image_Url =
  process.env.NEXT_PUBLIC_IMAGE_URL ||
  `${API_Image_BASE}/public/Frontend/Assets/`;

export const Assets_Url =
  process.env.NEXT_PUBLIC_ASSETS_URL || `${API_Image_BASE}`;

export const Profile_Assets_Url =
  process.env.NEXT_PUBLIC_PROFILE_ASSETS_URL ||
  `${API_Image_BASE}/storage/app/public`;

export const Image_Not_Found =
  process.env.NEXT_PUBLIC_IMAGE_NOT_FOUND ||
  `${API_Image_BASE}/public/Frontend/Assets/defaultImage.svg`;

/**
 * Full URL for an asset path coming from the API.
 * The API returns paths both with and without a leading slash
 * ("/storage/x.png" and "storage/x.png"); plain `${Assets_Url}${path}` turns the
 * second into "https://host.comstorage/x.png", which makes next/image throw and
 * crash the whole page. Empty paths fall back to the placeholder; absolute URLs
 * are returned unchanged.
 */
export const assetUrl = (path) => {
  if (!path) return Image_Not_Found;
  const p = String(path).trim();
  if (!p || p === "null" || p === "undefined") return Image_Not_Found;
  if (/^https?:\/\//i.test(p)) return p;
  return `${String(Assets_Url).replace(/\/+$/, "")}/${p.replace(/^\/+/, "")}`;
};
