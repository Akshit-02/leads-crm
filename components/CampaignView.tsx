"use client";

import {
  CalendarOutlined,
  DashboardOutlined,
  EditOutlined,
  LeftOutlined,
  MailOutlined,
} from "@ant-design/icons";
import { App, Button, Collapse, Empty, Skeleton } from "antd";
import Link from "next/link";
import { useMemo, useState } from "react";
import { formatDate } from "@/lib/format";
import {
  campaignContacts,
  type CampaignContactRow,
  type CampaignRow,
} from "@/lib/lists";
import { labelOf, statusOf } from "@/lib/options";
import {
  cellText,
  FirstOf,
  LoadError,
  NameCell,
  StatusDot,
  StatusPicker,
} from "./bits";
import { CampaignSteps, contactsText } from "./campaign";
import { CampaignForm } from "./CampaignForm";
import { ContactPicker } from "./ContactPicker";
import { useData } from "./DataProvider";
import {
  byText,
  ListView,
  type ColumnContext,
  type ListColumn,
} from "./ListView";

export function CampaignView({ id }: { id: string }) {
  const { campaigns } = useData();
  const campaign = campaigns.rows.find((c) => c.id === id);

  if (campaign) return <Loaded campaign={campaign} />;
  if (campaigns.starting) {
    return (
      <div className="page">
        <Skeleton active paragraph={{ rows: 8 }} />
      </div>
    );
  }
  if (campaigns.error) {
    return (
      <LoadError
        what="This campaign"
        error={campaigns.error}
        loading={campaigns.loading}
        onRetry={() => void campaigns.refresh()}
      />
    );
  }
  return (
    <Empty className="page" description="This campaign could not be found.">
      <Link href="/campaigns">See all campaigns</Link>
    </Empty>
  );
}

