import type { Campaign, CampaignContact } from "./campaigns";
import type { Company } from "./companies";
import type { Contact } from "./contacts";
import type { ListSchema } from "./filters";
import {
  CAMPAIGN_CONTACT_STATUSES,
  CAMPAIGN_STATUSES,
  COMPANY_STATUSES,
  CONTACT_STATUSES,
  labelOf,
} from "./options";
import type { SenderEmail } from "./senderEmails";

/** A company, with how many contacts it has. */
export type CompanyRow = Company & { contactCount: number };

/** A contact, with the company it belongs to and the campaigns it is in. */
export type ContactRow = Contact & { company?: Company; campaigns: Campaign[] };

/** A campaign, with its senders and how far its contacts have got. */
export type CampaignRow = Campaign & {
  senders: SenderEmail[];
  contactCount: number;
  contactedCount: number;
  repliedCount: number;
};

/** A contact in a campaign: the status and dates are those in the campaign. */
export type CampaignContactRow = CampaignContact & {
  name: string | null;
  contact?: ContactRow;
};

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
    research: { label: "Contact research", value: (c) => c.pocStatus },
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
    ["Contact research", (c) => labelOf(c.pocStatus ?? "")],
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
    country: { label: "Country", value: (c) => c.company?.country ?? null },
    emailStatus: { label: "Email status", value: (c) => c.emailStatus },
    match: { label: "Match", value: (c) => c.matchStatus },
    research: { label: "Research", value: (c) => c.researchAction },
  },
  presence: {
    email: { label: "Email", filled: (c) => Boolean(c.email) },
    phone: { label: "Phone", filled: (c) => Boolean(c.phone) },
    linkedinUrl: { label: "LinkedIn", filled: (c) => Boolean(c.linkedinUrl) },
    campaigns: { label: "Campaign", filled: (c) => c.campaigns.length > 0 },
    customNote: { label: "Note", filled: (c) => Boolean(c.customNote) },
  },
  csv: [
    ["Name", (c) => c.name],
    ["Company", (c) => c.company?.name ?? null],
    ["Designation", (c) => labelOf(c.designation ?? "")],
    ["Email", (c) => c.email],
    ["Email status", (c) => labelOf(c.emailStatus ?? "")],
    ["Phone", (c) => c.phone],
    ["LinkedIn", (c) => c.linkedinUrl],
    ["Confidence", (c) => c.confidence?.toString() ?? null],
    ["Match", (c) => labelOf(c.matchStatus ?? "")],
    ["Sources", (c) => c.sourceUrls?.join("; ") ?? null],
    ["Status", (c) => labelOf(c.status ?? "")],
    ["Campaigns", (c) => c.campaigns.map((x) => x.name).join("; ")],
    ["Note", (c) => c.customNote],
    ["Added", (c) => c.createdAt],
  ],
};

export const CAMPAIGNS: ListSchema<CampaignRow> = {
  path: "/campaigns",
  nouns: ["campaigns", "campaign"],
  statuses: CAMPAIGN_STATUSES,
  searchHint: "Search name, description or sender",
  searchText: (c) => [
    c.name,
    c.description,
    c.pitchGuidelines,
    c.followUpGuidelines,
    ...c.senders.flatMap((s) => [s.name, s.email]),
  ],
  facets: { status: { label: "Status", value: (c) => c.status } },
  presence: {
    contacts: { label: "Contacts", filled: (c) => c.contactCount > 0 },
    senders: { label: "Senders", filled: (c) => c.senders.length > 0 },
    pitchGuidelines: {
      label: "Pitch guidelines",
      filled: (c) => Boolean(c.pitchGuidelines),
    },
    followUpGuidelines: {
      label: "Follow-up guidelines",
      filled: (c) => Boolean(c.followUpGuidelines),
    },
  },
  csv: [
    ["Name", (c) => c.name],
    ["Status", (c) => labelOf(c.status ?? "")],
    ["Description", (c) => c.description],
    ["Pitch guidelines", (c) => c.pitchGuidelines],
    ["Follow-up guidelines", (c) => c.followUpGuidelines],
    ["Senders", (c) => c.senders.map((s) => s.email).join("; ")],
    ["Contacts", (c) => String(c.contactCount)],
    ["Contacted", (c) => String(c.contactedCount)],
    ["Replied", (c) => String(c.repliedCount)],
    ["Start date", (c) => c.startDate],
    ["Daily limit", (c) => c.dailyLimit?.toString() ?? null],
    ["Added", (c) => c.createdAt],
  ],
};

export const campaignContacts = (
  campaignId: string,
): ListSchema<CampaignContactRow> => ({
  path: `/campaigns/${campaignId}`,
  nouns: ["campaign contacts", "contact"],
  statuses: CAMPAIGN_CONTACT_STATUSES,
  searchHint: "Search name, company or email",
  searchText: (m) => [
    m.name,
    m.contact?.company?.name ?? null,
    m.contact?.email ?? null,
    labelOf(m.contact?.designation ?? ""),
  ],
  facets: {
    status: { label: "Status", value: (m) => m.status },
    company: {
      label: "Company",
      value: (m) => m.companyId,
      text: (m) => m.contact?.company?.name || "Unnamed company",
    },
    designation: {
      label: "Designation",
      value: (m) => m.contact?.designation ?? null,
    },
    industry: {
      label: "Industry",
      value: (m) => m.contact?.company?.industry ?? null,
    },
    country: {
      label: "Country",
      value: (m) => m.contact?.company?.country ?? null,
    },
  },
  presence: {
    email: { label: "Email", filled: (m) => Boolean(m.contact?.email) },
    phone: { label: "Phone", filled: (m) => Boolean(m.contact?.phone) },
  },
  csv: [
    ["Name", (m) => m.name],
    ["Company", (m) => m.contact?.company?.name ?? null],
    ["Designation", (m) => labelOf(m.contact?.designation ?? "")],
    ["Email", (m) => m.contact?.email ?? null],
    ["Phone", (m) => m.contact?.phone ?? null],
    ["Status", (m) => labelOf(m.status ?? "")],
    ["Added", (m) => m.createdAt],
  ],
});
