"use client";

import { formatDate } from "@/lib/format";
import { CAMPAIGNS, type CampaignRow } from "@/lib/lists";
import { statusOf } from "@/lib/options";
import { cellText, NameCell, StatusPicker } from "./bits";
import { CampaignSteps, useCampaignStatus } from "./campaign";
import { CampaignForm } from "./CampaignForm";
import { useData } from "./DataProvider";
import {
  byText,
  ListView,
  type ColumnContext,
  type ListColumn,
} from "./ListView";

export function CampaignsView() {
  const { campaigns, members, senders } = useData();
  const changeStatus = useCampaignStatus();

  const getColumns = ({
    open,
    pinned,
  }: ColumnContext): ListColumn<CampaignRow>[] => [
    {
      key: "name",
      name: "Campaign",
      width: 280,
      fixed: pinned,
      compare: byText((c) => c.name),
      render: (_, c) => (
        <NameCell name={c.name || "Unnamed campaign"} onOpen={() => open(c.id)}>
          {c.description && (
            <span className="cell-sub clip">{c.description}</span>
          )}
        </NameCell>
      ),
    },
    {
      key: "status",
      name: "Status",
      width: 140,
      compare: byText((c) => statusOf(c.status).label),
      render: (_, c) => (
        <StatusPicker
          status={c.status}
          statuses={CAMPAIGNS.statuses}
          onChange={(status) => changeStatus(c.id, status)}
        />
      ),
    },
    {
      key: "next",
      name: "Next step",
      width: 120,
      render: (_, c) => <CampaignSteps campaign={c} compact />,
    },
    {
      key: "contacts",
      name: "Contacts",
      width: 110,
      compare: (a, b) => a.contactCount - b.contactCount,
      render: (_, c) => c.contactCount.toLocaleString(),
    },
    {
      key: "contacted",
      name: "Contacted",
      width: 120,
      compare: (a, b) => a.contactedCount - b.contactedCount,
      render: (_, c) => c.contactedCount.toLocaleString(),
    },
    {
      key: "replied",
      name: "Replied",
      width: 105,
      compare: (a, b) => a.repliedCount - b.repliedCount,
      render: (_, c) => c.repliedCount.toLocaleString(),
    },
    {
      key: "senders",
      name: "Send from",
      width: 240,
      ellipsis: true,
      render: (_, c) =>
        c.senders.length
          ? c.senders.map((s) => s.email).join(", ")
          : cellText(null),
    },
    {
      key: "startDate",
      name: "Start date",
      width: 124,
      compare: byText((c) => c.startDate),
      render: (_, c) =>
        c.startDate ? formatDate(`${c.startDate}T00:00`) : cellText(null),
    },
    {
      key: "dailyLimit",
      name: "Daily limit",
      width: 116,
      compare: (a, b) => (a.dailyLimit ?? 0) - (b.dailyLimit ?? 0),
      render: (_, c) => c.dailyLimit?.toLocaleString() ?? cellText(null),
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
      title="Campaigns"
      schema={CAMPAIGNS}
      all={campaigns.rows}
      loading={campaigns.loading}
      error={campaigns.error}
      notice={
        members.error &&
        `The contacts in each campaign could not be loaded. ${members.error}`
      }
      stores={[campaigns, members, senders]}
      onStatusChange={changeStatus}
      getColumns={getColumns}
      hrefOf={(c) => `/campaigns/${c.id}`}
      renderForm={(props) => <CampaignForm {...props} />}
    />
  );
}
