import axios from "axios";
import { base_booking_url2 } from "./base_url";
import { getAuth } from "./auth";

// Axios client for the new screens: always sends the current token and
// signs out cleanly when the session has expired or the account is disabled.
const api = axios.create({ baseURL: base_booking_url2, withCredentials: true });

api.interceptors.request.use((cfg) => {
  const { token } = getAuth();
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const status = err.response?.status;
    const msg = err.response?.data?.message || "";
    if (status === 401 || (status === 403 && /disabled/i.test(msg))) {
      localStorage.removeItem("user");
      window.location.replace("/");
    }
    return Promise.reject(err);
  }
);

export const errorMessage = (err, fallback = "Something went wrong") =>
  err?.response?.data?.message || err?.message || fallback;

// Download a file from an authenticated endpoint (e.g. CSV export)
export const downloadFile = async (url, params, filename) => {
  const res = await api.get(url, { params, responseType: "blob" });
  const href = URL.createObjectURL(res.data);
  const a = document.createElement("a");
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(href);
};

export default api;
