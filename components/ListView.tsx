"use client";

import {
  DownloadOutlined,
  EditOutlined,
  PlusOutlined,
  SettingOutlined,
  UploadOutlined,
} from "@ant-design/icons";
import {
  App,
  Button,
  Checkbox,
  Dropdown,
  Empty,
  Grid,
  Popover,
  Table,
  Tooltip,
  type TableColumnsType,
} from "antd";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  applyFilters,
  countFacet,
  filtersToParams,
  parseFilters,
  type Filters,
  type ListSchema,
  type Row,
} from "@/lib/filters";
import { downloadCsv } from "@/lib/format";
import { labelOf, statusOf } from "@/lib/options";
import { LoadError, StatusDot } from "./bits";
import { CountUp } from "./CountUp";
import { FilterBar } from "./FilterBar";
import { RefreshButton, type Refreshable } from "./RefreshButton";

export type ListColumn<T> = TableColumnsType<T>[number] & {
  key: string;
  name: string;
  compare?: (a: T, b: T) => number;
};

export interface ColumnContext {
  open: (id: string) => void;
  /** Whether the first column stays in view when scrolling sideways. */
  pinned: "left" | undefined;
}

export interface DrawerProps<T> {
  id: string | null;
  /** The records as listed behind the drawer, for previous and next. */
  list: T[];
  onNavigate: (id: string | null) => void;
  onEdit: (record: T) => void;
}

export interface FormProps<T> {
  open: boolean;
  /** The record to edit; left out to add a new one. */
  record?: T;
  onClose: () => void;
}

export const byText =
  <T,>(get: (row: T) => string | null | undefined) =>
  (a: T, b: T) =>
    (get(a) ?? "").localeCompare(get(b) ?? "");

