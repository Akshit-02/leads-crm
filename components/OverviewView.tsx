"use client";

import {
  ClockCircleOutlined,
  CodeOutlined,
  EnvironmentOutlined,
  FileSearchOutlined,
  FlagOutlined,
  GlobalOutlined,
  IdcardOutlined,
  MailOutlined,
  RiseOutlined,
  SearchOutlined,
  ShopOutlined,
  TagsOutlined,
  TeamOutlined,
  UserAddOutlined,
} from "@ant-design/icons";
import { Tooltip } from "antd";
import dayjs from "dayjs";
import Link from "next/link";
import {
  countFacet,
  listHref,
  localDay,
  NOT_SET,
  type Filters,
  type ListSchema,
  type Row,
} from "@/lib/filters";
import { domainOf, formatDate } from "@/lib/format";
import {
  COMPANIES,
  CONTACTS,
  type CompanyRow,
  type ContactRow,
} from "@/lib/lists";
import { POC_STATUSES, statusOf } from "@/lib/options";
import { Avatar, LoadError, StatusDot } from "./bits";
import { CountUp } from "./CountUp";
import { useData } from "./DataProvider";
import { RefreshButton } from "./RefreshButton";

const companiesHref = (filters: Partial<Filters>) =>
  listHref(COMPANIES.path, filters);

const tone = (color: string) => ({ "--c": color }) as React.CSSProperties;

function Stat({
  label,
  value,
  href,
  icon,
  color,
}: {
  label: string;
  value: number;
  href: string;
  icon: React.ReactNode;
  color: string;
}) {
  return (
    <Link className="stat" href={href} style={tone(color)}>
      <span className="stat-icon">{icon}</span>
      <span>
        <span className="stat-label">{label}</span>
        <strong>
          <CountUp value={value} />
        </strong>
      </span>
    </Link>
  );
}

function CardTitle({
  icon,
  children,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <h2>
      <span className="card-icon">{icon}</span>
      {children}
    </h2>
  );
}

function BarRow({
  label,
  value,
  max,
  href,
  hint,
  color,
}: {
  label: React.ReactNode;
  value: number;
  max: number;
  href: string;
  hint: string;
  color?: string;
}) {
  return (
    <Tooltip title={hint}>
      <Link
        className="bar-row"
        href={href}
        style={color ? tone(color) : undefined}
      >
        <span className="bar-label">{label}</span>
        <span className="bar-track">
          <span
            className="bar"
            style={{ width: `${max ? (value / max) * 100 : 0}%` }}
          />
        </span>
        <span className="bar-value">{value}</span>
      </Link>
    </Tooltip>
  );
}

const TOP = 7;

function Breakdown<T extends Row>({
  schema,
  facet,
  rows,
  icon,
  color,
}: {
  schema: ListSchema<T>;
  facet: string;
  rows: T[];
  icon: React.ReactNode;
  color: string;
}) {
  const counts = countFacet(rows, schema.facets[facet]);
  const shown = counts.slice(0, TOP);
  const max = Math.max(...counts.map((c) => c.count), 0);
  return (
    <section className="card" style={tone(color)}>
      <CardTitle icon={icon}>{schema.facets[facet].label}</CardTitle>
      {shown.map((c) => (
        <BarRow
          key={c.value}
          color={facet === "status" ? statusOf(c.value).color : undefined}
          label={
            facet === "status" ? (
              <>
                <StatusDot value={c.value} /> {c.label}
              </>
            ) : (
              c.label
            )
          }
          value={c.count}
          max={max}
          href={listHref(schema.path, { facets: { [facet]: [c.value] } })}
          hint={`${c.label}: ${Math.round((c.count / rows.length) * 100)}% of ${schema.nouns[0]}`}
        />
      ))}
      {counts.length > TOP && (
        <p className="card-foot">
          {counts.length - TOP} more in the {schema.nouns[0]} filter
        </p>
      )}
    </section>
  );
}

function MissingDetails<T extends Row>({
  schema,
  rows,
}: {
  schema: ListSchema<T>;
  rows: T[];
}) {
  return (
    <section className="card" style={tone("#e0743a")}>
      <CardTitle icon={<FileSearchOutlined />}>Missing details</CardTitle>
      {Object.entries(schema.presence).map(([key, { label, filled }]) => {
        const missing = rows.filter((row) => !filled(row)).length;
        return (
          <BarRow
            key={key}
            label={label}
            value={missing}
            max={rows.length}
            href={listHref(schema.path, { missing: [key] })}
            hint={`${missing} of ${rows.length} ${schema.nouns[0]} are missing this`}
          />
        );
      })}
    </section>
  );
}

/** A round axis maximum that splits evenly in two. */
function niceMax(value: number) {
  const step = 10 ** Math.floor(Math.log10(Math.max(value, 1)));
  return (
    [2, 4, 6, 8, 10, 20].map((n) => n * step).find((n) => n >= value) ?? value
  );
}

