"use client";

import { EditOutlined, PlusOutlined, SearchOutlined } from "@ant-design/icons";
import { Button, Empty, Input, Table, Tooltip } from "antd";
import { useState } from "react";
import { formatDate } from "@/lib/format";
import type { SenderEmail } from "@/lib/senderEmails";
import { cellText, FirstOf, LoadError, NameCell } from "./bits";
import { useData } from "./DataProvider";
import { byText } from "./ListView";
import { RefreshButton } from "./RefreshButton";
import { SenderForm } from "./SenderForm";

export function SendersView() {
  const { senders } = useData();
  const { rows: all, loading, error, refresh } = senders;
  const [search, setSearch] = useState("");
  const [form, setForm] = useState<{ open: boolean; record?: SenderEmail }>({
    open: false,
  });

  const add = () => setForm({ open: true });
  const edit = (record: SenderEmail) => setForm({ open: true, record });

  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const rows = all.filter((s) => {
    const text = [s.name, s.email, s.designation].join("\n").toLowerCase();
    return words.every((word) => text.includes(word));
  });

  if (error && !all.length) {
    return (
      <LoadError
        what="Sender emails"
        error={error}
        loading={loading}
        onRetry={() => void refresh()}
      />
    );
  }

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Sender emails</h1>
          <p aria-live="polite">
            {loading && !all.length
              ? "Loading sender emails"
              : rows.length === all.length
                ? `${all.length} in total`
                : `${rows.length} of ${all.length} match`}
          </p>
        </div>
        <div className="page-actions">
          <RefreshButton stores={[senders]} />
          <Button type="primary" icon={<PlusOutlined />} onClick={add}>
            Add sender
          </Button>
        </div>
      </header>

      {error && (
        <p className="stale">Refresh failed, showing earlier data. {error}</p>
      )}

      <div className="panel">
        <div className="filter-bar">
          <div className="filter-row">
            <Input
              className="search"
              allowClear
              prefix={<SearchOutlined />}
              placeholder="Search name, email or designation"
              aria-label="Search sender emails"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
        <Table<SenderEmail>
          rowKey="id"
          dataSource={rows}
          loading={loading && !all.length}
          tableLayout="fixed"
          scroll={{ x: 820 }}
          rowClassName="record-row"
          onRow={(sender) => ({ onClick: () => edit(sender) })}
          pagination={{ pageSize: 25, hideOnSinglePage: true }}
          columns={[
            {
              key: "name",
              title: "Name",
              sorter: byText((s) => s.name),
              render: (_, s) => (
                <NameCell
                  name={s.name || "Unnamed sender"}
                  onOpen={() => edit(s)}
                />
              ),
            },
            {
              key: "email",
              title: "Email",
              sorter: byText((s) => s.email),
              render: (_, s) => <FirstOf values={s.email ? [s.email] : []} />,
            },
            {
              key: "designation",
              title: "Designation",
              sorter: byText((s) => s.designation),
              render: (_, s) => cellText(s.designation),
            },
            {
              key: "createdAt",
              title: "Added",
              width: 140,
              sorter: byText((s) => s.createdAt),
              render: (_, s) => formatDate(s.createdAt),
            },
            {
              key: "actions",
              width: 56,
              render: (_, s) => (
                <Tooltip title="Edit">
                  <Button
                    type="text"
                    aria-label={`Edit ${s.name}`}
                    icon={<EditOutlined />}
                    onClick={(e) => {
                      e.stopPropagation();
                      edit(s);
                    }}
                  />
                </Tooltip>
              ),
            },
          ]}
          locale={{
            emptyText: (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={
                  all.length
                    ? "No sender emails match this search."
                    : "No sender emails yet."
                }
              >
                {all.length ? (
                  <Button onClick={() => setSearch("")}>Clear search</Button>
                ) : (
                  <Button type="primary" onClick={add}>
                    Add sender
                  </Button>
                )}
              </Empty>
            ),
          }}
        />
      </div>

      <SenderForm
        {...form}
        onClose={() => setForm((f) => ({ ...f, open: false }))}
      />
    </div>
  );
}
