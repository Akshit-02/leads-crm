import { graphql } from "./graphql";

export interface Contact {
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

export type ContactInput = Partial<
  Omit<Contact, "id" | "createdAt" | "updatedAt">
>;

const FIELDS = `
  id companyId name email phone designation linkedinUrl status customNote
  createdAt updatedAt
`;

/** All contacts, newest first. */
export async function listContacts(): Promise<Contact[]> {
  const contacts: Contact[] = [];
  let nextToken: string | null = null;
  do {
    const data: {
      listContacts: { items: Contact[]; nextToken: string | null };
    } = await graphql(
      `query ListContacts($limit: Int, $nextToken: String) {
        listContacts(limit: $limit, nextToken: $nextToken) {
          items { ${FIELDS} }
          nextToken
        }
      }`,
      { limit: 500, nextToken },
    );
    contacts.push(...data.listContacts.items);
    nextToken = data.listContacts.nextToken;
  } while (nextToken);
  return contacts.sort((a, b) =>
    (b.createdAt ?? "").localeCompare(a.createdAt ?? ""),
  );
}

export async function createContact(input: ContactInput): Promise<Contact> {
  const data = await graphql<{ createContact: Contact }>(
    `mutation CreateContact($input: CreateContactInput) {
      createContact(input: $input) { ${FIELDS} }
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
      updateContact(input: $input) { ${FIELDS} }
    }`,
    { input: { id, ...input } },
  );
  return data.updateContact;
}