function Loaded({ campaign }: { campaign: CampaignRow }) {
  const { campaigns, contacts, members, senders } = useData();
  const { message, modal } = App.useApp();
  const [editing, setEditing] = useState(false);
  const schema = useMemo(() => campaignContacts(campaign.id), [campaign.id]);

  const rows = useMemo(() => {
    const byId = new Map(contacts.rows.map((c) => [c.id, c]));
    return members.rows
      .filter((m) => m.campaignId === campaign.id)
      .map((m): CampaignContactRow => {
        const contact = byId.get(m.contactId);
        return { ...m, contact, name: contact?.name ?? null };
      });
  }, [members.rows, contacts.rows, campaign.id]);

  const remove = (selected: CampaignContactRow[], clear: () => void) => {
    const contacted = selected.filter((m) => m.status !== "PENDING").length;
    modal.confirm({
      title: `Remove ${contactsText(selected.length)} from this campaign?`,
      content: contacted
        ? `${contacted.toLocaleString()} of them were already contacted, and what happened in this campaign will be lost. The contacts themselves stay.`
        : "The contacts themselves stay.",
      okText: "Remove",
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await members.remove(campaign.id, selected);
          message.success(`${contactsText(selected.length)} removed`);
          clear();
        } catch (e) {
          message.error(
            `Not every contact was removed. ${(e as Error).message}`,
          );
        }
      },
    });
  };

  const getColumns = ({
    open,
    pinned,
  }: ColumnContext): ListColumn<CampaignContactRow>[] => [
    {
      key: "name",
      name: "Name",
      width: 240,
      fixed: pinned,
      compare: byText((m) => m.name),
      render: (_, m) => (
        <NameCell
          name={m.name || "Unnamed contact"}
          onOpen={() => open(m.id)}
        />
      ),
    },
    {
      key: "status",
      name: "Status",
      width: 160,
      compare: byText((m) => statusOf(m.status).label),
      render: (_, m) => (
        <StatusPicker
          status={m.status}
          statuses={schema.statuses}
          onChange={(status) => members.update(m.id, { status })}
        />
      ),
    },
    {
      key: "company",
      name: "Company",
      width: 200,
      ellipsis: true,
      compare: byText((m) => m.contact?.company?.name),
      render: (_, m) => m.contact?.company?.name || cellText(null),
    },
    {
      key: "designation",
      name: "Designation",
      width: 150,
      compare: byText((m) => labelOf(m.contact?.designation ?? "")),
      render: (_, m) => cellText(m.contact?.designation ?? null),
    },
    {
      key: "email",
      name: "Email",
      width: 260,
      compare: byText((m) => m.contact?.email),
      render: (_, m) => (
        <FirstOf values={m.contact?.email ? [m.contact.email] : []} />
      ),
    },
    {
      key: "createdAt",
      name: "Added",
      width: 124,
      compare: byText((m) => m.createdAt),
      render: (_, m) => formatDate(m.createdAt),
    },
  ];

  const facts = [
    {
      icon: <MailOutlined />,
      label: "Send from",
      value: campaign.senders.map((s) => s.email).join(", "),
    },
    {
      icon: <CalendarOutlined />,
      label: "Start date",
      value: campaign.startDate
        ? formatDate(`${campaign.startDate}T00:00`)
        : "",
    },
    {
      icon: <DashboardOutlined />,
      label: "Daily limit",
      value: campaign.dailyLimit
        ? `${campaign.dailyLimit.toLocaleString()} emails`
        : "",
    },
  ];

  const guidelines = [
    {
      key: "pitch",
      label: "Pitch guidelines",
      text: campaign.pitchGuidelines,
    },
    {
      key: "followUp",
      label: "Follow-up guidelines",
      text: campaign.followUpGuidelines,
    },
  ];

  return (
    <>
      <ListView
        title={campaign.name || "Unnamed campaign"}
        schema={schema}
        all={rows}
        loading={members.loading || contacts.starting}
        error={members.error}
        notice={
          contacts.error &&
          `Contact details could not be loaded. ${contacts.error}`
        }
        stores={[members, campaigns, contacts, senders]}
        onStatusChange={(id, status) => members.update(id, { status })}
        getColumns={getColumns}
        editable={false}
        hrefOf={(m) => `/contacts?view=${m.contactId}`}
        actions={
          <>
            <CampaignSteps campaign={campaign} />
            <Button icon={<EditOutlined />} onClick={() => setEditing(true)}>
              Edit
            </Button>
          </>
        }
        intro={
          <section className="campaign-head" aria-label="About this campaign">
            <Link href="/campaigns">
              <LeftOutlined /> All campaigns
            </Link>
            {campaign.description && <p>{campaign.description}</p>}
            <dl>
              <div>
                <dt>Status</dt>
                <dd className="with-dot">
                  <StatusDot value={campaign.status} />
                  {statusOf(campaign.status).label}
                </dd>
              </div>
              {facts.map(({ icon, label, value }) => (
                <div key={label}>
                  <dt>
                    {icon} {label}
                  </dt>
                  <dd>{value || <span className="blank">Not set</span>}</dd>
                </div>
              ))}
            </dl>
            <Collapse
              items={guidelines.map(({ key, label, text }) => ({
                key,
                label,
                extra: !text && <span className="blank">Not added</span>,
                children: text ? (
                  <p className="guidelines">{text}</p>
                ) : (
                  <Button size="small" onClick={() => setEditing(true)}>
                    Add {label.toLowerCase()}
                  </Button>
                ),
              }))}
            />
          </section>
        }
        renderBulk={(selected, clear) => (
          <Button size="small" danger onClick={() => remove(selected, clear)}>
            Remove from campaign
          </Button>
        )}
        renderForm={({ open, onClose }) => (
          <ContactPicker open={open} campaign={campaign} onClose={onClose} />
        )}
      />
      <CampaignForm
        open={editing}
        record={campaign}
        onClose={() => setEditing(false)}
      />
    </>
  );
}
