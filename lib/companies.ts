import { graphql } from "./graphql";

export interface Company {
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
  Omit<Company, "id" | "createdAt" | "updatedAt">
>;

const FIELDS = `
  id name website websiteTechStack emails phones city state country industry
  products targetAudience description
  instagramUrl linkedinUrl status customNote createdAt updatedAt
`;

type RawCompany = Omit<Company, "emails" | "phones"> & {
  emails: string[] | null;
  phones: string[] | null;
};

const toCompany = (raw: RawCompany): Company => ({
  ...raw,
  emails: raw.emails ?? [],
  phones: raw.phones ?? [],
});

export async function listCompanies(): Promise<Company[]> {
  const companies: Company[] = [];
  let nextToken: string | null = null;
  do {
    const data: {
      listCompanies: { items: RawCompany[]; nextToken: string | null };
    } = await graphql(
      `query ListCompanies($limit: Int, $nextToken: String) {
        listCompanies(limit: $limit, nextToken: $nextToken) {
          items { ${FIELDS} }
          nextToken
        }
      }`,
      { limit: 500, nextToken },
    );
    companies.push(...data.listCompanies.items.map(toCompany));
    nextToken = data.listCompanies.nextToken;
  } while (nextToken);
  return companies;
}

export async function createCompany(input: CompanyInput): Promise<Company> {
  const data = await graphql<{ createCompany: RawCompany }>(
    `mutation CreateCompany($input: CreateCompanyInput) {
      createCompany(input: $input) { ${FIELDS} }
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
      updateCompany(input: $input) { ${FIELDS} }
    }`,
    { input: { id, ...input } },
  );
  return toCompany(data.updateCompany);
}
