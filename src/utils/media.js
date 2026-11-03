import { base_booking_url2 } from "./base_url";
import api from "./api";

// Images uploaded through the admin are served by the API from MongoDB
// S3 uploads are stored as full URLs (thumbnail = "-thumb.webp" next to it); older uploads are GridFS ids
export const mediaUrl = (id, thumb = false) => {
  if (!id) return "";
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
