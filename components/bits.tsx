"use client";

import { CheckOutlined, CopyOutlined, DownOutlined } from "@ant-design/icons";
import { App, AutoComplete, Button, Dropdown, Result, Tooltip } from "antd";
import { useState } from "react";
import { safeUrl } from "@/lib/format";
import { labelOf, statusOf, type Option, type Status } from "@/lib/options";

/** Background and letter color pairs. */
const TINTS = [
  ["#dfe8ff", "#2748b8"],
  ["#d9f3ec", "#0b6b55"],
  ["#ffe8d6", "#9a4a12"],
  ["#ebe3ff", "#5d3bb8"],
  ["#ffe0e6", "#a62c44"],
  ["#d8f0fa", "#0f5f80"],
];

const tintOf = (name: string) =>
  TINTS[(name.charCodeAt(0) + name.length) % TINTS.length];

export function Avatar({
  name: fullName,
  size = 34,
}: {
  name: string | null;
  size?: number;
}) {
  const name = fullName?.trim() || "?";
  const [background, color] = tintOf(name);
  return (
    <span
      className="avatar"
      aria-hidden
      style={{
        width: size,
        height: size,
        background,
        color,
        fontSize: size * 0.42,
      }}
    >
      {[...name][0].toUpperCase()}
    </span>
  );
}

export function StatusDot({ value }: { value: string | null }) {
  return <i className="dot" style={{ background: statusOf(value).color }} />;
}

/** The status, as a button that opens the list of statuses to change it. */
export function StatusPicker({
  status,
  statuses,
  onChange,
}: {
  status: string | null;
  statuses: Status[];
  onChange: (status: string) => Promise<unknown>;
}) {
  const { message } = App.useApp();
  const [saving, setSaving] = useState(false);

  const change = async (next: string) => {
    if (next === status) return;
    setSaving(true);
    try {
      await onChange(next);
    } catch (e) {
      message.error(`Status was not changed. ${(e as Error).message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <span onClick={(e) => e.stopPropagation()}>
      <Dropdown
        trigger={["click"]}
        disabled={saving}
        menu={{
          selectedKeys: [status ?? ""],
          items: statuses.map((s) => ({
            key: s.value,
            label: s.label,
            icon: <StatusDot value={s.value} />,
          })),
          onClick: ({ key }) => void change(key),
        }}
      >
        <button
          type="button"
          className="status"
          style={{ "--c": statusOf(status).color } as React.CSSProperties}
          aria-label={`Status: ${statusOf(status).label}. Change`}
        >
          <StatusDot value={status} />
          {statusOf(status).label}
          <DownOutlined className="status-caret" />
        </button>
      </Dropdown>
    </span>
  );
}

export function CopyButton({ text }: { text: string }) {
  const { message } = App.useApp();
  const [copied, setCopied] = useState(false);
  const copy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      message.error("The browser blocked copying.");
    }
  };
  return (
    <Tooltip title={copied ? "Copied" : "Copy"}>
      <Button
        type="text"
        size="small"
        aria-label={`Copy ${text}`}
        icon={copied ? <CheckOutlined /> : <CopyOutlined />}
        onClick={copy}
      />
    </Tooltip>
  );
}

/** Free text with suggestions. It holds what is shown, so labels, not values. */
export function SuggestInput({
  options,
  ...rest
}: {
  options: Option[];
  value?: string;
  onChange?: (text: string) => void;
  id?: string;
  placeholder?: string;
}) {
  const labels = options.map((o) => o.label);
  return (
    <AutoComplete
      {...rest}
      allowClear
      options={labels.map((label) => ({ value: label }))}
      showSearch={{
        filterOption: (input, option) =>
          // With a finished value in the field, offer the whole list again.
          labels.includes(input) ||
          String(option?.value)
            .toLowerCase()
            .includes(input.trim().toLowerCase()),
      }}
    />
  );
}

export function LoadError({
  what,
  error,
  loading,
  onRetry,
}: {
  what: string;
  error: string;
  loading: boolean;
  onRetry: () => void;
}) {
  return (
    <Result
      status="warning"
      title={`${what} could not be loaded`}
      subTitle={error}
      extra={
        <Button type="primary" loading={loading} onClick={onRetry}>
          Try again
        </Button>
      }
    />
  );
}

/** The first cell of a row: avatar, name and a line below it. */
export function NameCell({
  name,
  onOpen,
  children,
}: {
  name: string;
  onOpen: () => void;
  children?: React.ReactNode;
}) {
  return (
    <div className="name-cell">
      <Avatar name={name} />
      <div>
        <button
          type="button"
          className="cell-name clip"
          title={name}
          onClick={(e) => {
            e.stopPropagation();
            onOpen();
          }}
        >
          {name}
        </button>
        {children}
      </div>
    </div>
  );
}

/** The first value with a copy button, and how many more there are. */
export function FirstOf({ values }: { values: string[] }) {
  if (!values.length) return <span className="blank">–</span>;
  return (
    <span className="first-of">
      <span className="clip" title={values.join(", ")}>
        {values[0]}
      </span>
      {values.length > 1 && <span className="plus">+{values.length - 1}</span>}
      <CopyButton text={values.join(", ")} />
    </span>
  );
}

export function SocialLink({
  url,
  label,
  icon,
}: {
  url: string | null;
  label: string;
  icon: React.ReactNode;
}) {
  const href = safeUrl(url);
  if (!href) return <span className="social off">{icon}</span>;
  return (
    <Tooltip title={label}>
      <a
        className="social"
        href={href}
        target="_blank"
        rel="noreferrer"
        aria-label={label}
        onClick={(e) => e.stopPropagation()}
      >
        {icon}
      </a>
    </Tooltip>
  );
}

/** A table value: its label, or a dash when empty. */
export const cellText = (value: string | null) =>
  value ? labelOf(value) : <span className="blank">–</span>;
