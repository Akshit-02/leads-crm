export interface Option {
  value: string;
  label: string;
}

export interface Status extends Option {
  color: string;
}

export const COMPANY_STATUSES: Status[] = [
  { value: "NEW", label: "New", color: "#64748b" },
  { value: "ACTIVE", label: "Active", color: "#2f6bea" },
  { value: "CONTACTED", label: "Contacted", color: "#8b5cf0" },
  { value: "IN_DISCUSSION", label: "In discussion", color: "#d07d0c" },
  { value: "WON", label: "Won", color: "#0f9272" },
  { value: "LOST", label: "Lost", color: "#d9485f" },
];

export const CONTACT_STATUSES: Status[] = [
  { value: "NEW", label: "New", color: "#64748b" },
  { value: "ACTIVE", label: "Active", color: "#2f6bea" },
  { value: "CONTACTED", label: "Contacted", color: "#8b5cf0" },
  { value: "REPLIED", label: "Replied", color: "#0f9272" },
  { value: "NOT_INTERESTED", label: "Not interested", color: "#d9485f" },
];

// A status in both lists has the same label and color in each.
const ALL_STATUSES = [...COMPANY_STATUSES, ...CONTACT_STATUSES];

export const DESIGNATIONS: Option[] = [
  { value: "founder", label: "Founder" },
  { value: "ceo", label: "CEO" },
  { value: "cmo", label: "CMO" },
  { value: "coo", label: "COO" },
  { value: "cfo", label: "CFO" },
  { value: "ecom_lead", label: "Ecom lead" },
  { value: "brand_manager", label: "Brand manager" },
  { value: "marketing", label: "Marketing" },
  { value: "growth", label: "Growth" },
  { value: "other", label: "Other" },
];

export const INDUSTRIES: Option[] = [
  { value: "ecommerce", label: "Ecommerce" },
  { value: "beauty", label: "Beauty" },
  { value: "fashion", label: "Fashion" },
  { value: "electronics", label: "Electronics" },
  { value: "jewellry", label: "Jewellery" },
  { value: "perfumes", label: "Perfumes" },
  { value: "food", label: "Food" },
  { value: "home-decor", label: "Home decor" },
  { value: "home-essentials", label: "Home essentials" },
  { value: "gifting", label: "Gifting" },
  { value: "pharmacy", label: "Pharmacy" },
  { value: "technology", label: "Technology" },
  { value: "finance", label: "Finance" },
  { value: "healthcare", label: "Healthcare" },
  { value: "education", label: "Education" },
  { value: "retail", label: "Retail" },
  { value: "manufacturing", label: "Manufacturing" },
  { value: "other", label: "Other" },
];

export const TECH_STACKS: Option[] = [
  { value: "shopify", label: "Shopify" },
  { value: "wordpress", label: "WordPress" },
  { value: "woocommerce", label: "WooCommerce" },
  { value: "wix", label: "Wix" },
  { value: "nextjs", label: "Next.js" },
  { value: "angular", label: "Angular" },
  { value: "vue", label: "Vue" },
  { value: "other", label: "Other" },
];

const LABELS = new Map(
  [...ALL_STATUSES, ...DESIGNATIONS, ...INDUSTRIES, ...TECH_STACKS].map((o) => [
    o.value,
    o.label,
  ]),
);

/** Values typed by hand are not in the lists above and are shown as typed. */
export const labelOf = (value: string) => LABELS.get(value) ?? value;

export const statusOf = (value: string | null) =>
  ALL_STATUSES.find((s) => s.value === value) ?? {
    value: value ?? "",
    label: value || "No status",
    color: "#94a0b8",
  };
