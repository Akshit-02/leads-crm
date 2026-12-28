export interface Option {
  value: string;
  label: string;
}

export interface Status extends Option {
  color: string;
}

/** Contacts of a company with this status are never added to a campaign. */
export const DO_NOT_CONTACT = "DO_NOT_CONTACT";

export const COMPANY_STATUSES: Status[] = [
  { value: "NEW", label: "New", color: "#64748b" },
  { value: "ACTIVE", label: "Active", color: "#2f6bea" },
  { value: "CONTACTED", label: "Contacted", color: "#8b5cf0" },
  { value: "IN_DISCUSSION", label: "In discussion", color: "#d07d0c" },
  { value: "WON", label: "Won", color: "#0f9272" },
  { value: "LOST", label: "Lost", color: "#d9485f" },
  { value: DO_NOT_CONTACT, label: "Do not contact", color: "#3b4256" },
];

export const CONTACT_STATUSES: Status[] = [
  { value: "NEW", label: "New", color: "#64748b" },
  { value: "ACTIVE", label: "Active", color: "#2f6bea" },
  { value: "CONTACTED", label: "Contacted", color: "#8b5cf0" },
  { value: "REPLIED", label: "Replied", color: "#0f9272" },
  { value: "NOT_INTERESTED", label: "Not interested", color: "#d9485f" },
];

export const CAMPAIGN_STATUSES: Status[] = [
  { value: "DRAFT", label: "Draft", color: "#64748b" },
  { value: "ACTIVE", label: "Active", color: "#2f6bea" },
  { value: "PAUSED", label: "Paused", color: "#d07d0c" },
  { value: "COMPLETED", label: "Completed", color: "#0f9272" },
];

/** How far a contact has got in one campaign. */
export const CAMPAIGN_CONTACT_STATUSES: Status[] = [
  { value: "PENDING", label: "Not contacted", color: "#64748b" },
  { value: "CONTACTED", label: "Contacted", color: "#8b5cf0" },
  { value: "REPLIED", label: "Replied", color: "#0f9272" },
  { value: "NOT_INTERESTED", label: "Not interested", color: "#d9485f" },
  { value: "BOUNCED", label: "Bounced", color: "#d07d0c" },
];

// A status in several lists has the same label and color in each.
const ALL_STATUSES = [
  ...COMPANY_STATUSES,
  ...CONTACT_STATUSES,
  ...CAMPAIGN_STATUSES,
  ...CAMPAIGN_CONTACT_STATUSES,
];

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
  { value: "skincare", label: "Skincare" },
  { value: "makeup", label: "Makeup" },
  { value: "haircare", label: "Haircare" },
  { value: "hair-extensions", label: "Hair extensions" },
  { value: "ayurveda", label: "Ayurveda" },
  { value: "ethnic-wear", label: "Ethnic wear" },
  { value: "activewear", label: "Activewear" },
  { value: "innerwear", label: "Innerwear" },
  { value: "footwear", label: "Footwear" },
  { value: "bags", label: "Bags & luggage" },
  { value: "accessories", label: "Accessories" },
  { value: "snacks", label: "Snacks" },
  { value: "beverages", label: "Beverages" },
  { value: "bakery", label: "Bakery & desserts" },
  { value: "supplements", label: "Health supplements" },
  { value: "furniture", label: "Furniture" },
  { value: "kitchenware", label: "Kitchenware" },
  { value: "plants", label: "Plants & gardening" },
  { value: "stationery", label: "Stationery" },
  { value: "puja", label: "Puja & incense" },
  { value: "toys", label: "Toys" },
  { value: "baby", label: "Baby & kids" },
  { value: "pets", label: "Pets" },
  { value: "fitness", label: "Fitness" },
  { value: "sexual-wellness", label: "Sexual wellness" },
  { value: "mattresses", label: "Mattresses" },
  { value: "home-appliances", label: "Home appliances" },
  { value: "home-furnishing", label: "Home furnishing" },
  { value: "bath-fittings", label: "Bath fittings" },
  { value: "grooming", label: "Men's grooming" },
  { value: "personal-hygiene", label: "Personal hygiene" },
  { value: "designer-wear", label: "Designer wear" },
  { value: "fabrics", label: "Fabrics" },
  { value: "watches", label: "Watches" },
  { value: "eyewear", label: "Eyewear" },
  { value: "handicrafts", label: "Handicrafts" },
  { value: "art", label: "Art" },
  { value: "art-supplies", label: "Art & craft supplies" },
  { value: "books", label: "Books" },
  { value: "flowers", label: "Flowers" },
  { value: "sweets", label: "Sweets & savouries" },
  { value: "grocery", label: "Grocery" },
  { value: "restaurants", label: "Restaurants" },
  { value: "sports", label: "Sports & cycling" },
  { value: "mobile-accessories", label: "Mobile accessories" },
  { value: "automotive", label: "Automotive" },
  { value: "agriculture", label: "Agriculture" },
  { value: "solar", label: "Solar" },
  { value: "lighting", label: "Lighting" },
  { value: "tools-hardware", label: "Tools & hardware" },
  { value: "hospitality", label: "Hospitality" },
  { value: "entertainment", label: "Entertainment" },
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

/** How far the contact research has got with a company. */
export const POC_STATUSES: Option[] = [
  { value: "FOUND", label: "Contact found" },
  { value: "HAS_CONTACT", label: "Had a contact" },
  { value: "NONE_FOUND", label: "No contact found" },
  { value: "FAILED", label: "Research failed" },
];

export const EMAIL_STATUSES: Option[] = [
  { value: "PUBLICLY_PUBLISHED", label: "Publicly published" },
  { value: "DISCOVERED_UNVERIFIED", label: "Discovered, unverified" },
  { value: "VERIFIED", label: "Verified" },
  { value: "CATCH_ALL", label: "Catch-all domain" },
  { value: "INVALID", label: "Invalid" },
  { value: "UNKNOWN", label: "Unknown" },
];

const RESEARCH: Option[] = [
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "NEEDS_REVIEW", label: "Needs review" },
  { value: "INSERTED", label: "Added by research" },
  { value: "ENRICHED", label: "Completed by research" },
];

const LABELS = new Map(
  [
    ...ALL_STATUSES,
    ...DESIGNATIONS,
    ...INDUSTRIES,
    ...TECH_STACKS,
    ...POC_STATUSES,
    ...EMAIL_STATUSES,
    ...RESEARCH,
  ].map((o) => [o.value, o.label]),
);

/** Values typed by hand are not in the lists above and are shown as typed. */
export const labelOf = (value: string) => LABELS.get(value) ?? value;

export const statusOf = (value: string | null) =>
  ALL_STATUSES.find((s) => s.value === value) ?? {
    value: value ?? "",
    label: value || "No status",
    color: "#94a0b8",
  };
