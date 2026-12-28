import { graphql } from "./graphql";
import type { CampaignRow, ContactRow } from "./lists";
import { DO_NOT_CONTACT } from "./options";
import { EMAIL } from "./values";

export interface Campaign {
  id: string;
  name: string | null;
  description: string | null;
  /** How to write the first email. */
  pitchGuidelines: string | null;
  /** How to write the emails after it. */
  followUpGuidelines: string | null;
  status: string | null;
  senderEmailIds: string[] | null;
  /** YYYY-MM-DD. */
  startDate: string | null;
  /** Emails per day, over all senders together. */
  dailyLimit: number | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export type CampaignInput = Partial<
  Omit<Campaign, "id" | "createdAt" | "updatedAt">
>;

/** One contact in one campaign. */
export interface CampaignContact {
  id: string;
  campaignId: string;
  contactId: string;
  companyId: string | null;
  status: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export const CAMPAIGN_FIELDS = `
  id name description pitchGuidelines followUpGuidelines status
  senderEmailIds startDate dailyLimit
  createdAt updatedAt
`;
export const CAMPAIGN_CONTACT_FIELDS = `
  id campaignId contactId companyId status createdAt updatedAt
`;

/** The most contacts the server takes in one call. */
const BATCH = 500;

export async function createCampaign(input: CampaignInput): Promise<Campaign> {
  const data = await graphql<{ createCampaign: Campaign }>(
    `mutation CreateCampaign($input: CreateCampaignInput) {
      createCampaign(input: $input) { ${CAMPAIGN_FIELDS} }
    }`,
    { input },
  );
  return data.createCampaign;
}

export async function updateCampaign(
  id: string,
  input: CampaignInput,
): Promise<Campaign> {
  const data = await graphql<{ updateCampaign: Campaign }>(
    `mutation UpdateCampaign($input: UpdateCampaignInput) {
      updateCampaign(input: $input) { ${CAMPAIGN_FIELDS} }
    }`,
    { input: { id, ...input } },
  );
  return data.updateCampaign;
}

export async function updateCampaignContact(
  id: string,
  input: { status: string },
): Promise<CampaignContact> {
  const data = await graphql<{ updateCampaignContact: CampaignContact }>(
    `mutation UpdateCampaignContact($input: UpdateCampaignContactInput) {
      updateCampaignContact(input: $input) { ${CAMPAIGN_CONTACT_FIELDS} }
    }`,
    { input: { id, ...input } },
  );
  return data.updateCampaignContact;
}

/**
 * Saves the items in batches, a few at a time. When one fails, no more are
 * started, and the error is thrown once those under way have ended.
 */
async function inBatches<T>(items: T[], save: (batch: T[]) => Promise<void>) {
  let next = 0;
  let failure: unknown = null;
  const worker = async () => {
    while (next < items.length && !failure) {
      const batch = items.slice(next, next + BATCH);
      next += BATCH;
      try {
        await save(batch);
      } catch (e) {
        failure = e;
      }
    }
  };
  await Promise.all(Array.from({ length: 4 }, worker));
  if (failure) throw failure;
}

/** Reports each batch once it is saved. */
export const addToCampaign = (
  campaignId: string,
  contacts: { id: string; companyId: string }[],
  onSaved: (saved: CampaignContact[]) => void,
) =>
  inBatches(contacts, async (batch) => {
    const data = await graphql<{ addContactsToCampaign: CampaignContact[] }>(
      `mutation AddContactsToCampaign($input: AddContactsToCampaignInput!) {
        addContactsToCampaign(input: $input) { ${CAMPAIGN_CONTACT_FIELDS} }
      }`,
      {
        input: {
          campaignId,
          contacts: batch.map((c) => ({
            contactId: c.id,
            companyId: c.companyId,
          })),
        },
      },
    );
    onSaved(data.addContactsToCampaign);
  });

/** Reports each batch once it is gone. */
export const removeFromCampaign = (
  campaignId: string,
  members: CampaignContact[],
  onRemoved: (ids: string[]) => void,
) =>
  inBatches(members, async (batch) => {
    await graphql(
      `
        mutation RemoveContactsFromCampaign(
          $input: RemoveContactsFromCampaignInput!
        ) {
          removeContactsFromCampaign(input: $input) {
            success
          }
        }
      `,
      { input: { campaignId, contactIds: batch.map((m) => m.contactId) } },
    );
    onRemoved(batch.map((m) => m.id));
  });

/** Why a campaign cannot be given this status now, if it cannot. */
export function statusProblem(campaign: CampaignRow, status: string) {
  if (status !== "ACTIVE") return null;
  if (!campaign.senders.length) return "Assign a sender email first.";
  if (!campaign.contactCount) return "Add contacts first.";
  return null;
}

/** No campaign should email these people again. */
const OPTED_OUT = ["NOT_INTERESTED", "BOUNCED"];

const SKIPPED = {
  inCampaign: "already in this campaign",
  doNotContact: "at a company marked do not contact",
  noEmail: "without a usable email",
  optedOut: "not interested or bounced before",
  sameEmail: "sharing an email with someone in this campaign",
};

export interface AddPlan {
  add: ContactRow[];
  /** One line for each reason that contacts are left out. */
  skipped: string[];
}

/** Splits contacts into those to add to a campaign and those to leave out. */
export function planAdding(
  chosen: ContactRow[],
  campaignId: string | null,
  all: ContactRow[],
  members: CampaignContact[],
): AddPlan {
  const inCampaign = new Set<string>();
  const optedOut = new Set<string>();
  for (const m of members) {
    if (m.campaignId === campaignId) inCampaign.add(m.contactId);
    if (OPTED_OUT.includes(m.status ?? "")) optedOut.add(m.contactId);
  }
  const emailOf = (c: ContactRow) => c.email?.trim().toLowerCase() ?? "";
  const emails = new Set<string>();
  const optedOutEmails = new Set<string>();
  for (const c of all) {
    if (inCampaign.has(c.id)) emails.add(emailOf(c));
    if (optedOut.has(c.id) || c.status === "NOT_INTERESTED")
      optedOutEmails.add(emailOf(c));
  }

  const reasonFor = (c: ContactRow): keyof typeof SKIPPED | null => {
    const email = emailOf(c);
    if (inCampaign.has(c.id)) return "inCampaign";
    if (c.company?.status === DO_NOT_CONTACT) return "doNotContact";
    if (!EMAIL.test(email) || c.emailStatus === "INVALID") return "noEmail";
    if (optedOutEmails.has(email)) return "optedOut";
    if (emails.has(email)) return "sameEmail";
    return null;
  };

  const add: ContactRow[] = [];
  const counts = new Map<keyof typeof SKIPPED, number>();
  for (const contact of chosen) {
    const reason = reasonFor(contact);
    if (reason) {
      counts.set(reason, (counts.get(reason) ?? 0) + 1);
    } else {
      add.push(contact);
      emails.add(emailOf(contact));
    }
  }
  return {
    add,
    skipped: [...counts].map(
      ([reason, count]) => `${count.toLocaleString()} ${SKIPPED[reason]}`,
    ),
  };
}
