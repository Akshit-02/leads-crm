"use client";

import { FilterOutlined, SearchOutlined } from "@ant-design/icons";
import {
  Badge,
  Button,
  DatePicker,
  Input,
  Popover,
  Segmented,
  Select,
  Tag,
} from "antd";
import type { InputRef } from "antd";
import dayjs from "dayjs";
import { useEffect, useMemo, useRef } from "react";
import {
  applyFilters,
  countFacet,
  facetLabel,
  type Filters,
  type ListSchema,
  type Row,
} from "@/lib/filters";
import { formatDate } from "@/lib/format";

interface Props<T extends Row> {
  schema: ListSchema<T>;
  rows: T[];
  filters: Filters;
  onChange: (patch: Partial<Filters>) => void;
  onClear: () => void;
}

function FacetSelect<T extends Row>({
  name,
  schema,
  rows,
  filters,
  onChange,
}: Props<T> & { name: string }) {
  const facet = schema.facets[name];
  const { label } = facet;
  const chosen = filters.facets[name];
  const options = useMemo(() => {
    const counts = countFacet(applyFilters(schema, rows, filters, name), facet);
    // Keep chosen values listed even when the other filters leave none.
    const missing = chosen
      .filter((v) => !counts.some((c) => c.value === v))
      .map((value) => ({
        value,
        label: facetLabel(rows, facet, value),
        count: 0,
      }));
    return [...counts, ...missing];
  }, [schema, rows, filters, name, facet, chosen]);

  return (
    <Select
      mode="multiple"
      className="facet"
      aria-label={label}
      placeholder={label}
      value={chosen}
      onChange={(value) =>
        onChange({ facets: { ...filters.facets, [name]: value } })
      }
      options={options}
      showSearch={{ optionFilterProp: "label" }}
      maxTagCount={0}
      maxTagPlaceholder={`${label}: ${chosen.length}`}
      popupMatchSelectWidth={240}
      optionRender={(option) => (
        <span className="facet-option">
          <span>{option.label}</span>
          <span>{option.data.count}</span>
        </span>
      )}
    />
  );
}

export function FilterBar<T extends Row>(props: Props<T>) {
  const { schema, rows, filters, onChange, onClear } = props;
  // Status has its own row of tabs, which already shows the choice.
  const facets = Object.entries(schema.facets).filter(
    ([key]) => key !== "status",
  );
  const search = useRef<InputRef>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (
        e.key !== "/" ||
        e.metaKey ||
        e.ctrlKey ||
        target.closest("input, textarea, [contenteditable], .ant-drawer")
      )
        return;
      e.preventDefault();
      search.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const setPresence = (key: string, value: string) =>
    onChange({
      has: [
        ...filters.has.filter((k) => k !== key),
        ...(value === "has" ? [key] : []),
      ],
      missing: [
        ...filters.missing.filter((k) => k !== key),
        ...(value === "missing" ? [key] : []),
      ],
    });

  const moreCount =
    filters.has.length +
    filters.missing.length +
    (filters.from || filters.to ? 1 : 0);

  const chips: { key: string; label: string; remove: () => void }[] = [
    ...facets.flatMap(([key, facet]) =>
      filters.facets[key].map((value) => ({
        key: `${key}:${value}`,
        label: `${facet.label}: ${facetLabel(rows, facet, value)}`,
        remove: () =>
          onChange({
            facets: {
              ...filters.facets,
              [key]: filters.facets[key].filter((v) => v !== value),
            },
          }),
      })),
    ),
    ...filters.has.map((key) => ({
      key: `has:${key}`,
      label: `Has ${schema.presence[key].label}`,
      remove: () => setPresence(key, "any"),
    })),
    ...filters.missing.map((key) => ({
      key: `missing:${key}`,
      label: `Missing ${schema.presence[key].label}`,
      remove: () => setPresence(key, "any"),
    })),
  ];
  if (filters.from || filters.to) {
    chips.push({
      key: "added",
      label: `Added ${[
        filters.from && `from ${formatDate(`${filters.from}T00:00`)}`,
        filters.to && `to ${formatDate(`${filters.to}T00:00`)}`,
      ]
        .filter(Boolean)
        .join(" ")}`,
      remove: () => onChange({ from: "", to: "" }),
    });
  }

  const more = (
    <div className="more-filters">
      <h4>Details</h4>
      {Object.entries(schema.presence).map(([key, { label }]) => (
        <div key={key} className="presence">
          <span>{label}</span>
          <Segmented
            size="small"
            aria-label={label}
            value={
              filters.has.includes(key)
                ? "has"
                : filters.missing.includes(key)
                  ? "missing"
                  : "any"
            }
            onChange={(value) => setPresence(key, value)}
            options={[
              { value: "any", label: "Any" },
              { value: "has", label: "Has" },
              { value: "missing", label: "Missing" },
            ]}
          />
        </div>
      ))}
      <h4>Date added</h4>
      <DatePicker.RangePicker
        allowEmpty={[true, true]}
        format="D MMM YYYY"
        value={[
          filters.from ? dayjs(filters.from) : null,
          filters.to ? dayjs(filters.to) : null,
        ]}
        onChange={(range) =>
          onChange({
            from: range?.[0]?.format("YYYY-MM-DD") ?? "",
            to: range?.[1]?.format("YYYY-MM-DD") ?? "",
          })
        }
      />
    </div>
  );

  return (
    <div className="filter-bar">
      <div className="filter-row">
        <Input
          ref={search}
          className="search"
          allowClear
          prefix={<SearchOutlined />}
          suffix={filters.q ? undefined : <kbd>/</kbd>}
          aria-label={`Search ${schema.nouns[0]}`}
          placeholder={schema.searchHint}
          value={filters.q}
          onChange={(e) => onChange({ q: e.target.value })}
        />
        {facets.map(([key]) => (
          <FacetSelect key={key} name={key} {...props} />
        ))}
        <Popover content={more} trigger="click" placement="bottomRight">
          <Badge count={moreCount} size="small" color="#2f5bea">
            <Button icon={<FilterOutlined />}>More filters</Button>
          </Badge>
        </Popover>
      </div>
      {chips.length > 0 && (
        <div className="chips">
          {chips.map((chip) => (
            <Tag
              key={chip.key}
              closable={{ "aria-label": `Remove filter ${chip.label}` }}
              onClose={(e) => {
                e.preventDefault();
                chip.remove();
              }}
            >
              {chip.label}
            </Tag>
          ))}
          <Button type="link" size="small" onClick={onClear}>
            Clear all
          </Button>
        </div>
      )}
    </div>
  );
}
