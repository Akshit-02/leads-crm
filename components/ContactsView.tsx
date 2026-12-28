"use client";

import { LinkedinOutlined, SendOutlined } from "@ant-design/icons";
import { Button } from "antd";
import Link from "next/link";
import { useState } from "react";
import { formatDate } from "@/lib/format";
import { CONTACTS, type ContactRow } from "@/lib/lists";
import { labelOf, statusOf } from "@/lib/options";
import { AddToCampaign } from "./AddToCampaign";
import { cellText, FirstOf, NameCell, SocialLink, StatusPicker } from "./bits";
import { ContactDrawer } from "./ContactDrawer";
import { ContactForm } from "./ContactForm";
import { useData } from "./DataProvider";
import { ImportDialog } from "./ImportDialog";
import {
  byText,
  ListView,
  type ColumnContext,
  type ListColumn,
} from "./ListView";

export function ContactsView() {
  const { companies, contacts } = useData();
  const [adding, setAdding] = useState<{
    contacts: ContactRow[];
    clear: () => void;
  } | null>(null);

  const getColumns = ({
    open,
    pinned,
  }: ColumnContext): ListColumn<ContactRow>[] => [
    {
      key: "name",
      name: "Name",
      width: 240,
      fixed: pinned,
      compare: byText((c) => c.name),
      render: (_, c) => (
        <NameCell
          name={c.name || "Unnamed contact"}
          onOpen={() => open(c.id)}
        />
      ),
    },
    {
      key: "company",
      name: "Company",
      width: 200,
      compare: byText((c) => c.company?.name),
      render: (_, c) =>
        c.company ? (
          <Link
            className="clip"
            href={`/companies?view=${c.companyId}`}
            onClick={(e) => e.stopPropagation()}
          >
            {c.company.name || "Unnamed company"}
          </Link>
        ) : (
          cellText(null)
        ),
    },
    {
      key: "status",
      name: "Status",
      width: 160,
      compare: byText((c) => statusOf(c.status).label),
      render: (_, c) => (
        <StatusPicker
          status={c.status}
          statuses={CONTACTS.statuses}
          onChange={(status) => contacts.update(c.id, { status })}
        />
      ),
    },
    {
      key: "designation",
      name: "Designation",
      width: 150,
      compare: byText((c) => labelOf(c.designation ?? "")),
      render: (_, c) => cellText(c.designation),
    },
    {
      key: "email",
      name: "Email",
      width: 250,
      compare: byText((c) => c.email),
      render: (_, c) => <FirstOf values={c.email ? [c.email] : []} />,
    },
    {
      key: "phone",
      name: "Phone",
      width: 190,
      render: (_, c) => <FirstOf values={c.phone ? [c.phone] : []} />,
    },
    {
      key: "linkedin",
      name: "LinkedIn",
      width: 92,
      render: (_, c) => (
        <SocialLink
          url={c.linkedinUrl}
          label="LinkedIn"
          icon={<LinkedinOutlined />}
        />
      ),
    },
    {
      key: "campaigns",
      name: "Campaigns",
      width: 200,
      ellipsis: true,
      compare: (a, b) => a.campaigns.length - b.campaigns.length,
      render: (_, c) =>
        c.campaigns.map((x) => x.name).join(", ") || cellText(null),
    },
    {
      key: "note",
      name: "Note",
      width: 220,
      ellipsis: true,
      render: (_, c) => c.customNote || cellText(null),
    },
    {
      key: "createdAt",
      name: "Added",
      width: 124,
      compare: byText((c) => c.createdAt),
      render: (_, c) => formatDate(c.createdAt),
    },
  ];

  return (
    <>
      <ListView
        title="Contacts"
        schema={CONTACTS}
        all={contacts.rows}
        loading={contacts.loading}
        error={contacts.error}
        notice={
          companies.error &&
          `Company names could not be loaded. ${companies.error}`
        }
        stores={[contacts, companies]}
        onStatusChange={(id, status) => contacts.update(id, { status })}
        getColumns={getColumns}
        renderBulk={(selected, clear) => (
          <Button
            size="small"
            type="primary"
            icon={<SendOutlined />}
            onClick={() => setAdding({ contacts: selected, clear })}
          >
            Add to campaign
          </Button>
        )}
        renderDrawer={(props) => <ContactDrawer {...props} />}
        renderImport={(props) => <ImportDialog {...props} kind="contacts" />}
        renderForm={(props) => <ContactForm {...props} />}
      />
      <AddToCampaign
        contacts={adding?.contacts ?? null}
        onClose={() => setAdding(null)}
        onAdded={adding?.clear}
      />
    </>
  );
}
