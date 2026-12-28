import { graphql } from "./graphql";

export interface Contact extends ContactResearch {
  id: string;
  companyId: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  designation: string | null;
  linkedinUrl: string | null;
  status: string | null;
  customNote: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

/** Written by the contact research in leads-be, and only shown here. */
export interface ContactResearch {
  emailStatus: string | null;
  emailSource: string | null;
  /** Pages that name the person and their role. */
  sourceUrls: string[] | null;
  /** 0 to 100. */
  confidence: number | null;
  matchStatus: string | null;
  researchAction: string | null;
  researchedAt: string | null;
}

export type ContactInput = Partial<
  Omit<Contact, keyof ContactResearch | "id" | "createdAt" | "updatedAt">
>;

export const CONTACT_FIELDS = `
  id companyId name email phone designation linkedinUrl status customNote
  emailStatus emailSource sourceUrls confidence matchStatus researchAction
  researchedAt
  createdAt updatedAt
`;

export async function createContact(input: ContactInput): Promise<Contact> {
  const data = await graphql<{ createContact: Contact }>(
    `mutation CreateContact($input: CreateContactInput) {
      createContact(input: $input) { ${CONTACT_FIELDS} }
    }`,
    { input },
  );
  return data.createContact;
}

export async function updateContact(
  id: string,
  input: ContactInput,
): Promise<Contact> {
  const data = await graphql<{ updateContact: Contact }>(
    `mutation UpdateContact($input: UpdateContactInput) {
      updateContact(input: $input) { ${CONTACT_FIELDS} }
    }`,
    { input: { id, ...input } },
  );
  return data.updateContact;
}