/** The page for one kind of record: status tabs, filters, table and actions. */
export function ListView<T extends Row>({
  title,
  schema,
  all,
  loading,
  error,
  notice,
  stores,
  onStatusChange,
  getColumns,
  editable = true,
  hrefOf,
  intro,
  actions,
  renderBulk,
  renderDrawer,
  renderForm,
  renderImport,
}: {
  title: string;
  schema: ListSchema<T>;
  all: T[];
  loading: boolean;
  error: string | null;
  /** A problem that leaves the list usable. */
  notice?: string | null;
  /** What the page shows; the Refresh button loads all of it again. */
  stores: Refreshable[];
  onStatusChange: (id: string, status: string) => Promise<unknown>;
  /** The first column names the record and cannot be hidden. */
  getColumns: (context: ColumnContext) => ListColumn<T>[];
  /** Whether rows have a button that opens the form for them. */
  editable?: boolean;
  /** The page a record opens. Without it, records open in the drawer. */
  hrefOf?: (row: T) => string;
  /** Shown between the page head and the list. */
  intro?: React.ReactNode;
  /** More buttons for the page head. */
  actions?: React.ReactNode;
  /** Buttons for the selected records; also offers to select every match. */
  renderBulk?: (selected: T[], clear: () => void) => React.ReactNode;
  renderDrawer?: (props: DrawerProps<T>) => React.ReactNode;
  renderForm: (props: FormProps<T>) => React.ReactNode;
  renderImport?: (props: {
    open: boolean;
    onClose: () => void;
  }) => React.ReactNode;
}) {
  const { message, modal } = App.useApp();
  const router = useRouter();
  const isWide = Grid.useBreakpoint().md;
  const [plural, singular] = schema.nouns;
  const hiddenKey = `${plural}.hiddenColumns`;

  // Filters live in the URL, so a filtered list can be bookmarked and shared.
  // Next.js reports URL changes with a delay, which would lose fast typing, so
  // the current query is kept here and follows the URL once that has settled.
  const urlQuery = useSearchParams().toString();
  const [query, setQuery] = useState(urlQuery);
  useEffect(() => {
    const current = new URLSearchParams(window.location.search).toString();
    if (urlQuery === current) setQuery(urlQuery);
  }, [urlQuery]);
  const filters = useMemo(
    () => parseFilters(schema, new URLSearchParams(query)),
    [schema, query],
  );
  const viewId = new URLSearchParams(query).get("view");

  const [form, setForm] = useState<{ open: boolean; record?: T }>({
    open: false,
  });
  const [selected, setSelected] = useState<string[]>([]);
  const [page, setPage] = useState({ current: 1, size: 25 });
  const [sort, setSort] = useState<{
    key?: string;
    order?: "ascend" | "descend";
  }>({});
  const [hidden, setHidden] = useState<string[]>([]);
  const [importing, setImporting] = useState(false);
  const [bulkSaving, setBulkSaving] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(hiddenKey) ?? "[]");
      if (Array.isArray(saved)) setHidden(saved);
    } catch {
      // Storage is unavailable or unreadable: show every column.
    }
  }, [hiddenKey]);

  const toggleColumn = (key: string) => {
    const next = hidden.includes(key)
      ? hidden.filter((k) => k !== key)
      : [...hidden, key];
    setHidden(next);
    try {
      localStorage.setItem(hiddenKey, JSON.stringify(next));
    } catch {
      // The choice then lasts for this visit only.
    }
  };

  const navigate = (nextFilters: Partial<Filters>, view: string | null) => {
    const next = filtersToParams(nextFilters);
    if (view) next.set("view", view);
    const nextQuery = next.toString();
    setQuery(nextQuery);
    window.history.replaceState(
      null,
      "",
      nextQuery ? `?${nextQuery}` : schema.path,
    );
  };
  const setFilters = (next: Partial<Filters>) => {
    // Never leave rows selected that the new filters may hide.
    setSelected([]);
    setPage((p) => ({ ...p, current: 1 }));
    navigate(next, viewId);
  };
  const setStatus = (status: string[]) =>
    setFilters({ ...filters, facets: { ...filters.facets, status } });
  const openRow = (id: string | null) => {
    const row = hrefOf && all.find((r) => r.id === id);
    if (row) router.push(hrefOf(row));
    else navigate(filters, id);
  };
  const addRecord = () => setForm({ open: true });

  const columns = getColumns({
    open: openRow,
    pinned: isWide ? "left" : undefined,
  });

  const compare = columns.find((c) => c.key === sort.key)?.compare;
  const filtered = useMemo(
    () => applyFilters(schema, all, filters),
    [schema, all, filters],
  );
  // Sorted here, not in the table, so the drawer and the export share the order.
  const rows = compare
    ? [...filtered].sort((a, b) =>
        sort.order === "descend" ? compare(b, a) : compare(a, b),
      )
    : filtered;

  const statusCounts = useMemo(() => {
    const list = applyFilters(schema, all, filters, "status");
    const counts = countFacet(list, schema.facets.status);
    const extra = counts
      .filter((c) => !schema.statuses.some((s) => s.value === c.value))
      .map((c) => c.value);
    return {
      total: list.length,
      tabs: [...schema.statuses.map((s) => s.value), ...extra].map((value) => ({
        value,
        label: counts.find((c) => c.value === value)?.label ?? labelOf(value),
        count: counts.find((c) => c.value === value)?.count ?? 0,
      })),
    };
  }, [schema, all, filters]);

  const setStatusOfSelected = async (status: string) => {
    setBulkSaving(true);
    const failed: string[] = [];
    const queue = [...selected];
    const worker = async () => {
      for (let id = queue.shift(); id; id = queue.shift()) {
        try {
          await onStatusChange(id, status);
        } catch {
          failed.push(id);
        }
      }
    };
    await Promise.all(Array.from({ length: 5 }, worker));
    setBulkSaving(false);
    // Whatever failed stays selected, ready to retry.
    setSelected(failed);
    const done = selected.length - failed.length;
    if (failed.length) {
      message.error(
        `${done} updated, ${failed.length} failed and are still selected.`,
      );
    } else {
      message.success(`${done} set to ${labelOf(status)}`);
    }
  };

  const chosen = new Set(selected);
  const selectedRows = selected.length
    ? all.filter((row) => chosen.has(row.id))
    : [];

  const changeStatusOfSelected = (status: string) => {
    if (selected.length <= 100) return void setStatusOfSelected(status);
    modal.confirm({
      title: `Set ${selected.length.toLocaleString()} ${plural} to ${labelOf(status)}?`,
      okText: "Set status",
      onOk: () => void setStatusOfSelected(status),
    });
  };

  if (error && !all.length) {
    return (
      <LoadError
        what={title}
        error={error}
        loading={loading}
        onRetry={() => stores.forEach((s) => void s.refresh())}
      />
    );
  }

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>{title}</h1>
          <p aria-live="polite">
            {loading && !all.length
              ? `Loading ${plural}`
              : rows.length === all.length
                ? `${all.length} in total`
                : `${rows.length} of ${all.length} match`}
          </p>
        </div>
        <div className="page-actions">
          {actions}
          <RefreshButton stores={stores} />
          <Popover
            trigger="click"
            placement="bottomRight"
            content={
              <div className="column-list">
                {columns.slice(1).map((c) => (
                  <Checkbox
                    key={c.key}
                    checked={!hidden.includes(c.key)}
                    onChange={() => toggleColumn(c.key)}
                  >
                    {c.name}
                  </Checkbox>
                ))}
              </div>
            }
          >
            <Button icon={<SettingOutlined />}>Columns</Button>
          </Popover>
          {renderImport && (
            <Button
              icon={<UploadOutlined />}
              onClick={() => setImporting(true)}
            >
              Import CSV
            </Button>
          )}
          <Button
            icon={<DownloadOutlined />}
            disabled={!rows.length}
            onClick={() => downloadCsv(schema, rows)}
          >
            Export
          </Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={addRecord}>
            Add {singular}
          </Button>
        </div>
      </header>

      {error && (
        <p className="stale">Refresh failed, showing earlier data. {error}</p>
      )}
      {notice && <p className="stale">{notice}</p>}
      {intro}

      <div className="status-tabs" role="group" aria-label="Filter by status">
        <button
          type="button"
          aria-pressed={!filters.facets.status.length}
          onClick={() => setStatus([])}
        >
          <span>All</span>
          <b>
            <CountUp value={statusCounts.total} />
          </b>
          <i className="share" />
        </button>
        {statusCounts.tabs.map((tab) => (
          <button
            key={tab.value}
            type="button"
            style={{ "--c": statusOf(tab.value).color } as React.CSSProperties}
            aria-pressed={filters.facets.status.includes(tab.value)}
            onClick={() => setStatus([tab.value])}
          >
            <span>
              <StatusDot value={tab.value} /> {tab.label}
            </span>
            <b>
              <CountUp value={tab.count} />
            </b>
            <i
              className="share"
              style={{
                transform: `scaleX(${statusCounts.total ? tab.count / statusCounts.total : 0})`,
              }}
            />
          </button>
        ))}
      </div>

      <div className="panel">
        <FilterBar
          schema={schema}
          rows={all}
          filters={filters}
          onChange={(patch) => setFilters({ ...filters, ...patch })}
          onClear={() => setFilters({})}
        />

        {selected.length > 0 && (
          <div className="bulk-bar">
            <strong>{selected.length.toLocaleString()} selected</strong>
            {renderBulk?.(selectedRows, () => setSelected([]))}
            <Dropdown
              trigger={["click"]}
              disabled={bulkSaving}
              menu={{
                items: schema.statuses.map((s) => ({
                  key: s.value,
                  label: s.label,
                  icon: <StatusDot value={s.value} />,
                })),
                onClick: ({ key }) => changeStatusOfSelected(key),
              }}
            >
              <Button size="small" loading={bulkSaving}>
                Set status
              </Button>
            </Dropdown>
            <Button
              size="small"
              onClick={() =>
                downloadCsv(
                  schema,
                  rows.filter((row) => chosen.has(row.id)),
                )
              }
            >
              Export selected
            </Button>
            {renderBulk && selected.length < rows.length && (
              <Button
                size="small"
                type="link"
                onClick={() => setSelected(rows.map((row) => row.id))}
              >
                Select all {rows.length.toLocaleString()}
              </Button>
            )}
            <Button size="small" type="text" onClick={() => setSelected([])}>
              Clear selection
            </Button>
          </div>
        )}

        {loading && !all.length ? (
          <div className="table-skeleton" aria-hidden>
            {Array.from({ length: 9 }, (_, i) => (
              <div key={i}>
                <i />
                <i />
                <i />
                <i />
              </div>
            ))}
          </div>
        ) : (
          <Table<T>
            rowKey="id"
            dataSource={rows}
            tableLayout="fixed"
            scroll={{ x: "max-content" }}
            columns={[
              ...columns
                .filter((c) => !hidden.includes(c.key))
                .map(({ name, compare: sortable, ...column }) => ({
                  ...column,
                  title: name,
                  sorter: Boolean(sortable),
                  sortOrder: sort.key === column.key ? sort.order : null,
                })),
              ...(editable
                ? [
                    {
                      key: "actions",
                      width: 56,
                      fixed: isWide ? ("right" as const) : undefined,
                      render: (_: unknown, row: T) => (
                        <Tooltip title="Edit">
                          <Button
                            type="text"
                            aria-label={`Edit ${row.name}`}
                            icon={<EditOutlined />}
                            onClick={(e) => {
                              e.stopPropagation();
                              setForm({ open: true, record: row });
                            }}
                          />
                        </Tooltip>
                      ),
                    },
                  ]
                : []),
            ]}
            rowSelection={{
              selectedRowKeys: selected,
              onChange: (keys) => setSelected(keys as string[]),
              preserveSelectedRowKeys: true,
              columnWidth: 44,
            }}
            onRow={(row) => ({ onClick: () => openRow(row.id) })}
            rowClassName="record-row"
            onChange={(pagination, _, sorter) => {
              const s = Array.isArray(sorter) ? sorter[0] : sorter;
              setSort(
                s?.order ? { key: String(s.columnKey), order: s.order } : {},
              );
              setPage({
                current: pagination.current ?? 1,
                size: pagination.pageSize ?? 25,
              });
            }}
            pagination={{
              current: page.current,
              pageSize: page.size,
              showSizeChanger: true,
              pageSizeOptions: [25, 50, 100],
              showTotal: (total, [from, to]) => `${from}–${to} of ${total}`,
            }}
            locale={{
              emptyText: (
                <Empty
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  description={
                    all.length
                      ? `No ${plural} match these filters.`
                      : `No ${plural} yet.`
                  }
                >
                  {all.length ? (
                    <Button onClick={() => setFilters({})}>
                      Clear filters
                    </Button>
                  ) : (
                    <Button type="primary" onClick={addRecord}>
                      Add {singular}
                    </Button>
                  )}
                </Empty>
              ),
            }}
          />
        )}
      </div>

      {renderDrawer?.({
        id: viewId,
        list: rows,
        onNavigate: openRow,
        onEdit: (record) => setForm({ open: true, record }),
      })}
      {renderImport?.({ open: importing, onClose: () => setImporting(false) })}
      {renderForm({
        ...form,
        onClose: () => setForm((f) => ({ ...f, open: false })),
      })}
    </div>
  );
}
