"use client";

import {
  EditOutlined,
  ExportOutlined,
  LeftOutlined,
  RightOutlined,
} from "@ant-design/icons";
import { App, Button, Drawer, Empty, Input, Skeleton, Tooltip } from "antd";
import { useState } from "react";
import type { Row } from "@/lib/filters";
import { formatDate, safeUrl } from "@/lib/format";
import { CopyButton } from "./bits";
import type { DrawerProps } from "./ListView";

/** The side panel for one record, with steps through the list behind it. */
export function DetailDrawer<T extends Row & { updatedAt: string | null }>({
  id,
  list,
  record,
  noun,
  loading,
  onNavigate,
  onEdit,
  children,
}: DrawerProps<T> & {
  record: T | undefined;
  noun: string;
  loading: boolean;
  children: React.ReactNode;
}) {
  const index = list.findIndex((row) => row.id === id);
  const previous = index > 0 ? list[index - 1] : undefined;
  const next = index >= 0 ? list[index + 1] : undefined;

  const step = (label: string, icon: React.ReactNode, target?: T) => (
    <Tooltip title={label}>
      <Button
        type="text"
        aria-label={label}
        icon={icon}
        disabled={!target}
        onClick={() => target && onNavigate(target.id)}
      />
    </Tooltip>
  );

  return (
    <Drawer
      open={Boolean(id)}
      onClose={() => onNavigate(null)}
      size={520}
      title={index >= 0 ? `${index + 1} of ${list.length}` : `This ${noun}`}
      extra={
        <div className="drawer-actions">
          {step(`Previous ${noun}`, <LeftOutlined />, previous)}
          {step(`Next ${noun}`, <RightOutlined />, next)}
          {record && (
            <Button icon={<EditOutlined />} onClick={() => onEdit(record)}>
              Edit
            </Button>
          )}
        </div>
      }
    >
      {record ? (
        <>
          {children}
          <p className="detail-dates">
            Added {formatDate(record.createdAt)}, last updated{" "}
            {formatDate(record.updatedAt)}
          </p>
        </>
      ) : loading ? (
        <Skeleton active avatar paragraph={{ rows: 8 }} />
      ) : (
        <Empty description={`This ${noun} could not be found.`} />
      )}
    </Drawer>
  );
}

export function NoteEditor({
  note,
  onSave,
}: {
  note: string | null;
  onSave: (note: string) => Promise<unknown>;
}) {
  const { message } = App.useApp();
  const saved = note ?? "";
  const [text, setText] = useState(saved);
  const [saving, setSaving] = useState(false);
  const changed = text.trim() !== saved.trim();

  const save = async () => {
    setSaving(true);
    try {
      await onSave(text.trim());
      message.success("Note saved");
    } catch (e) {
      message.error(`The note was not saved. ${(e as Error).message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Input.TextArea
        aria-label="Custom note"
        value={text}
        onChange={(e) => setText(e.target.value)}
        autoSize={{ minRows: 3, maxRows: 14 }}
        placeholder="Add a note"
      />
      {changed && (
        <div className="note-actions">
          <Button size="small" onClick={() => setText(saved)} disabled={saving}>
            Undo
          </Button>
          <Button size="small" type="primary" loading={saving} onClick={save}>
            Save note
          </Button>
        </div>
      )}
    </>
  );
}

/** One labelled line of a record; without children it reads "Not added". */
export function InfoRow({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="info-row">
      <span className="info-icon">{icon}</span>
      <span className="info-label">{label}</span>
      {children ? (
        <div className="info-value">{children}</div>
      ) : (
        <span className="info-value empty">Not added</span>
      )}
    </div>
  );
}

export function LinkRow({
  icon,
  label,
  url,
  text,
}: {
  icon: React.ReactNode;
  label: string;
  url: string | null;
  text?: string;
}) {
  const href = safeUrl(url);
  return (
    <InfoRow icon={icon} label={label}>
      {href ? (
        <a href={href} target="_blank" rel="noreferrer">
          {text ?? href.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}{" "}
          <ExportOutlined />
        </a>
      ) : (
        url
      )}
    </InfoRow>
  );
}

export function ValueRows({
  icon,
  label,
  scheme,
  values,
}: {
  icon: React.ReactNode;
  label: string;
  scheme: "mailto" | "tel";
  values: string[];
}) {
  return (
    <InfoRow icon={icon} label={label}>
      {values.length > 0 &&
        values.map((value) => (
          <div key={value} className="copy-row">
            <a href={`${scheme}:${value.replace(/\s/g, "")}`}>{value}</a>
            <CopyButton text={value} />
          </div>
        ))}
    </InfoRow>
  );
}
