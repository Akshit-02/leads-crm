"use client";

import {
  LinkedinOutlined,
  MailOutlined,
  PhoneOutlined,
} from "@ant-design/icons";
import { Alert, Form, Input, Select } from "antd";
import { useMemo } from "react";
import type { ContactInput } from "@/lib/contacts";
import { suggestions } from "@/lib/filters";
import { withScheme } from "@/lib/format";
import { CONTACTS, type ContactRow } from "@/lib/lists";
import { DESIGNATIONS, labelOf } from "@/lib/options";
import { EMAIL, PHONE, valueOf } from "@/lib/values";
import { SuggestInput } from "./bits";
import { useData } from "./DataProvider";
import { FormDrawer, StatusField, urlRule } from "./FormDrawer";
import type { FormProps } from "./ListView";

type FormValues = {
  [K in keyof ContactInput]?: NonNullable<ContactInput[K]>;
};

export function ContactForm({
  open,
  record: contact,
  companyId,
  onClose,
}: FormProps<ContactRow> & {
  /** The company to start a new contact with. */
  companyId?: string;
}) {
  const { companies, contacts } = useData();
  const [form] = Form.useForm<FormValues>();

  const designations = useMemo(
    () => suggestions(contacts.rows, CONTACTS.facets.designation, DESIGNATIONS),
    [contacts.rows],
  );
  const companyOptions = useMemo(
    () =>
      companies.rows
        .map((c) => ({ value: c.id, label: c.name || "Unnamed company" }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    [companies.rows],
  );

  const email = Form.useWatch("email", form)?.trim().toLowerCase();
  const duplicate = email
    ? contacts.rows.find(
        (c) => c.id !== contact?.id && c.email?.trim().toLowerCase() === email,
      )
    : undefined;

  return (
    <FormDrawer
      open={open}
      form={form}
      noun="contact"
      editing={Boolean(contact)}
      initialValues={
        contact
          ? { ...contact, designation: labelOf(contact.designation ?? "") }
          : { status: "NEW", companyId }
      }
      onClose={onClose}
      onSave={async (v) => {
        // Empty text, not undefined, so that clearing a field is saved.
        const input: ContactInput = {
          companyId: v.companyId,
          name: v.name?.trim() ?? "",
          email: v.email?.trim() ?? "",
          phone: v.phone?.trim() ?? "",
          designation: valueOf(v.designation, designations),
          linkedinUrl: withScheme(v.linkedinUrl),
          status: v.status ?? "NEW",
          customNote: v.customNote?.trim() ?? "",
        };
        const saved = contact
          ? await contacts.update(contact.id, input)
          : await contacts.create(input);
        return saved.name;
      }}
    >
      <Form.Item
        name="name"
        label="Name"
        rules={[{ required: true, whitespace: true, message: "Enter a name" }]}
      >
        <Input autoFocus={!contact} placeholder="Full name" />
      </Form.Item>
      <div className="form-grid">
        <Form.Item
          name="companyId"
          label="Company"
          rules={[{ required: true, message: "Choose a company" }]}
        >
          <Select
            showSearch={{ optionFilterProp: "label" }}
            options={companyOptions}
            placeholder="Choose a company"
          />
        </Form.Item>
        <Form.Item name="designation" label="Designation">
          <SuggestInput options={designations} placeholder="Choose or type" />
        </Form.Item>
      </div>
      <Form.Item
        name="email"
        label="Email"
        rules={[
          {
            transform: (value?: string) => value?.trim(),
            pattern: EMAIL,
            message: "Enter a valid email",
          },
        ]}
      >
        <Input prefix={<MailOutlined />} placeholder="name@example.com" />
      </Form.Item>
      {duplicate && (
        <Alert
          className="form-alert"
          type="warning"
          showIcon
          title={`${duplicate.name || "Another contact"} at ${duplicate.company?.name || "another company"} already has this email.`}
        />
      )}
      <Form.Item
        name="phone"
        label="Phone"
        rules={[
          {
            transform: (value?: string) => value?.trim(),
            pattern: PHONE,
            message: "Enter a valid phone number",
          },
        ]}
      >
        <Input prefix={<PhoneOutlined />} placeholder="+91 98765 43210" />
      </Form.Item>
      <Form.Item name="linkedinUrl" label="LinkedIn URL" rules={[urlRule]}>
        <Input
          prefix={<LinkedinOutlined />}
          placeholder="linkedin.com/in/name"
        />
      </Form.Item>
      <StatusField statuses={CONTACTS.statuses} />
      <Form.Item name="customNote" label="Custom note">
        <Input.TextArea
          autoSize={{ minRows: 4, maxRows: 12 }}
          placeholder="Anything worth remembering about this person"
        />
      </Form.Item>
    </FormDrawer>
  );
}
