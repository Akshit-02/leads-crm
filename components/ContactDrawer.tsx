"use client";

import {
  LinkedinOutlined,
  MailOutlined,
  PhoneOutlined,
  ShopOutlined,
} from "@ant-design/icons";
import Link from "next/link";
import { CONTACTS, type ContactRow } from "@/lib/lists";
import { labelOf } from "@/lib/options";
import { Avatar, StatusPicker } from "./bits";
import { useData } from "./DataProvider";
import {
  DetailDrawer,
  InfoRow,
  LinkRow,
  NoteEditor,
  ValueRows,
} from "./detail";
import type { DrawerProps } from "./ListView";

export function ContactDrawer(props: DrawerProps<ContactRow>) {
  const { contacts } = useData();
  const contact = contacts.rows.find((c) => c.id === props.id);

  return (
    <DetailDrawer
      {...props}
      record={contact}
      noun="contact"
      loading={contacts.loading}
    >
      {contact && (
        <>
          <header className="detail-head">
            <Avatar name={contact.name} size={52} />
            <div>
              <h2>{contact.name || "Unnamed contact"}</h2>
              <p>
                {contact.designation
                  ? labelOf(contact.designation)
                  : "No designation yet"}
              </p>
            </div>
            <StatusPicker
              status={contact.status}
              statuses={CONTACTS.statuses}
              onChange={(status) => contacts.update(contact.id, { status })}
            />
          </header>

          <section className="detail-section">
            <h3>Details</h3>
            <InfoRow icon={<ShopOutlined />} label="Company">
              {contact.company && (
                <Link href={`/companies?view=${contact.companyId}`}>
                  {contact.company.name || "Unnamed company"}
                </Link>
              )}
            </InfoRow>
            <ValueRows
              icon={<MailOutlined />}
              label="Email"
              scheme="mailto"
              values={contact.email ? [contact.email] : []}
            />
            <ValueRows
              icon={<PhoneOutlined />}
              label="Phone"
              scheme="tel"
              values={contact.phone ? [contact.phone] : []}
            />
            <LinkRow
              icon={<LinkedinOutlined />}
              label="LinkedIn"
              url={contact.linkedinUrl}
            />
          </section>

          <section className="detail-section">
            <h3>Custom note</h3>
            <NoteEditor
              key={`${contact.id}:${contact.customNote}`}
              note={contact.customNote}
              onSave={(customNote) =>
                contacts.update(contact.id, { customNote })
              }
            />
          </section>
        </>
      )}
    </DetailDrawer>
  );
}