function AddedByMonth({ companies }: { companies: CompanyRow[] }) {
  const start = dayjs().startOf("month").subtract(11, "month");
  const months = Array.from({ length: 12 }, (_, i) => start.add(i, "month"));
  const counts = new Map<string, number>();
  for (const c of companies) {
    const month = localDay(c.createdAt).slice(0, 7);
    counts.set(month, (counts.get(month) ?? 0) + 1);
  }
  const values = months.map((m) => counts.get(m.format("YYYY-MM")) ?? 0);
  const max = niceMax(Math.max(...values));

  return (
    <section className="card wide">
      <CardTitle icon={<RiseOutlined />}>
        Companies added, last 12 months
      </CardTitle>
      <div className="columns">
        <div className="columns-axis" aria-hidden>
          <span>{max}</span>
          <span>{max / 2}</span>
          <span>0</span>
        </div>
        <div className="columns-plot">
          {months.map((month, i) => (
            <Tooltip
              key={month.format("YYYY-MM")}
              title={`${month.format("MMMM YYYY")}: ${values[i]} added`}
            >
              <Link
                style={{ "--i": i } as React.CSSProperties}
                className="column"
                aria-label={`${month.format("MMMM YYYY")}: ${values[i]} added`}
                href={companiesHref({
                  from: month.format("YYYY-MM-DD"),
                  to: month.endOf("month").format("YYYY-MM-DD"),
                })}
              >
                <span className="column-area">
                  <span
                    className="column-bar"
                    style={{ height: `${(values[i] / max) * 100}%` }}
                  />
                </span>
                <span className="column-label">{month.format("MMM")}</span>
              </Link>
            </Tooltip>
          ))}
        </div>
      </div>
    </section>
  );
}

const UK = "United Kingdom";

/** Progress of the search for decision-makers at UK companies. */
function ContactResearch({
  companies,
  contacts,
}: {
  companies: CompanyRow[];
  contacts: ContactRow[];
}) {
  const uk = companies.filter((c) => c.country === UK);
  const inserted = contacts.filter((c) => c.researchAction === "INSERTED");
  const enriched = contacts.filter((c) => c.researchAction === "ENRICHED");
  const pending = uk.filter((c) => !c.pocStatus).length;
  const unsaved = uk.reduce((n, c) => n + (c.pocCandidates?.length ?? 0), 0);
  const people = inserted.length + enriched.length + unsaved;

  const ukHref = (research?: string) =>
    companiesHref({
      facets: { country: [UK], ...(research && { research: [research] }) },
    });
  const contactsHref = (filters: Partial<Filters> = {}) =>
    listHref(CONTACTS.path, { facets: { research: ["INSERTED"] }, ...filters });

  return (
    <>
      <h2 className="group-title">UK contact research</h2>
      <div className="stats">
        <Stat
          icon={<ShopOutlined />}
          color="#2f5bea"
          label="UK companies"
          value={uk.length}
          href={ukHref()}
        />
        <Stat
          icon={<SearchOutlined />}
          color="#0f9272"
          label="Researched"
          value={uk.length - pending}
          href={companiesHref({
            facets: {
              country: [UK],
              research: POC_STATUSES.map((o) => o.value),
            },
          })}
        />
        <Stat
          icon={<ClockCircleOutlined />}
          color="#e0743a"
          label="Waiting for research"
          value={pending}
          href={ukHref(NOT_SET)}
        />
        <Stat
          icon={<UserAddOutlined />}
          color="#7c5ce0"
          label="Contacts added"
          value={inserted.length}
          href={contactsHref()}
        />
      </div>
      <div className="cards" style={{ marginTop: 16 }}>
        <section className="card" style={tone("#2f5bea")}>
          <CardTitle icon={<SearchOutlined />}>Companies researched</CardTitle>
          {POC_STATUSES.map(({ value, label }) => {
            const count = uk.filter((c) => c.pocStatus === value).length;
            return (
              <BarRow
                key={value}
                label={label}
                value={count}
                max={uk.length - pending}
                href={ukHref(value)}
                hint={`${label}: ${count} of ${uk.length - pending} researched`}
              />
            );
          })}
        </section>
        <section className="card" style={tone("#7c5ce0")}>
          <CardTitle icon={<TeamOutlined />}>People found</CardTitle>
          <BarRow
            label="Contacts added"
            value={inserted.length}
            max={people}
            href={contactsHref()}
            hint="New contacts with an email or LinkedIn profile"
          />
          <BarRow
            label="Completed"
            value={enriched.length}
            max={people}
            href={contactsHref({ facets: { research: ["ENRICHED"] } })}
            hint="Existing contacts that had blank fields filled in"
          />
          <BarRow
            label="Named only"
            value={unsaved}
            max={people}
            href={ukHref("NONE_FOUND")}
            hint="No email or LinkedIn profile, so not saved as contacts"
          />
          <p className="card-foot">{people} people found in total</p>
        </section>
        <section className="card" style={tone("#0f9272")}>
          <CardTitle icon={<MailOutlined />}>Added contacts have</CardTitle>
          {(
            [
              ["Email only", ["email"], ["linkedinUrl"]],
              ["LinkedIn only", ["linkedinUrl"], ["email"]],
              ["Both", ["email", "linkedinUrl"], []],
            ] as [string, string[], string[]][]
          ).map(([label, has, missing]) => {
            const { presence } = CONTACTS;
            const count = inserted.filter(
              (c) =>
                has.every((key) => presence[key].filled(c)) &&
                !missing.some((key) => presence[key].filled(c)),
            ).length;
            return (
              <BarRow
                key={label}
                label={label}
                value={count}
                max={inserted.length}
                href={contactsHref({ has, missing })}
                hint={`${count} of ${inserted.length} added contacts`}
              />
            );
          })}
        </section>
      </div>
    </>
  );
}

