"use client";

import { Alert, DatePicker, Form, Input, InputNumber, Select } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import Link from "next/link";
import type { CampaignInput } from "@/lib/campaigns";
import type { CampaignRow } from "@/lib/lists";
import { useData } from "./DataProvider";
import { FormDrawer } from "./FormDrawer";
import type { FormProps } from "./ListView";

interface FormValues {
  name?: string;
  description?: string;
  pitchGuidelines?: string;
  followUpGuidelines?: string;
  senderEmailIds?: string[];
  startDate?: Dayjs | null;
  dailyLimit?: number | null;
}

export function CampaignForm({
  open,
  record: campaign,
  onClose,
}: FormProps<CampaignRow>) {
  const { campaigns, senders } = useData();
  const [form] = Form.useForm<FormValues>();

  return (
    <FormDrawer
      open={open}
      form={form}
      noun="campaign"
      editing={Boolean(campaign)}
      initialValues={
        campaign
          ? {
              ...campaign,
              senderEmailIds: campaign.senders.map((s) => s.id),
              startDate: campaign.startDate ? dayjs(campaign.startDate) : null,
            }
          : {}
      }
      onClose={onClose}
      onSave={async (v) => {
        const input: CampaignInput = {
          name: v.name?.trim() ?? "",
          description: v.description?.trim() ?? "",
          pitchGuidelines: v.pitchGuidelines?.trim() ?? "",
          followUpGuidelines: v.followUpGuidelines?.trim() ?? "",
          senderEmailIds: v.senderEmailIds ?? [],
          startDate: v.startDate?.format("YYYY-MM-DD") ?? null,
          dailyLimit: v.dailyLimit ?? null,
        };
        const saved = campaign
          ? await campaigns.update(campaign.id, input)
          : await campaigns.create({ ...input, status: "DRAFT" });
        return saved.name;
      }}
    >
      <Form.Item
        name="name"
        label="Name"
        rules={[{ required: true, whitespace: true, message: "Enter a name" }]}
      >
        <Input
          autoFocus={!campaign}
          placeholder="For example, Jewellery brands, January"
        />
      </Form.Item>
      <Form.Item name="description" label="Description">
        <Input.TextArea
          autoSize={{ minRows: 2, maxRows: 8 }}
          placeholder="Who this campaign is for"
        />
      </Form.Item>
      <Form.Item name="pitchGuidelines" label="Pitch guidelines">
        <Input.TextArea
          autoSize={{ minRows: 5, maxRows: 16 }}
          placeholder="What the first email should offer, its tone and length, and what to ask for"
        />
      </Form.Item>
      <Form.Item name="followUpGuidelines" label="Follow-up guidelines">
        <Input.TextArea
          autoSize={{ minRows: 5, maxRows: 16 }}
          placeholder="How many follow-ups, how far apart, and what each one should say"
        />
      </Form.Item>
      <Form.Item
        name="senderEmailIds"
        label="Send from"
        // A running campaign has to keep at least one sender.
        rules={[
          {
            required: campaign?.status === "ACTIVE",
            message: "An active campaign needs a sender email",
          },
        ]}
      >
        <Select
          mode="multiple"
          showSearch={{ optionFilterProp: "label" }}
          loading={senders.starting}
          placeholder="Choose one or more sender emails"
          options={senders.rows.map((s) => ({
            value: s.id,
            label: s.name ? `${s.name} (${s.email})` : s.email,
          }))}
        />
      </Form.Item>
      {!senders.starting && !senders.rows.length && (
        <Alert
          className="form-alert"
          type="info"
          showIcon
          title={
            senders.error ? (
              `Sender emails could not be loaded. ${senders.error}`
            ) : (
              <>
                There are no sender emails yet.{" "}
                <Link href="/senders">Add one</Link>
              </>
            )
          }
        />
      )}
      <div className="form-grid">
        <Form.Item name="startDate" label="Start date">
          <DatePicker style={{ width: "100%" }} format="D MMM YYYY" />
        </Form.Item>
        <Form.Item
          name="dailyLimit"
          label="Daily limit"
          extra="Most emails per day, over all senders together"
        >
          <InputNumber
            style={{ width: "100%" }}
            min={1}
            max={50000}
            precision={0}
            placeholder="50"
          />
        </Form.Item>
      </div>
    </FormDrawer>
  );
}
