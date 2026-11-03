import { toast } from "react-hot-toast";
import api, { errorMessage } from "./api";
import { base_booking_url2 } from "./base_url";

// Same A4 receipt the devotee gets — opens in the browser's PDF viewer (Print / Save)
const PUBLIC_PATH = {
  abhishek: (id) => `abhishek/receipt/${id}`,
  donate: (id) => `donate/slip/${id}`,
};

export const openReceipt = async (type, id) => {
  if (PUBLIC_PATH[type]) {
    window.open(`${base_booking_url2}${PUBLIC_PATH[type](id)}`, "_blank", "noopener");
    return;
  }
  // Counter receipts need the admin's login → fetch as a blob, then open
  const tab = window.open("", "_blank");
  try {
    const res = await api.get(`booking/${id}/download`, { responseType: "blob" });
    const url = URL.createObjectURL(new Blob([res.data], { type: "application/pdf" }));
    if (tab) tab.location.href = url;
    else window.open(url, "_blank");
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (err) {
    tab?.close();
    toast.error(errorMessage(err, "Could not open the receipt"));
  }
};

export const resendWhatsapp = async (type, id) => {
  try {
    await api.post(`${type}/${id}/resend-whatsapp`);
    toast.success("WhatsApp receipt queued");
    return true;
  } catch (err) {
    toast.error(errorMessage(err, "Could not resend"));
    return false;
  }
};

export const WHATSAPP_STATUS = {
  sent: { color: "success", label: "Sent" },
  queued: { color: "processing", label: "Queued" },
  failed: { color: "error", label: "Failed" },
  skipped: { color: "default", label: "No number" },
};
