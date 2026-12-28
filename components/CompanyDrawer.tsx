"use client";

import {
  AimOutlined,
  EnvironmentOutlined,
  FileTextOutlined,
  GlobalOutlined,
  InstagramOutlined,
  LinkedinOutlined,
  MailOutlined,
  PhoneOutlined,
  PlusOutlined,
  SearchOutlined,
  SendOutlined,
  ShoppingOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { Button, Tooltip } from "antd";
import Link from "next/link";
import { useState } from "react";
import { domainOf, formatDate, locationOf, safeUrl } from "@/lib/format";
import { COMPANIES, type CompanyRow, type ContactRow } from "@/lib/lists";
import { labelOf, statusOf } from "@/lib/options";
import { AddToCampaign } from "./AddToCampaign";
import { Avatar, StatusDot, StatusPicker } from "./bits";
import { ContactForm } from "./ContactForm";
import { useData } from "./DataProvider";
import {
  DetailDrawer,
  InfoRow,
  LinkRow,
  NoteEditor,
  ValueRows,
} from "./detail";
import type { DrawerProps } from "./ListView";

export function CompanyDrawer(props: DrawerProps<CompanyRow>) {
  const { companies, contacts } = useData();
  const [adding, setAdding] = useState(false);
  const [forCampaign, setForCampaign] = useState<ContactRow[] | null>(null);
  const company = companies.rows.find((c) => c.id === props.id);
  const people = contacts.rows.filter((c) => c.companyId === props.id);

  return (
    <>
      <DetailDrawer
        {...props}
        record={company}
        noun="company"
        loading={companies.loading}
      >
        {company && (
          <>
            <header className="detail-head">
              <Avatar name={company.name} size={52} />
              <div>
                <h2>{company.name || "Unnamed company"}</h2>
                <p>
                  {[
                    company.industry && labelOf(company.industry),
                    company.websiteTechStack &&
                      labelOf(company.websiteTechStack),
                  ]
                    .filter(Boolean)
                    .join(" · ") || "No industry or tech stack yet"}
                </p>
              </div>
              <StatusPicker
                status={company.status}
                statuses={COMPANIES.statuses}
                onChange={(status) => companies.update(company.id, { status })}
              />
            </header>

            <section className="detail-section">
              <h3>About</h3>
              <InfoRow icon={<FileTextOutlined />} label="Description">
                {company.description}
              </InfoRow>
              <InfoRow icon={<ShoppingOutlined />} label="What they sell">
                {company.products}
              </InfoRow>
              <InfoRow icon={<AimOutlined />} label="Target audience">
                {company.targetAudience}
              </InfoRow>
            </section>

            <section className="detail-section">
              <div className="section-head">
                <h3>People</h3>
                <div className="section-actions">
                  {people.length > 1 && (
                    <Button
                      size="small"
                      icon={<SendOutlined />}
                      onClick={() => setForCampaign(people)}
                    >
                      Add all {people.length} to campaign
                    </Button>
                  )}
                  <Button
                    size="small"
                    icon={<PlusOutlined />}
                    onClick={() => setAdding(true)}
                  >
                    Add contact
                  </Button>
                </div>
              </div>
              {people.map((c) => (
                <Person
                  key={c.id}
                  contact={c}
                  onAddToCampaign={() => setForCampaign([c])}
                />
              ))}
              {!people.length && (
                <p className="section-empty">
                  {contacts.starting
                    ? "Loading contacts"
                    : contacts.error
                      ? "Contacts could not be loaded."
                      : "No contacts at this company yet."}
                </p>
              )}
            </section>

            {company.pocStatus && (
              <section className="detail-section">
                <h3>Contact research, {formatDate(company.pocResearchedAt)}</h3>
                <InfoRow
                  icon={<SearchOutlined />}
                  label={labelOf(company.pocStatus)}
                >
                  {company.pocNote}
                </InfoRow>
                {company.pocCandidates?.map((person) => (
                  <InfoRow
                    key={person}
                    icon={<UserOutlined />}
                    label="Not saved"
                  >
                    {person}
                  </InfoRow>
                ))}
              </section>
            )}

            <section className="detail-section">
              <h3>Company contact details</h3>
              <ValueRows
                icon={<MailOutlined />}
                label="Emails"
                scheme="mailto"
                values={company.emails}
              />
              <ValueRows
                icon={<PhoneOutlined />}
                label="Phones"
                scheme="tel"
                values={company.phones}
              />
              <InfoRow icon={<EnvironmentOutlined />} label="Location">
                {locationOf(company)}
              </InfoRow>
            </section>

            <section className="detail-section">
              <h3>Online</h3>
              <LinkRow
                icon={<GlobalOutlined />}
                label="Website"
                url={company.website}
                text={domainOf(company.website)}
              />
              <LinkRow
                icon={<LinkedinOutlined />}
                label="LinkedIn"
                url={company.linkedinUrl}
              />
              <LinkRow
                icon={<InstagramOutlined />}
                label="Instagram"
                url={company.instagramUrl}
              />
            </section>

            <section className="detail-section">
              <h3>Custom note</h3>
              <NoteEditor
                key={`${company.id}:${company.customNote}`}
                note={company.customNote}
                onSave={(customNote) =>
                  companies.update(company.id, { customNote })
                }
              />
            </section>
          </>
        )}
      </DetailDrawer>
      <ContactForm
        open={adding}
        companyId={company?.id}
        onClose={() => setAdding(false)}
      />
      <AddToCampaign
        contacts={forCampaign}
        onClose={() => setForCampaign(null)}
      />
    </>
  );
}

function Person({
  contact,
  onAddToCampaign,
}: {
  contact: ContactRow;
  onAddToCampaign: () => void;
}) {
  const name = contact.name || "Unnamed contact";
  const linkedin = safeUrl(contact.linkedinUrl);
  return (
    <div className="person">
      <Link className="recent" href={`/contacts?view=${contact.id}`}>
        <Avatar name={contact.name} size={34} />
        <span className="clip">
          <b className="clip">{name}</b>
          <small className="with-dot">
            <StatusDot value={contact.status} />
            {[
              statusOf(contact.status).label,
              labelOf(contact.designation ?? ""),
            ]
              .filter(Boolean)
              .join(" · ")}
          </small>
        </span>
      </Link>
      <div className="person-actions">
        {contact.email && (
          <Tooltip title={contact.email}>
            <Button
              type="text"
              size="small"
              icon={<MailOutlined />}
              href={`mailto:${contact.email.replace(/\s/g, "")}`}
              aria-label={`Email ${name}`}
            />
          </Tooltip>
        )}
        {linkedin && (
          <Tooltip title="Open LinkedIn">
            <Button
              type="text"
              size="small"
              icon={<LinkedinOutlined />}
              href={linkedin}
              target="_blank"
              rel="noreferrer"
              aria-label={`LinkedIn profile of ${name}`}
            />
          </Tooltip>
        )}
        <Button
          size="small"
          aria-label={`Add ${name} to campaign`}
          onClick={onAddToCampaign}
        >
          Add to campaign
        </Button>
      </div>
    </div>
  );
}
