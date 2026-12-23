"use client";

import { App, Button, Drawer, Form, Select, type FormInstance } from "antd";
import { useState } from "react";
import { safeUrl, withScheme } from "@/lib/format";
import type { Status } from "@/lib/options";
import { StatusDot } from "./bits";

export const urlRule = {
  validator: (_: unknown, value?: string) =>
    !value || safeUrl(withScheme(value))
      ? Promise.resolve()
      : Promise.reject(new Error("Enter a valid web address")),
};

export function StatusField({ statuses }: { statuses: Status[] }) {
  return (
    <Form.Item name="status" label="Status" rules={[{ required: true }]}>
      <Select
        options={statuses.map((s) => ({
          value: s.value,
          label: (
            <span className="with-dot">
              <StatusDot value={s.value} /> {s.label}
            </span>
          ),
        }))}
      />
    </Form.Item>
  );
}

/** A form in a side panel. It asks before throwing away unsaved changes. */
export function FormDrawer<Values extends object>({
  open,
  form,
  noun,
  editing,
  initialValues,
  onSave,
  onClose,
  children,
}: {
  open: boolean;
  form: FormInstance<Values>;
  noun: string;
  editing: boolean;
  initialValues: object;
  /** Saves, and returns the name of what was saved. */
  onSave: (values: Values) => Promise<string | null>;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const { message, modal } = App.useApp();
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  const close = () => {
    if (saving) return;
    if (!dirty) return onClose();
    modal.confirm({
      title: "Discard your changes?",
      content: "What you entered has not been saved.",
      okText: "Discard",
      okButtonProps: { danger: true },
      cancelText: "Keep editing",
      onOk: onClose,
    });
  };

  const save = async (values: Values) => {
    setSaving(true);
    try {
      const name = await onSave(values);
      message.success(editing ? "Changes saved" : `${name} added`);
      onClose();
    } catch (e) {
      message.error(`The ${noun} was not saved. ${(e as Error).message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      open={open}
      onClose={close}
      size={600}
      title={editing ? `Edit ${noun}` : `Add ${noun}`}
      destroyOnHidden
      afterOpenChange={(isOpen) => !isOpen && setDirty(false)}
      footer={
        <div className="form-footer">
          <Button onClick={close}>Cancel</Button>
          <Button type="primary" loading={saving} onClick={() => form.submit()}>
            {editing ? "Save changes" : `Add ${noun}`}
          </Button>
        </div>
      }
    >
      <Form<Values>
        form={form}
        layout="vertical"
        requiredMark="optional"
        // The caller passes the record's own values, with null for empty ones.
        initialValues={initialValues}
        preserve={false}
        scrollToFirstError
        onValuesChange={() => setDirty(true)}
        onFinish={(values) => void save(values)}
      >
        {children}
      </Form>
    </Drawer>
  );
}
