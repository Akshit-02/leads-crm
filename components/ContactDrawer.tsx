"use client";

import {
  LinkedinOutlined,
  LinkOutlined,
  MailOutlined,
  PhoneOutlined,
  SafetyCertificateOutlined,
  SendOutlined,
  ShopOutlined,
} from "@ant-design/icons";
import { Button } from "antd";
import Link from "next/link";
import { useState } from "react";
import { formatDate } from "@/lib/format";
import { CONTACTS, type ContactRow } from "@/lib/lists";
import { labelOf } from "@/lib/options";
import { AddToCampaign } from "./AddToCampaign";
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
  const [adding, setAdding] = useState<ContactRow[] | null>(null);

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

          {contact.researchedAt && (
            <section className="detail-section">
              <h3>Research, {formatDate(contact.researchedAt)}</h3>
              <InfoRow icon={<SafetyCertificateOutlined />} label="Match">
                {labelOf(contact.matchStatus ?? "")}, confidence{" "}
                {contact.confidence ?? 0} of 100
              </InfoRow>
              {contact.emailStatus && (
                <InfoRow icon={<MailOutlined />} label="Email status">
                  {labelOf(contact.emailStatus)}
                </InfoRow>
              )}
              {contact.sourceUrls?.map((url) => (
                <LinkRow
                  key={url}
                  icon={<LinkOutlined />}
                  label="Source"
                  url={url}
                />
              ))}
            </section>
          )}

          <section className="detail-section">
            <div className="section-head">
              <h3>Campaigns</h3>
              <Button size="small" onClick={() => setAdding([contact])}>
                Add to campaign
              </Button>
            </div>
            {contact.campaigns.length ? (
              contact.campaigns.map((campaign) => (
                <InfoRow
                  key={campaign.id}
                  icon={<SendOutlined />}
                  label={labelOf(campaign.status ?? "")}
                >
                  <Link href={`/campaigns/${campaign.id}`}>
                    {campaign.name || "Unnamed campaign"}
                  </Link>
                </InfoRow>
              ))
            ) : (
              <p className="section-empty">Not in any campaign yet.</p>
            )}
            <AddToCampaign contacts={adding} onClose={() => setAdding(null)} />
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