export function OverviewView() {
  const data = useData();
  const companies = data.companies.rows;
  const contacts = data.contacts.rows;

  const failed = !companies.length
    ? data.companies
    : !contacts.length
      ? data.contacts
      : null;
  if (failed?.error) {
    return (
      <LoadError
        what={failed === data.companies ? "Companies" : "Contacts"}
        error={failed.error}
        loading={failed.loading}
        onRetry={() => void failed.refresh()}
      />
    );
  }

  const from = dayjs().subtract(29, "day").format("YYYY-MM-DD");

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Overview</h1>
          <p>Select any figure to see the records behind it.</p>
        </div>
        <div className="page-actions">
          <RefreshButton stores={[data.companies, data.contacts]} />
        </div>
      </header>

      {data.companies.starting || data.contacts.starting ? (
        <div className="overview-skeleton" aria-hidden>
          {Array.from({ length: 7 }, (_, i) => (
            <i key={i} />
          ))}
        </div>
      ) : (
        <>
          <div className="stats">
            <Stat
              icon={<ShopOutlined />}
              color="#2f5bea"
              label="Companies"
              value={companies.length}
              href={COMPANIES.path}
            />
            <Stat
              icon={<RiseOutlined />}
              color="#e0743a"
              label="Added in 30 days"
              value={
                companies.filter((c) => localDay(c.createdAt) >= from).length
              }
              href={companiesHref({ from })}
            />
            <Stat
              icon={<TeamOutlined />}
              color="#7c5ce0"
              label="Contacts"
              value={contacts.length}
              href={CONTACTS.path}
            />
            <Stat
              icon={<MailOutlined />}
              color="#0f9272"
              label="Contacts with an email"
              value={contacts.filter((c) => c.email).length}
              href={listHref(CONTACTS.path, { has: ["email"] })}
            />
          </div>

          <h2 className="group-title">Companies</h2>
          <div className="cards">
            <AddedByMonth companies={companies} />
            <MissingDetails schema={COMPANIES} rows={companies} />
            <Breakdown
              schema={COMPANIES}
              facet="status"
              icon={<FlagOutlined />}
              color="#2f5bea"
              rows={companies}
            />
            <Breakdown
              schema={COMPANIES}
              facet="industry"
              icon={<TagsOutlined />}
              color="#7c5ce0"
              rows={companies}
            />
            <Breakdown
              schema={COMPANIES}
              facet="tech"
              icon={<CodeOutlined />}
              color="#0f9272"
              rows={companies}
            />
            <Breakdown
              schema={COMPANIES}
              facet="country"
              icon={<GlobalOutlined />}
              color="#1789b5"
              rows={companies}
            />
            <Breakdown
              schema={COMPANIES}
              facet="city"
              icon={<EnvironmentOutlined />}
              color="#d14d85"
              rows={companies}
            />
            <section className="card">
              <CardTitle icon={<ClockCircleOutlined />}>
                Recently added
              </CardTitle>
              {companies.slice(0, 5).map((c) => (
                <Link
                  key={c.id}
                  className="recent"
                  href={`/companies?view=${c.id}`}
                >
                  <Avatar name={c.name} size={30} />
                  <span className="clip">
                    <b>{c.name || "Unnamed company"}</b>
                    <small>{domainOf(c.website)}</small>
                  </span>
                  <time>{formatDate(c.createdAt)}</time>
                </Link>
              ))}
            </section>
          </div>

          <ContactResearch companies={companies} contacts={contacts} />

          <h2 className="group-title">Contacts</h2>
          <div className="cards">
            <Breakdown
              schema={CONTACTS}
              facet="status"
              icon={<FlagOutlined />}
              color="#2f5bea"
              rows={contacts}
            />
            <Breakdown
              schema={CONTACTS}
              facet="designation"
              icon={<IdcardOutlined />}
              color="#7c5ce0"
              rows={contacts}
            />
            <MissingDetails schema={CONTACTS} rows={contacts} />
          </div>
        </>
      )}
    </div>
  );
}
