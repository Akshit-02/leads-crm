"use client";

import {
  InstagramOutlined,
  LinkedinOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import Link from "next/link";
import { listHref } from "@/lib/filters";
import { domainOf, formatDate, locationOf, safeUrl } from "@/lib/format";
import { COMPANIES, type CompanyRow } from "@/lib/lists";
import { labelOf, statusOf } from "@/lib/options";
import { cellText, FirstOf, NameCell, SocialLink, StatusPicker } from "./bits";
import { CompanyDrawer } from "./CompanyDrawer";
import { CompanyForm } from "./CompanyForm";
import { useData } from "./DataProvider";
import { ImportDialog } from "./ImportDialog";
import {
  byText,
  ListView,
  type ColumnContext,
  type ListColumn,
} from "./ListView";

export function CompaniesView() {
  const { companies, contacts } = useData();

  const getColumns = ({
    open,
    pinned,
  }: ColumnContext): ListColumn<CompanyRow>[] => [
    {
      key: "name",
      name: "Company",
      width: 250,
      fixed: pinned,
      compare: byText((c) => c.name),
      render: (_, c) => (
        <NameCell name={c.name || "Unnamed company"} onOpen={() => open(c.id)}>
          {safeUrl(c.website) && (
            <a
              className="cell-sub clip"
              href={safeUrl(c.website)}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => e.stopPropagation()}
            >
              {domainOf(c.website)}
            </a>
          )}
        </NameCell>
      ),
    },
    {
      key: "status",
      name: "Status",
      width: 150,
      compare: byText((c) => statusOf(c.status).label),
      render: (_, c) => (
        <StatusPicker
          status={c.status}
          statuses={COMPANIES.statuses}
          onChange={(status) => companies.update(c.id, { status })}
        />
      ),
    },
    {
      key: "contacts",
      name: "Contacts",
      width: 116,
      compare: (a, b) => a.contactCount - b.contactCount,
      render: (_, c) =>
        c.contactCount ? (
          <Link
            className="count-link"
            href={listHref("/contacts", { facets: { company: [c.id] } })}
            aria-label={`Contacts at ${c.name}: ${c.contactCount}`}
            onClick={(e) => e.stopPropagation()}
          >
            <TeamOutlined /> {c.contactCount}
          </Link>
        ) : (
          cellText(null)
        ),
    },
    {
      key: "industry",
      name: "Industry",
      width: 140,
      compare: byText((c) => labelOf(c.industry ?? "")),
      render: (_, c) => cellText(c.industry),
    },
    {
      key: "products",
      name: "What they sell",
      width: 220,
      ellipsis: true,
      render: (_, c) => c.products || cellText(null),
    },
    {
      key: "targetAudience",
      name: "Target audience",
      width: 200,
      ellipsis: true,
      render: (_, c) => c.targetAudience || cellText(null),
    },
    {
      key: "tech",
      name: "Tech stack",
      width: 130,
      compare: byText((c) => labelOf(c.websiteTechStack ?? "")),
      render: (_, c) => cellText(c.websiteTechStack),
    },
    {
      key: "emails",
      name: "Emails",
      width: 230,
      render: (_, c) => <FirstOf values={c.emails} />,
    },
    {
      key: "phones",
      name: "Phones",
      width: 200,
      render: (_, c) => <FirstOf values={c.phones} />,
    },
    {
      key: "location",
      name: "Location",
      width: 190,
      ellipsis: true,
      compare: byText(locationOf),
      render: (_, c) => cellText(locationOf(c)),
    },
    {
      key: "social",
      name: "Social",
      width: 96,
      render: (_, c) => (
        <span className="socials">
          <SocialLink
            url={c.linkedinUrl}
            label="LinkedIn"
            icon={<LinkedinOutlined />}
          />
          <SocialLink
            url={c.instagramUrl}
            label="Instagram"
            icon={<InstagramOutlined />}
          />
        </span>
      ),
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
    <ListView
      title="Companies"
      schema={COMPANIES}
      all={companies.rows}
      loading={companies.loading}
      error={companies.error}
      notice={
        contacts.error &&
        `Contacts could not be loaded, so contact counts may be wrong. ${contacts.error}`
      }
      onReload={() => {
        void companies.reload();
        void contacts.reload();
      }}
      onStatusChange={(id, status) => companies.update(id, { status })}
      getColumns={getColumns}
      renderDrawer={(props) => <CompanyDrawer {...props} />}
      renderImport={(props) => <ImportDialog {...props} kind="companies" />}
      renderForm={(props) => <CompanyForm {...props} />}
    />
  );
}
