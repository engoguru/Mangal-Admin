// Indian number formatting helpers for dashboards
const nf = new Intl.NumberFormat("en-IN");

export const num = (v) => nf.format(Math.round(v || 0));

// ₹ with lakh / crore compaction: 1250000 → ₹12.5 L
export const inr = (v, compact = false) => {
  const n = Number(v || 0);
  if (compact) {
    if (Math.abs(n) >= 1e7) return `₹${(n / 1e7).toFixed(2).replace(/\.?0+$/, "")} Cr`;
    if (Math.abs(n) >= 1e5) return `₹${(n / 1e5).toFixed(2).replace(/\.?0+$/, "")} L`;
    if (Math.abs(n) >= 1e3) return `₹${(n / 1e3).toFixed(1).replace(/\.0$/, "")} K`;
  }
  return `₹${nf.format(Math.round(n))}`;
};

export const compactNum = (v) => {
  const n = Number(v || 0);
  if (n >= 1e7) return `${(n / 1e7).toFixed(1)} Cr`;
  if (n >= 1e5) return `${(n / 1e5).toFixed(1)} L`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)} K`;
  return String(n);
};

// % change vs previous period (null when there is nothing to compare)
export const growth = (cur, prev) => (prev ? ((cur - prev) / prev) * 100 : cur ? null : 0);

export const dayLabel = (iso) => {
  const d = new Date(`${iso}T00:00:00`);
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
};

export const dateTime = (v) =>
  new Date(v).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true });

export const timeAgo = (v) => {
  const s = Math.round((Date.now() - new Date(v).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86400)} d ago`;
};

export const CHART_COLORS = ["#991b1b", "#dc2626", "#f97316", "#d97706", "#65a30d", "#0d9488", "#0369a1", "#7c3aed", "#db2777", "#475569"];

// Date range for the dashboard presets (local calendar days, YYYY-MM-DD)
const DAY = 864e5;
const isoDay = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

export const presetRange = (key) => {
  const now = new Date();
  const end = new Date(now); end.setHours(23, 59, 59, 999);
  const start = new Date(now); start.setHours(0, 0, 0, 0);
  const days = { today: 0, "7d": 6, "30d": 29, "90d": 89, "1y": 364 }[key] ?? 29;
  return { from: isoDay(new Date(start.getTime() - days * DAY)), to: isoDay(end) };
};

