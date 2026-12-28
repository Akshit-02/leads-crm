"use client";

import { MailOutlined } from "@ant-design/icons";
import { Form, Input } from "antd";
import type { SenderEmail, SenderEmailInput } from "@/lib/senderEmails";
import { EMAIL } from "@/lib/values";
import { useData } from "./DataProvider";
import { FormDrawer } from "./FormDrawer";
import type { FormProps } from "./ListView";

export function SenderForm({
  open,
  record: sender,
  onClose,
}: FormProps<SenderEmail>) {
  const { senders } = useData();
  const [form] = Form.useForm<Partial<SenderEmailInput>>();

  const isTaken = (email: string) =>
    senders.rows.some(
      (s) => s.id !== sender?.id && s.email?.toLowerCase() === email,
    );

  return (
    <FormDrawer
      open={open}
      form={form}
      noun="sender"
      editing={Boolean(sender)}
      initialValues={sender ?? {}}
      onClose={onClose}
      onSave={async (v) => {
        const input: SenderEmailInput = {
          name: v.name?.trim() ?? "",
          email: v.email?.trim().toLowerCase() ?? "",
          designation: v.designation?.trim() ?? "",
        };
        const saved = sender
          ? await senders.update(sender.id, input)
          : await senders.create(input);
        return saved.name;
      }}
    >
      <Form.Item
        name="name"
        label="Name"
        rules={[{ required: true, whitespace: true, message: "Enter a name" }]}
      >
        <Input autoFocus={!sender} placeholder="Full name" />
      </Form.Item>
      <Form.Item
        name="email"
        label="Email"
        required
        rules={[
          {
            validator: (_, value?: string) => {
              const email = value?.trim().toLowerCase() ?? "";
              if (!EMAIL.test(email))
                return Promise.reject(new Error("Enter a valid email"));
              if (isTaken(email))
                return Promise.reject(
                  new Error("This email is already in the list"),
                );
              return Promise.resolve();
            },
          },
        ]}
      >
        <Input prefix={<MailOutlined />} placeholder="name@example.com" />
      </Form.Item>
      <Form.Item name="designation" label="Designation">
        <Input placeholder="For example, Partnerships manager" />
      </Form.Item>
    </FormDrawer>
  );
}
