import { Chip } from "@mui/material";

// Form fields and list columns for each kind of website content
const switchField = { name: "isActive", label: "Show on website", type: "switch", default: true };
const orderField = { name: "order", label: "Display order", type: "number", default: 0, help: "Smaller numbers appear first" };

export const CONTENT_TYPES = {
  seva: {
    api: "seva",
    title: "Our Seva",
    description: "Social service programmes shown on the “Our Contribution” page.",
    addLabel: "Add programme",
    publicPath: (r) => `/our-contribution#${r.slug}`,
    subtitle: (r) => r.subtitle,
    extraColumns: [{ field: "when", headerName: "When", flex: 1, minWidth: 180 }],
    fields: [
      { name: "title", label: "Programme name", required: true },
      { name: "subtitle", label: "Short description", help: "e.g. Free medical camps" },
      { name: "summary", label: "About this programme", type: "textarea", required: true, rows: 3 },
      { name: "points", label: "What we do", type: "lines", rows: 4, help: "One point per line" },
      { name: "image", label: "Photo (optional)", type: "image" },
      { name: "icon", label: "Icon", type: "icon", default: "fa-hand-holding-heart", help: "Shown when there is no photo — e.g. fa-kit-medical, fa-bowl-food" },
      { name: "when", label: "When", help: "e.g. Tuesdays & festival days" },
      { name: "helpLabel", label: "Button text", default: "Contact the Temple" },
      { name: "helpLink", label: "Button link", default: "/contact", help: "/donate or /contact" },
      orderField,
      switchField,
    ],
  },

  events: {
    api: "event",
    title: "Events",
    description: "Daily rituals, Tuesday events and festivals on the Events page.",
    addLabel: "Add event",
    publicPath: () => "/events",
    subtitle: (r) => [r.time, r.date && new Date(r.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })].filter(Boolean).join(" · "),
    extraColumns: [
      {
        field: "type", headerName: "Type", width: 130, renderCell: ({ value }) => (
          <Chip size="small" label={{ weekly: "Every Tuesday", daily: "Daily", special: "Special" }[value] || value} color={value === "special" ? "primary" : "default"} variant={value === "special" ? "filled" : "outlined"} />
        ),
      },
    ],
    fields: [
      { name: "title", label: "Event name", required: true },
      { name: "type", label: "Type", type: "select", default: "special", options: [["daily", "Daily"], ["weekly", "Every Tuesday"], ["special", "Special / Festival"]] },
      { name: "date", label: "Date (optional)", type: "date", help: "For one-time festivals — shown on the card" },
      { name: "time", label: "Time", help: "e.g. 5:00 AM – 7:00 AM" },
      { name: "dayLabel", label: "Badge text", help: "Shown when there is no date — e.g. TUE, DAILY, FEST" },
      { name: "icon", label: "Icon", type: "icon", default: "fa-calendar-days" },
      { name: "text", label: "Description", type: "textarea", required: true, rows: 3 },
      { name: "ctaLabel", label: "Button text (optional)", help: "e.g. Book Now" },
      { name: "ctaLink", label: "Button link", help: "e.g. /abhishek-devotes-register-form" },
      orderField,
      switchField,
    ],
  },

  blog: {
    api: "blog",
    title: "Blog",
    description: "Articles on the Temple Blog. Drafts stay hidden until published.",
    addLabel: "Write article",
    titleLabel: "Article",
    publicPath: (r) => `/blog/${r.slug}`,
    subtitle: (r) => `${r.category} · ${r.readTime || 1} min read · ${new Date(r.publishedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}`,
    extraColumns: [
      { field: "status", headerName: "Status", width: 120, renderCell: ({ value }) => <Chip size="small" label={value === "draft" ? "Draft" : "Published"} color={value === "draft" ? "default" : "success"} variant="outlined" /> },
    ],
    fields: [
      { name: "title", label: "Title", required: true, full: true },
      { name: "category", label: "Category", type: "suggest", default: "Rituals", options: ["Mythology", "Rituals", "Astrology", "Visit Guide", "News"] },
      { name: "status", label: "Status", type: "select", default: "published", options: [["published", "Published"], ["draft", "Draft (hidden)"]] },
      { name: "excerpt", label: "Summary", type: "textarea", required: true, rows: 2, help: "Shown on the blog list and at the top of the article" },
      { name: "image", label: "Cover image", type: "image" },
      {
        name: "content", label: "Article", type: "textarea", required: true, rows: 14, mono: true,
        help: "Blank line = new paragraph · ## Heading · - bullet point · > Quote — Source",
      },
      { name: "publishedAt", label: "Publish date", type: "date", optionalEmpty: true, help: "Leave empty to publish now · a future date schedules it" },
      { name: "author", label: "Author", default: "Temple Desk" },
      switchField,
    ],
  },
};
