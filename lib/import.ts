import Papa from "papaparse";
import type { CompanyInput } from "./companies";
import type { ContactInput } from "./contacts";
import { suggestions } from "./filters";
import { domainOf, safeUrl, withScheme } from "./format";
import { COMPANIES, CONTACTS, type CompanyRow, type ContactRow } from "./lists";
import {
  DESIGNATIONS,
  INDUSTRIES,
  labelOf,
  TECH_STACKS,
  type Status,
} from "./options";
import { EMAIL, PHONE, valueOf } from "./values";

export type ImportKind = "companies" | "contacts";

/* ---------------------------------------------------------------- Reading */

export const MAX_ROWS = 5000;
const MAX_BYTES = 10 * 1024 * 1024;

export interface CsvRow {
  /** The row's number in the file, as a spreadsheet shows it. */
  line: number;
  cells: string[];
}

function decode(bytes: ArrayBuffer) {
  const [a, b] = new Uint8Array(bytes);
  if (a === 0x50 && b === 0x4b) {
    throw new Error(
      "This is an Excel file. Save it as CSV first, then upload that.",
    );
  }
  if (a === 0xff && b === 0xfe)
    return new TextDecoder("utf-16le").decode(bytes);
  if (a === 0xfe && b === 0xff)
    return new TextDecoder("utf-16be").decode(bytes);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    // Older versions of Excel save CSV files in this encoding.
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

export async function readCsv(file: File): Promise<CsvRow[]> {
  if (file.size > MAX_BYTES) throw new Error("The file is larger than 10 MB.");
  const { data } = Papa.parse<string[]>(decode(await file.arrayBuffer()));
  const rows = data
    .map((cells, i) => ({
      line: i + 1,
      // An apostrophe before = + - @ is how exports keep text from being run
      // as a formula. It is not part of the value.
      cells: cells.map((cell) => cell.trim().replace(/^'(?=[=+\-@])/, "")),
    }))
    .filter((row) => row.cells.some(Boolean));
  if (!rows.length) throw new Error("The file is empty.");
  return rows;
}

/* --------------------------------------------------------------- Matching */

export interface ImportField {
  key: string;
  label: string;
  /** Other column names this field goes by, lower case, letters only. */
  aliases: string[];
  /** Whether several columns can feed this field. */
  multiple?: boolean;
}

const SHARED = {
  linkedin: ["linkedin", "linkedinurl", "linkedinprofile", "linkedinlink"],
  note: [
    "note",
    "notes",
    "customnote",
    "customnotes",
    "comment",
    "comments",
    "remarks",
  ],
  status: ["status", "leadstatus", "stage"],
};

export const FIELDS: Record<ImportKind, ImportField[]> = {
  companies: [
    {
      key: "name",
      label: "Name",
      aliases: [
        "name",
        "company",
        "companyname",
        "brand",
        "brandname",
        "business",
        "businessname",
        "organization",
        "organisation",
        "account",
        "accountname",
      ],
    },
    {
      key: "website",
      label: "Website",
      aliases: [
        "website",
        "websiteurl",
        "companywebsite",
        "url",
        "domain",
        "site",
        "web",
        "homepage",
      ],
    },
    {
      key: "websiteTechStack",
      label: "Website tech stack",
      aliases: [
        "websitetechstack",
        "techstack",
        "technology",
        "technologies",
        "platform",
        "cms",
      ],
    },
    {
      key: "emails",
      label: "Emails",
      multiple: true,
      aliases: [
        "email",
        "emails",
        "emailaddress",
        "emailid",
        "mail",
        "companyemail",
        "contactemail",
      ],
    },
    {
      key: "phones",
      label: "Phones",
      multiple: true,
      aliases: [
        "phone",
        "phones",
        "phonenumber",
        "companyphone",
        "corporatephone",
        "mobile",
        "mobilenumber",
        "mobilephone",
        "contactnumber",
        "telephone",
        "tel",
        "whatsapp",
      ],
    },
    { key: "city", label: "City", aliases: ["city", "town", "companycity"] },
    {
      key: "state",
      label: "State",
      aliases: ["state", "province", "region", "companystate"],
    },
    {
      key: "country",
      label: "Country",
      aliases: ["country", "companycountry"],
    },
    {
      key: "industry",
      label: "Industry",
      aliases: ["industry", "category", "sector", "vertical", "niche"],
    },
    {
      key: "products",
      label: "What they sell",
      aliases: [
        "whattheysell",
        "products",
        "product",
        "productssold",
        "offerings",
        "sells",
      ],
    },
    {
      key: "targetAudience",
      label: "Target audience",
      aliases: ["targetaudience", "audience", "targetmarket", "customers"],
    },
    {
      key: "description",
      label: "Description",
      aliases: [
        "description",
        "about",
        "companydescription",
        "branddescription",
        "shortdescription",
      ],
    },
    {
      key: "instagramUrl",
      label: "Instagram URL",
      aliases: ["instagram", "instagramurl", "instagramlink", "insta", "ig"],
    },
    {
      key: "linkedinUrl",
      label: "LinkedIn URL",
      aliases: [...SHARED.linkedin, "companylinkedin", "companylinkedinurl"],
    },
    { key: "status", label: "Status", aliases: SHARED.status },
    { key: "customNote", label: "Custom note", aliases: SHARED.note },
  ],
  contacts: [
    {
      key: "name",
      label: "Name",
      aliases: [
        "name",
        "fullname",
        "contact",
        "contactname",
        "person",
        "personname",
      ],
    },
    {
      key: "firstName",
      label: "First name",
      aliases: ["firstname", "givenname"],
    },
    {
      key: "lastName",
      label: "Last name",
      aliases: ["lastname", "surname", "familyname"],
    },
    {
      key: "company",
      label: "Company name",
      aliases: [
        "company",
        "companyname",
        "brand",
        "brandname",
        "business",
        "organization",
        "organisation",
        "account",
        "accountname",
      ],
    },
    {
      key: "companyWebsite",
      label: "Company website",
      aliases: [
        "website",
        "websiteurl",
        "companywebsite",
        "companyurl",
        "domain",
        "companydomain",
      ],
    },
    {
      key: "email",
      label: "Email",
      aliases: [
        "email",
        "emails",
        "emailaddress",
        "emailid",
        "mail",
        "workemail",
        "contactemail",
      ],
    },
    {
      key: "phone",
      label: "Phone",
      aliases: [
        "phone",
        "phones",
        "phonenumber",
        "mobile",
        "mobilenumber",
        "mobilephone",
        "contactnumber",
        "telephone",
        "tel",
        "whatsapp",
        "workdirectphone",
      ],
    },
    {
      key: "designation",
      label: "Designation",
      aliases: ["designation", "title", "jobtitle", "role", "position"],
    },
    {
      key: "linkedinUrl",
      label: "LinkedIn URL",
      aliases: [...SHARED.linkedin, "personlinkedin", "personlinkedinurl"],
    },
    { key: "status", label: "Status", aliases: SHARED.status },
    { key: "customNote", label: "Custom note", aliases: SHARED.note },
  ],
};

const letters = (text: string) => text.toLowerCase().replace(/[^a-z]/g, "");

/** Guesses the field for each column, from its name and then its values. */
export function guessMapping(
  fields: ImportField[],
  headers: string[],
  rows: CsvRow[],
): (string | null)[] {
  const mapping: (string | null)[] = headers.map(() => null);
  const free = (field: ImportField) =>
    field.multiple || !mapping.includes(field.key);

  headers.forEach((header, i) => {
    const field = fields.find((f) => f.aliases.includes(letters(header)));
    if (field && free(field)) mapping[i] = field.key;
  });

  const patterns: [RegExp, string[]][] = [
    [/linkedin\.com\//i, ["linkedinUrl"]],
    [/instagram\.com\//i, ["instagramUrl"]],
    [EMAIL, ["emails", "email"]],
  ];
  headers.forEach((_, i) => {
    if (mapping[i]) return;
    const values = rows.slice(0, 50).flatMap((row) => row.cells[i] || []);
    const keys = patterns.find(
      ([pattern]) => values.length && values.every((v) => pattern.test(v)),
    )?.[1];
    const field = fields.find((f) => keys?.includes(f.key));
    if (field && free(field)) mapping[i] = field.key;
  });
  return mapping;
}

/* --------------------------------------------------------------- Planning */

/** What to do with a row that matches a record that is already here. */
export type OnDuplicate = "skip" | "fill" | "add";

export type ImportInput = CompanyInput & ContactInput;

export interface PlannedRow {
  row: CsvRow;
  name: string;
  detail: string;
  /** "fill" adds missing details to `existingId`; "invalid" cannot be saved. */
  outcome: "add" | "fill" | "skip" | "invalid";
  duplicate: boolean;
  notes: string[];
  input: ImportInput;
  existingId?: string;
  /** The key of the new company this contact belongs to. */
  newCompany?: string;
}

export interface NewCompany {
  key: string;
  name: string;
  website: string;
}

export interface ImportPlan {
  rows: PlannedRow[];
  /** Companies named in the file that are not here yet. */
  newCompanies: NewCompany[];
}

const lower = (text: string | null | undefined) =>
  text?.trim().toLowerCase() ?? "";

// On these sites every business has its own page, so the domain says nothing.
const SHARED_HOSTS =
  /(^|\.)(instagram|facebook|linkedin|linktr|amazon|flipkart|etsy|youtube|google|wa)\.(com|in|ee|me|co\.in)$/;

/** Identifies a website however its address is written. */
function siteKey(website: string | null) {
  const host = domainOf(website);
  if (!SHARED_HOSTS.test(host)) return host;
  return (
    host + new URL(safeUrl(website)!).pathname.replace(/\/+$/, "").toLowerCase()
  );
}

/** Reads the cells of one row by field, noting every value it has to drop. */
function reader(row: CsvRow, mapping: (string | null)[]) {
  const notes: string[] = [];
  const all = (key: string) =>
    mapping.flatMap((k, i) =>
      k === key && row.cells[i] ? [row.cells[i]] : [],
    );
  const text = (key: string) => all(key)[0] ?? "";
  const valid = (values: string[], pattern: RegExp, what: string) =>
    [...new Set(values)].filter((value) => {
      if (pattern.test(value)) return true;
      notes.push(`Left out ${what} “${value}”`);
      return false;
    });
  return {
    notes,
    text,
    emails: (key: string) =>
      valid(
        all(key).flatMap((v) => v.split(/[\s,;|]+/).filter(Boolean)),
        EMAIL,
        "email",
      ),
    phones: (key: string) =>
      valid(
        all(key).flatMap((v) =>
          v
            .split(/[,;|/\n]+/)
            .map((p) => p.trim())
            .filter(Boolean),
        ),
        PHONE,
        "phone",
      ),
    url: (key: string, what: string) => {
      const url = withScheme(text(key));
      // A web address has a dot in its host; "n/a" and "none" do not.
      if (!url || (safeUrl(url) && domainOf(url).includes("."))) return url;
      notes.push(`Left out ${what} “${text(key)}”`);
      return "";
    },
    status: (statuses: Status[]) => {
      const value = valueOf(text("status"), statuses);
      const known = statuses.find((s) => lower(s.value) === lower(value));
      if (value && !known) notes.push(`Unknown status “${value}”, set to New`);
      return known?.value ?? "NEW";
    },
  };
}

/** Lets the same email or phone match however it is typed. */
const same = (key: string, value: string) =>
  key === "phones" ? value.replace(/\D/g, "") : lower(value);

/**
 * Finds earlier rows of the file about the same record. A strong key (website
 * or email) decides when both rows have one; otherwise the name does.
 */
function repeats() {
  const seen = new Map<string, number>();
  return (line: number, strong: string, name: string, existingId?: string) => {
    const known = existingId ? [`id:${existingId}`] : [];
    const look = strong
      ? [`strong:${strong}`, `bare:${name}`]
      : [`name:${name}`];
    const keep = strong
      ? [`strong:${strong}`, `name:${name}`]
      : [`name:${name}`, `bare:${name}`];
    const found = [...known, ...look].map((key) => seen.get(key)).find(Boolean);
    for (const key of [...known, ...keep])
      if (!seen.has(key)) seen.set(key, line);
    return found;
  };
}

/** The values in `input` that the existing record has nothing for yet. */
function missingFrom(
  existing: CompanyRow | ContactRow,
  input: ImportInput,
): ImportInput {
  const patch: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    if (key === "status" || key === "companyId") continue;
    const current = (existing as unknown as Record<string, unknown>)[key];
    if (Array.isArray(value)) {
      const have = (current as string[] | null) ?? [];
      const extra = value.filter(
        (v) => !have.some((h) => same(key, h) === same(key, v)),
      );
      if (extra.length) patch[key] = [...have, ...extra];
    } else if (value && !current) {
      patch[key] = value;
    }
  }
  return patch as ImportInput;
}

function resolve(
  planned: Omit<PlannedRow, "outcome" | "duplicate">,
  existing: CompanyRow | ContactRow | undefined,
  repeatOf: number | undefined,
  onDuplicate: OnDuplicate,
): PlannedRow {
  const duplicate = Boolean(existing) || repeatOf !== undefined;
  if (!duplicate || onDuplicate === "add") {
    return { ...planned, outcome: "add", duplicate };
  }
  if (repeatOf !== undefined) {
    const notes = [`Same as row ${repeatOf}`];
    return { ...planned, notes, outcome: "skip", duplicate };
  }
  const already = `Already here as ${existing!.name || "an unnamed record"}`;
  if (onDuplicate === "skip") {
    return { ...planned, notes: [already], outcome: "skip", duplicate };
  }
  const input = missingFrom(existing!, planned.input);
  const added = Object.keys(input);
  if (!added.length) {
    const notes = [`${already}, nothing new to add`];
    return { ...planned, notes, outcome: "skip", duplicate };
  }
  const fields = [...FIELDS.companies, ...FIELDS.contacts];
  const names = added.map(
    (key) => fields.find((f) => f.key === key)?.label ?? key,
  );
  return {
    ...planned,
    input,
    existingId: existing!.id,
    outcome: "fill",
    duplicate,
    notes: [
      `Adds ${names.join(", ").toLowerCase()} to ${existing!.name}`,
      ...planned.notes,
    ],
  };
}

/** Keeps the first record for each key. */
function index<T>(rows: T[], keyOf: (row: T) => string) {
  const map = new Map<string, T>();
  for (const row of rows) {
    const key = keyOf(row);
    if (key && !map.has(key)) map.set(key, row);
  }
  return map;
}

export function planCompanies(
  rows: CsvRow[],
  mapping: (string | null)[],
  companies: CompanyRow[],
  onDuplicate: OnDuplicate,
): ImportPlan {
  const { facets } = COMPANIES;
  const options = {
    industry: suggestions(companies, facets.industry, INDUSTRIES),
    tech: suggestions(companies, facets.tech, TECH_STACKS),
    country: suggestions(companies, facets.country),
    state: suggestions(companies, facets.state),
    city: suggestions(companies, facets.city),
  };
  const bySite = index(companies, (c) => siteKey(c.website));
  const byName = index(companies, (c) => lower(c.name));
  const byNameWithoutSite = index(companies, (c) =>
    siteKey(c.website) ? "" : lower(c.name),
  );
  const repeatOfRow = repeats();

  const planned = rows.map((row): PlannedRow => {
    const read = reader(row, mapping);
    const name = read.text("name");
    const input: CompanyInput = {
      name,
      website: read.url("website", "website"),
      websiteTechStack: valueOf(read.text("websiteTechStack"), options.tech),
      emails: read.emails("emails"),
      phones: read.phones("phones"),
      city: valueOf(read.text("city"), options.city),
      state: valueOf(read.text("state"), options.state),
      country: valueOf(read.text("country"), options.country),
      industry: valueOf(read.text("industry"), options.industry),
      products: read.text("products"),
      targetAudience: read.text("targetAudience"),
      description: read.text("description"),
      instagramUrl: read.url("instagramUrl", "Instagram"),
      linkedinUrl: read.url("linkedinUrl", "LinkedIn"),
      status: read.status(COMPANIES.statuses),
      customNote: read.text("customNote"),
    };
    const site = siteKey(input.website ?? null);
    const base = { row, name, detail: site, notes: read.notes, input };
    if (!name) {
      return {
        ...base,
        notes: ["No name"],
        outcome: "invalid",
        duplicate: false,
      };
    }
    const existing = site
      ? (bySite.get(site) ?? byNameWithoutSite.get(lower(name)))
      : byName.get(lower(name));
    const repeatOf = repeatOfRow(row.line, site, lower(name), existing?.id);
    return resolve(base, existing, repeatOf, onDuplicate);
  });
  return { rows: planned, newCompanies: [] };
}

export function planContacts(
  rows: CsvRow[],
  mapping: (string | null)[],
  companies: CompanyRow[],
  contacts: ContactRow[],
  onDuplicate: OnDuplicate,
  {
    companyId,
    createCompanies,
  }: {
    /** Puts every contact in this company, when the file names none. */
    companyId?: string;
    createCompanies: boolean;
  },
): ImportPlan {
  const designations = suggestions(
    contacts,
    CONTACTS.facets.designation,
    DESIGNATIONS,
  );
  const bySite = index(companies, (c) => siteKey(c.website));
  const byName = new Map<string, CompanyRow[]>();
  for (const c of companies) {
    byName.set(lower(c.name), [...(byName.get(lower(c.name)) ?? []), c]);
  }
  const personKey = (company: string, name: string) =>
    `${company}\n${lower(name)}`;
  const byEmail = index(contacts, (c) => lower(c.email));
  const byPerson = index(contacts, (c) => personKey(c.companyId, c.name ?? ""));
  const byPersonWithoutEmail = index(contacts, (c) =>
    c.email ? "" : personKey(c.companyId, c.name ?? ""),
  );
  const repeatOfRow = repeats();
  const newCompanies = new Map<string, NewCompany>();

  const planned = rows.map((row): PlannedRow => {
    const read = reader(row, mapping);
    const name =
      read.text("name") ||
      [read.text("firstName"), read.text("lastName")].filter(Boolean).join(" ");
    const emails = read.emails("email");
    const phones = read.phones("phone");
    if (emails.length > 1)
      read.notes.push(`Kept only the first email, ${emails[0]}`);
    if (phones.length > 1)
      read.notes.push(`Kept only the first phone, ${phones[0]}`);
    const input: ContactInput = {
      name,
      email: emails[0] ?? "",
      phone: phones[0] ?? "",
      designation: valueOf(read.text("designation"), designations),
      linkedinUrl: read.url("linkedinUrl", "LinkedIn"),
      status: read.status(CONTACTS.statuses),
      customNote: read.text("customNote"),
    };

    const companyName = read.text("company");
    const website = read.url("companyWebsite", "company website");
    const site = siteKey(website);
    const base = {
      row,
      name,
      detail: companyName || site,
      notes: read.notes,
      input,
    };
    const invalid = (reason: string): PlannedRow => ({
      ...base,
      notes: [reason],
      outcome: "invalid",
      duplicate: false,
    });
    if (!name) return invalid("No name");

    const namesakes = byName.get(lower(companyName)) ?? [];
    const company = companyId
      ? companies.find((c) => c.id === companyId)
      : (site && bySite.get(site)) || (companyName ? namesakes[0] : undefined);
    if (company) {
      if (!companyId && namesakes.length > 1 && !(site && bySite.has(site))) {
        return invalid(`More than one company is called ${companyName}`);
      }
      input.companyId = company.id;
      base.detail = company.name ?? "";
    } else if (!companyName) {
      return invalid(
        site ? `No company has the website ${site}` : "No company",
      );
    }
    const newKey = company ? undefined : lower(companyName);

    const person = personKey(company?.id ?? `new:${newKey}`, name);
    const existing = input.email
      ? (byEmail.get(lower(input.email)) ?? byPersonWithoutEmail.get(person))
      : byPerson.get(person);
    const repeatOf = repeatOfRow(
      row.line,
      lower(input.email),
      person,
      existing?.id,
    );

    const result = resolve(base, existing, repeatOf, onDuplicate);
    if (result.outcome !== "add" || !newKey) return result;
    if (!newCompanies.has(newKey)) {
      newCompanies.set(newKey, { key: newKey, name: companyName, website });
    } else if (website && !newCompanies.get(newKey)!.website) {
      newCompanies.get(newKey)!.website = website;
    }
    if (!createCompanies) return invalid(`No company is called ${companyName}`);
    return { ...result, newCompany: newKey };
  });
  return { rows: planned, newCompanies: [...newCompanies.values()] };
}

/* --------------------------------------------------------------- Template */

const EXAMPLES: Record<ImportKind, Record<string, string>> = {
  companies: {
    name: "Example Foods",
    website: "https://example.com",
    websiteTechStack: "Shopify",
    emails: "hello@example.com; sales@example.com",
    phones: "+91 98765 43210",
    city: "Mumbai",
    state: "Maharashtra",
    country: "India",
    industry: "Food",
    products: "Millet snacks, breakfast mixes",
    targetAudience: "Health-conscious families",
    description: "Makes ready-to-eat millet snacks for everyday meals.",
    instagramUrl: "https://instagram.com/example",
    linkedinUrl: "https://linkedin.com/company/example",
    status: labelOf("NEW"),
    customNote: "Met at a trade fair",
  },
  contacts: {
    name: "Asha Rao",
    company: "Example Foods",
    companyWebsite: "https://example.com",
    email: "asha@example.com",
    phone: "+91 98765 43210",
    designation: "Founder",
    linkedinUrl: "https://linkedin.com/in/example",
    status: labelOf("NEW"),
    customNote: "Prefers email",
  },
};

/** A small file with the right columns, to start from. */
export function templateRows(kind: ImportKind): string[][] {
  const fields = FIELDS[kind].filter((f) => f.key in EXAMPLES[kind]);
  return [fields.map((f) => f.label), fields.map((f) => EXAMPLES[kind][f.key])];
}
