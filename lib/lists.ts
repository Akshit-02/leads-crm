import type { Company } from "./companies";
import type { Contact } from "./contacts";
import type { ListSchema } from "./filters";
import { COMPANY_STATUSES, CONTACT_STATUSES, labelOf } from "./options";

/** A company, with how many contacts it has. */
export type CompanyRow = Company & { contactCount: number };

/** A contact, with the company it belongs to. */
export type ContactRow = Contact & { company?: Company };

export const COMPANIES: ListSchema<CompanyRow> = {
  path: "/companies",
  nouns: ["companies", "company"],
  statuses: COMPANY_STATUSES,
  searchHint: "Search name, website, products, email or phone",
  searchText: (c) => [
    c.name,
    c.website,
    labelOf(c.websiteTechStack ?? ""),
    labelOf(c.industry ?? ""),
    ...c.emails,
    ...c.phones,
    c.city,
    c.state,
    c.country,
    c.products,
    c.targetAudience,
    c.description,
    c.customNote,
  ],
  facets: {
    status: { label: "Status", value: (c) => c.status },
    industry: { label: "Industry", value: (c) => c.industry },
    tech: { label: "Tech stack", value: (c) => c.websiteTechStack },
    country: { label: "Country", value: (c) => c.country },
    state: { label: "State", value: (c) => c.state },
    city: { label: "City", value: (c) => c.city },
  },
  presence: {
    contacts: { label: "Contacts", filled: (c) => c.contactCount > 0 },
    emails: { label: "Email", filled: (c) => c.emails.length > 0 },
    phones: { label: "Phone", filled: (c) => c.phones.length > 0 },
    linkedinUrl: { label: "LinkedIn", filled: (c) => Boolean(c.linkedinUrl) },
    instagramUrl: {
      label: "Instagram",
      filled: (c) => Boolean(c.instagramUrl),
    },
    website: { label: "Website", filled: (c) => Boolean(c.website) },
    products: { label: "What they sell", filled: (c) => Boolean(c.products) },
    targetAudience: {
      label: "Target audience",
      filled: (c) => Boolean(c.targetAudience),
    },
    description: {
      label: "Description",
      filled: (c) => Boolean(c.description),
    },
    customNote: { label: "Note", filled: (c) => Boolean(c.customNote) },
  },
  csv: [
    ["Name", (c) => c.name],
    ["Website", (c) => c.website],
    ["Website tech stack", (c) => labelOf(c.websiteTechStack ?? "")],
    ["Emails", (c) => c.emails.join("; ")],
    ["Phones", (c) => c.phones.join("; ")],
    ["City", (c) => c.city],
    ["State", (c) => c.state],
    ["Country", (c) => c.country],
    ["Industry", (c) => labelOf(c.industry ?? "")],
    ["What they sell", (c) => c.products],
    ["Target audience", (c) => c.targetAudience],
    ["Description", (c) => c.description],
    ["Instagram", (c) => c.instagramUrl],
    ["LinkedIn", (c) => c.linkedinUrl],
    ["Status", (c) => labelOf(c.status ?? "")],
    ["Note", (c) => c.customNote],
    ["Added", (c) => c.createdAt],
  ],
};

export const CONTACTS: ListSchema<ContactRow> = {
  path: "/contacts",
  nouns: ["contacts", "contact"],
  statuses: CONTACT_STATUSES,
  searchHint: "Search name, company, email, phone or note",
  searchText: (c) => [
    c.name,
    c.company?.name ?? null,
    c.company?.website ?? null,
    c.email,
    c.phone,
    labelOf(c.designation ?? ""),
    c.customNote,
  ],
  facets: {
    status: { label: "Status", value: (c) => c.status },
    company: {
      label: "Company",
      value: (c) => c.companyId,
      text: (c) => c.company?.name || "Unnamed company",
    },
    designation: { label: "Designation", value: (c) => c.designation },
    industry: { label: "Industry", value: (c) => c.company?.industry ?? null },
  },
  presence: {
    email: { label: "Email", filled: (c) => Boolean(c.email) },
    phone: { label: "Phone", filled: (c) => Boolean(c.phone) },
    linkedinUrl: { label: "LinkedIn", filled: (c) => Boolean(c.linkedinUrl) },
    customNote: { label: "Note", filled: (c) => Boolean(c.customNote) },
  },
  csv: [
    ["Name", (c) => c.name],
    ["Company", (c) => c.company?.name ?? null],
    ["Designation", (c) => labelOf(c.designation ?? "")],
    ["Email", (c) => c.email],
    ["Phone", (c) => c.phone],
    ["LinkedIn", (c) => c.linkedinUrl],
    ["Status", (c) => labelOf(c.status ?? "")],
    ["Note", (c) => c.customNote],
    ["Added", (c) => c.createdAt],
  ],
};
