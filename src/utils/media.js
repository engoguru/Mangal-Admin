import { base_booking_url2 } from "./base_url";
import api from "./api";

/*
  Image values saved by the admin:
   • Cloudinary URL → served by Cloudinary's CDN in the best format/quality for the
     browser (f_auto,q_auto); thumbnails are resized on the fly (w_480)
   • other full URL (S3) → thumbnail is "<name>-thumb.webp" next to it
   • anything else → older MongoDB (GridFS) id, served by the API
*/
const CLOUDINARY = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.+)$/;
export const mediaUrl = (id, thumb = false) => {
  if (!id) return "";
  const cld = String(id).match(CLOUDINARY);
  if (cld) return `${cld[1]}${thumb ? "c_limit,w_480," : ""}f_auto,q_auto/${cld[2]}`;
  if (/^https?:\/\//.test(id)) return thumb ? id.replace(/\.webp$/, "-thumb.webp") : id;
  return `${base_booking_url2}media/${id}${thumb ? "?size=thumb" : ""}`;
};

/** Upload images (optimised to WebP by the API) → [{ id, width, height, name }] */
export const uploadImages = async (files) => {
  const form = new FormData();
  [...files].forEach((f) => form.append("files", f));
  const res = await api.post("media", form);
  return res.data.data;
};
