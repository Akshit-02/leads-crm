"use client";

import { App, Button, Drawer, Table } from "antd";
import { useMemo, useState } from "react";
import { planAdding } from "@/lib/campaigns";
import { applyFilters, parseFilters, type Filters } from "@/lib/filters";
import { CONTACTS, type CampaignRow, type ContactRow } from "@/lib/lists";
import { Avatar, cellText } from "./bits";
import { contactsText, SkippedNote } from "./campaign";
import { useData } from "./DataProvider";
import { FilterBar } from "./FilterBar";

const START = parseFilters(CONTACTS, new URLSearchParams("has=email"));

/** Finds contacts and adds them to one campaign. */
export function ContactPicker({
  open,
  campaign,
  onClose,
}: {
  open: boolean;
  campaign: CampaignRow;
  onClose: () => void;
}) {
  const [saving, setSaving] = useState(false);
  return (
    <Drawer
      open={open}
      onClose={() => !saving && onClose()}
      size={960}
      title={`Add contacts to ${campaign.name}`}
      destroyOnHidden
      styles={{ body: { padding: 0 } }}
    >
      <Body
        campaign={campaign}
        saving={saving}
        setSaving={setSaving}
        onClose={onClose}
      />
    </Drawer>
  );
}

function Body({
  campaign,
  saving,
  setSaving,
  onClose,
}: {
  campaign: CampaignRow;
  saving: boolean;
  setSaving: (saving: boolean) => void;
  onClose: () => void;
}) {
  const { contacts, members } = useData();
  const { message } = App.useApp();
  const [filters, setFilters] = useState<Filters>(START);
  const [selected, setSelected] = useState<string[]>([]);

  const available = useMemo(() => {
    const inCampaign = new Set(
      members.rows
        .filter((m) => m.campaignId === campaign.id)
        .map((m) => m.contactId),
    );
    return contacts.rows.filter((c) => !inCampaign.has(c.id));
  }, [contacts.rows, members.rows, campaign.id]);
  const rows = useMemo(
    () => applyFilters(CONTACTS, available, filters),
    [available, filters],
  );
  const plan = useMemo(() => {
    const chosen = new Set(selected);
    return planAdding(
      chosen.size ? available.filter((c) => chosen.has(c.id)) : [],
      campaign.id,
      contacts.rows,
      members.rows,
    );
  }, [selected, available, campaign.id, contacts.rows, members.rows]);

  const change = (next: Filters) => {
    // Never leave contacts selected that the new filters may hide.
    setSelected([]);
    setFilters(next);
  };

  const save = async () => {
    setSaving(true);
    try {
      await members.add(campaign.id, plan.add);
      message.success(`${contactsText(plan.add.length)} added`);
      onClose();
    } catch (e) {
      message.error(`Not every contact was added. ${(e as Error).message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="picker">
      <FilterBar
        schema={CONTACTS}
        rows={available}
        filters={filters}
        onChange={(patch) => change({ ...filters, ...patch })}
        onClear={() => change(START)}
      />
      <Table<ContactRow>
        rowKey="id"
        size="middle"
        dataSource={rows}
        loading={contacts.starting || members.starting}
        tableLayout="fixed"
        scroll={{ x: 720 }}
        pagination={{
          defaultPageSize: 25,
          pageSizeOptions: [25, 50, 100],
          showTotal: (total, [from, to]) => `${from}–${to} of ${total}`,
        }}
        rowSelection={{
          selectedRowKeys: selected,
          onChange: (keys) => setSelected(keys as string[]),
          preserveSelectedRowKeys: true,
          columnWidth: 44,
          getCheckboxProps: (c) => ({
            disabled: saving,
            "aria-label": `Select ${c.name || "contact"}`,
          }),
        }}
        columns={[
          {
            key: "name",
            title: "Name",
            render: (_, c) => (
              <div className="name-cell">
                <Avatar name={c.name} size={28} />
                <span className="clip">{c.name || "Unnamed contact"}</span>
              </div>
            ),
          },
          {
            key: "company",
            title: "Company",
            ellipsis: true,
            render: (_, c) => c.company?.name || cellText(null),
          },
          {
            key: "designation",
            title: "Designation",
            ellipsis: true,
            render: (_, c) => cellText(c.designation),
          },
          {
            key: "email",
            title: "Email",
            ellipsis: true,
            render: (_, c) => c.email || cellText(null),
          },
        ]}
      />
      <footer className="picker-foot">
        <SkippedNote skipped={plan.skipped} />
        <div className="picker-actions">
          <strong>{selected.length.toLocaleString()} selected</strong>
          {selected.length < rows.length && (
            <Button
              type="link"
              disabled={saving}
              onClick={() => setSelected(rows.map((c) => c.id))}
            >
              Select all {rows.length.toLocaleString()}
            </Button>
          )}
          {selected.length > 0 && (
            <Button
              type="text"
              disabled={saving}
              onClick={() => setSelected([])}
            >
              Clear selection
            </Button>
          )}
          <Button
            type="primary"
            loading={saving}
            disabled={!plan.add.length || Boolean(members.error)}
            onClick={() => void save()}
          >
            Add {contactsText(plan.add.length)}
          </Button>
        </div>
      </footer>
    </div>
  );
}
