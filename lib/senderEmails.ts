import { graphql } from "./graphql";

/** Someone that outreach emails can be sent from. */
export interface SenderEmail {
  id: string;
  name: string | null;
  email: string | null;
  designation: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface SenderEmailInput {
  name: string;
  email: string;
  designation: string;
}

export const SENDER_FIELDS = "id name email designation createdAt updatedAt";

export async function createSenderEmail(
  input: SenderEmailInput,
): Promise<SenderEmail> {
  const data = await graphql<{ createSenderEmail: SenderEmail }>(
    `mutation CreateSenderEmail($input: CreateSenderEmailInput) {
      createSenderEmail(input: $input) { ${SENDER_FIELDS} }
    }`,
    { input },
  );
  return data.createSenderEmail;
}

export async function updateSenderEmail(
  id: string,
  input: SenderEmailInput,
): Promise<SenderEmail> {
  const data = await graphql<{ updateSenderEmail: SenderEmail }>(
    `mutation UpdateSenderEmail($input: UpdateSenderEmailInput) {
      updateSenderEmail(input: $input) { ${SENDER_FIELDS} }
    }`,
    { input: { id, ...input } },
  );
  return data.updateSenderEmail;
}
