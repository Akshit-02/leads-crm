"use client";

import {
  Alert,
  App,
  Button,
  Form,
  Input,
  Modal,
  Segmented,
  Select,
} from "antd";
import { useMemo, useState } from "react";
import { planAdding } from "@/lib/campaigns";
import type { ContactRow } from "@/lib/lists";
import { statusOf } from "@/lib/options";
import { StatusDot } from "./bits";
import { contactsText, SkippedNote } from "./campaign";
import { useData } from "./DataProvider";

/** Asks which campaign to add the contacts to, or makes a new one for them. */
export function AddToCampaign({
  contacts,
  onClose,
  onAdded,
}: {
  /** The dialog is open while there are contacts to add. */
  contacts: ContactRow[] | null;
  onClose: () => void;
  onAdded?: () => void;
}) {
  return (
    <Modal
      open={Boolean(contacts)}
      onCancel={onClose}
      title="Add to campaign"
      footer={null}
      destroyOnHidden
    >
      {contacts && (
        <Body
          chosen={contacts}
          onClose={onClose}
          onAdded={() => {
            onAdded?.();
            onClose();
          }}
        />
      )}
    </Modal>
  );
}

function Body({
  chosen,
  onClose,
  onAdded,
}: {
  chosen: ContactRow[];
  onClose: () => void;
  onAdded: () => void;
}) {
  const { campaigns, contacts, members } = useData();
  const { message } = App.useApp();
  const open = campaigns.rows.filter((c) => c.status !== "COMPLETED");
  const [mode, setMode] = useState<"existing" | "new" | null>(null);
  const [campaignId, setCampaignId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(0);

  const isNew = (mode ?? (open.length ? "existing" : "new")) === "new";
  const target = isNew ? null : campaignId;
  // Fixed while saving, when the contacts just added would count as skipped.
  const [fixedPlan, setFixedPlan] = useState<ReturnType<typeof planAdding>>();
  const livePlan = useMemo(
    () => planAdding(chosen, target, contacts.rows, members.rows),
    [chosen, target, contacts.rows, members.rows],
  );
  const plan = fixedPlan ?? livePlan;

  const error = campaigns.error ?? members.error;
  const loading = campaigns.starting || members.starting;
  const ready =
    !error &&
    !loading &&
    plan.add.length > 0 &&
    (isNew ? name.trim() !== "" : campaignId !== null);

  const save = async () => {
    setSaving(true);
    setFixedPlan(plan);
    let added = 0;
    try {
      let id = target;
      if (!id) {
        const created = await campaigns.create({
          name: name.trim(),
          status: "DRAFT",
        });
        id = created.id;
        // If adding fails now, trying again must not make a second campaign.
        setMode("existing");
        setCampaignId(id);
      }
      await members.add(id, plan.add, (count) => {
        added = count;
        setDone(count);
      });
      message.success(`${contactsText(added)} added`);
      onAdded();
    } catch (e) {
      message.error(
        `${added ? `${contactsText(added)} added, then it stopped. ` : ""}${(e as Error).message}`,
      );
    } finally {
      setSaving(false);
      setFixedPlan(undefined);
      setDone(0);
    }
  };

  return (
    <Form layout="vertical" onFinish={() => ready && !saving && void save()}>
      {error && (
        <Alert
          className="dialog-alert"
          type="error"
          showIcon
          title={`Campaigns could not be loaded. ${error}`}
        />
      )}
      <Segmented<"existing" | "new">
        block
        className="dialog-switch"
        aria-label="Campaign"
        value={isNew ? "new" : "existing"}
        onChange={(value) => setMode(value)}
        disabled={saving}
        options={[
          {
            value: "existing",
            label: "Existing campaign",
            disabled: !open.length,
          },
          { value: "new", label: "New campaign" },
        ]}
      />
      {isNew ? (
        <Form.Item label="Name" htmlFor="new-campaign">
          <Input
            id="new-campaign"
            autoFocus
            value={name}
            disabled={saving}
            onChange={(e) => setName(e.target.value)}
            placeholder="For example, Jewellery brands, January"
          />
        </Form.Item>
      ) : (
        <Form.Item label="Campaign" htmlFor="campaign">
          <Select
            id="campaign"
            showSearch={{ optionFilterProp: "text" }}
            loading={loading}
            disabled={saving}
            value={campaignId}
            onChange={setCampaignId}
            placeholder="Choose a campaign"
            options={open.map((c) => ({
              value: c.id,
              text: c.name ?? "",
              label: (
                <span className="with-dot">
                  <StatusDot value={c.status} />
                  {c.name || "Unnamed campaign"}, {statusOf(c.status).label},{" "}
                  {contactsText(c.contactCount)}
                </span>
              ),
            }))}
          />
        </Form.Item>
      )}
      <SkippedNote skipped={plan.skipped} />
      <div className="form-footer">
        <Button onClick={onClose} disabled={saving}>
          Cancel
        </Button>
        <Button
          type="primary"
          htmlType="submit"
          loading={saving}
          disabled={!ready}
        >
          {saving && plan.add.length > 500
            ? `Added ${done.toLocaleString()} of ${plan.add.length.toLocaleString()}`
            : `Add ${contactsText(plan.add.length)}`}
        </Button>
      </div>
    </Form>
  );
}
