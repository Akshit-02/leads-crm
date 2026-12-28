import { graphql } from "./graphql";

/** Written by the contact research in leads-be, and only shown here. */
export interface CompanyResearch {
  pocStatus: string | null;
  pocResearchedAt: string | null;
  pocNote: string | null;
  /** People found without an email or LinkedIn profile, so not saved. */
  pocCandidates: string[] | null;
}

export interface Company extends CompanyResearch {
  id: string;
  name: string | null;
  website: string | null;
  websiteTechStack: string | null;
  emails: string[];
  phones: string[];
  city: string | null;
  state: string | null;
  country: string | null;
  industry: string | null;
  /** What the company sells. */
  products: string | null;
  targetAudience: string | null;
  description: string | null;
  instagramUrl: string | null;
  linkedinUrl: string | null;
  status: string | null;
  customNote: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export type CompanyInput = Partial<
  Omit<Company, keyof CompanyResearch | "id" | "createdAt" | "updatedAt">
>;

export const COMPANY_FIELDS = `
  id name website websiteTechStack emails phones city state country industry
  products targetAudience description
  instagramUrl linkedinUrl status customNote
  pocStatus pocResearchedAt pocNote pocCandidates createdAt updatedAt
`;

export type RawCompany = Omit<Company, "emails" | "phones"> & {
  emails: string[] | null;
  phones: string[] | null;
};

export const toCompany = (raw: RawCompany): Company => ({
  ...raw,
  emails: raw.emails ?? [],
  phones: raw.phones ?? [],
});

export async function createCompany(input: CompanyInput): Promise<Company> {
  const data = await graphql<{ createCompany: RawCompany }>(
    `mutation CreateCompany($input: CreateCompanyInput) {
      createCompany(input: $input) { ${COMPANY_FIELDS} }
    }`,
    { input },
  );
  return toCompany(data.createCompany);
}

export async function updateCompany(
  id: string,
  input: CompanyInput,
): Promise<Company> {
  const data = await graphql<{ updateCompany: RawCompany }>(
    `mutation UpdateCompany($input: UpdateCompanyInput) {
      updateCompany(input: $input) { ${COMPANY_FIELDS} }
    }`,
    { input: { id, ...input } },
  );
  return toCompany(data.updateCompany);
}
