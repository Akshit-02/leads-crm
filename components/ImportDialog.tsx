"use client";

import {
  ArrowRightOutlined,
  CheckCircleFilled,
  DownloadOutlined,
  InboxOutlined,
  MinusCircleOutlined,
} from "@ant-design/icons";
import {
  Alert,
  Button,
  Checkbox,
  Modal,
  Progress,
  Radio,
  Segmented,
  Select,
  Steps,
  Table,
  Upload,
} from "antd";
import { useEffect, useMemo, useRef, useState } from "react";
import { createCompany, updateCompany, type Company } from "@/lib/companies";
import { createContact, updateContact, type Contact } from "@/lib/contacts";
import { downloadCells } from "@/lib/format";
import {
  FIELDS,
  guessMapping,
  MAX_ROWS,
  planCompanies,
  planContacts,
  readCsv,
  templateRows,
  type CsvRow,
  type ImportKind,
  type OnDuplicate,
  type PlannedRow,
} from "@/lib/import";
import { CountUp } from "./CountUp";
import { useData } from "./DataProvider";

const PARALLEL = 5;
const NOUNS = {
  companies: ["company", "companies"],
  contacts: ["contact", "contacts"],
} as const;

const count = (n: number, [one, many]: readonly [string, string]) =>
  `${n.toLocaleString("en")} ${n === 1 ? one : many}`;

const OUTCOMES = {
  add: { label: "Add", color: "#0f9272" },
  fill: { label: "Update", color: "#2f5bea" },
  skip: { label: "Skip", color: "#64748b" },
  invalid: { label: "Can't import", color: "#d9485f" },
};

interface Result {
  added: number;
  filled: number;
  newCompanies: number;
  /** Rows that were meant to be saved and were not, with the reason. */
  failed: { row: CsvRow; reason: string }[];
}

async function inParallel<T>(items: T[], work: (item: T) => Promise<void>) {
  const queue = [...items];
  const worker = async () => {
    for (let item = queue.shift(); item; item = queue.shift()) await work(item);
  };
  await Promise.all(Array.from({ length: PARALLEL }, worker));
}

export function ImportDialog({
  open,
  kind,
  onClose,
}: {
  open: boolean;
  kind: ImportKind;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <Modal
      open={open}
      onCancel={onClose}
      width={920}
      title={`Import ${kind} from a CSV file`}
      footer={null}
      destroyOnHidden
      closable={!busy}
      keyboard={!busy}
      mask={{ closable: false }}
    >
      <Importer kind={kind} onClose={onClose} onBusy={setBusy} />
    </Modal>
  );
}

function Importer({
  kind,
  onClose,
  onBusy,
}: {
  kind: ImportKind;
  onClose: () => void;
  onBusy: (busy: boolean) => void;
}) {
  const { companies, contacts } = useData();
  const fields = FIELDS[kind];
  const noun = NOUNS[kind];

  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");
  const [table, setTable] = useState<CsvRow[]>([]);
  const [hasHeader, setHasHeader] = useState(true);
  const [mapping, setMapping] = useState<(string | null)[]>([]);
  const [companyId, setCompanyId] = useState<string>();
  const [onDuplicate, setOnDuplicate] = useState<OnDuplicate>("skip");
  const [createCompanies, setCreateCompanies] = useState(true);
  const [show, setShow] = useState<"all" | PlannedRow["outcome"]>("all");
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [result, setResult] = useState<Result | null>(null);
  const stopped = useRef(false);
  const running = progress.total > 0 && !result;

  useEffect(() => {
    onBusy(running);
    if (!running) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [running, onBusy]);

  const { headers, rows } = useMemo(() => {
    const width = table.reduce((n, row) => Math.max(n, row.cells.length), 0);
    return {
      headers: Array.from(
        { length: width },
        (_, i) => (hasHeader && table[0]?.cells[i]) || `Column ${i + 1}`,
      ),
      rows: hasHeader ? table.slice(1) : table,
    };
  }, [table, hasHeader]);

  /** Starts the matching over, for a new file or a change of header row. */
  const load = (nextTable: CsvRow[], header: boolean) => {
    const width = nextTable.reduce(
      (n, row) => Math.max(n, row.cells.length),
      0,
    );
    const names = Array.from({ length: width }, (_, i) =>
      header ? (nextTable[0].cells[i] ?? "") : "",
    );
    setTable(nextTable);
    setHasHeader(header);
    setMapping(
      guessMapping(fields, names, header ? nextTable.slice(1) : nextTable),
    );
  };

  const pickFile = async (file: File) => {
    setError(null);
    try {
      const next = await readCsv(file);
      if (next.length > MAX_ROWS + 1) {
        throw new Error(
          `The file has ${next.length.toLocaleString("en")} rows. Split it into files of ${MAX_ROWS.toLocaleString("en")} or fewer.`,
        );
      }
      load(next, true);
      setFileName(file.name);
      setStep(1);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const namesCompany =
    mapping.includes("company") || mapping.includes("companyWebsite");
  const missing = !(mapping.includes("name") || mapping.includes("firstName"))
    ? "Choose the column that holds the name."
    : kind === "contacts" && !namesCompany && !companyId
      ? "Choose the column that holds the company, or pick one company for the whole file."
      : !rows.length
        ? "The file has no rows below its header."
        : null;

  // The plan is fixed once the import starts: records arriving in the app
  // while it runs must not turn the remaining rows into duplicates.
  const fresh = useMemo(() => {
    if (step !== 2) return null;
    return kind === "companies"
      ? planCompanies(rows, mapping, companies.rows, onDuplicate)
      : planContacts(
          rows,
          mapping,
          companies.rows,
          contacts.rows,
          onDuplicate,
          {
            companyId: namesCompany ? undefined : companyId,
            createCompanies,
          },
        );
  }, [
    step,
    kind,
    rows,
    mapping,
    companies.rows,
    contacts.rows,
    onDuplicate,
    namesCompany,
    companyId,
    createCompanies,
  ]);

  const run = async () => {
    if (!fresh) return;
    const work = fresh.rows.filter(
      (r) => r.outcome === "add" || r.outcome === "fill",
    );
    const wanted = new Set(work.map((r) => r.newCompany));
    const toCreate = fresh.newCompanies.filter((c) => wanted.has(c.key));
    const tally: Result = { added: 0, filled: 0, newCompanies: 0, failed: [] };
    const savedCompanies: Company[] = [];
    const savedContacts: Contact[] = [];
    const companyIds = new Map<string, string>();
    const step = () => setProgress((p) => ({ ...p, done: p.done + 1 }));

    stopped.current = false;
    setProgress({ done: 0, total: work.length + toCreate.length });
    setStep(3);

    await inParallel(toCreate, async ({ key, name, website }) => {
      if (stopped.current) return;
      try {
        const saved = await createCompany({ name, website, status: "NEW" });
        companyIds.set(key, saved.id);
        savedCompanies.push(saved);
        tally.newCompanies++;
      } catch {
        // Its contacts are reported as failed below.
      }
      step();
    });

    await inParallel(
      work,
      async ({ row, input, outcome, existingId, newCompany }) => {
        const fail = (reason: string) => tally.failed.push({ row, reason });
        if (stopped.current) return void fail("Import was stopped");
        const id = newCompany ? companyIds.get(newCompany) : input.companyId;
        try {
          if (kind === "companies") {
            savedCompanies.push(
              outcome === "fill"
                ? await updateCompany(existingId!, input)
                : await createCompany(input),
            );
          } else if (outcome === "fill") {
            savedContacts.push(await updateContact(existingId!, input));
          } else if (id) {
            savedContacts.push(
              await createContact({ ...input, companyId: id }),
            );
          } else {
            throw new Error("Its company could not be created");
          }
          if (outcome === "fill") tally.filled++;
          else tally.added++;
        } catch (e) {
          fail((e as Error).message);
        }
        step();
      },
    );

    companies.merge(savedCompanies);
    contacts.merge(savedContacts);
    tally.failed.sort((a, b) => a.row.line - b.row.line);
    setResult(tally);
  };

  const downloadRows = (
    name: string,
    list: { row: CsvRow; reason: string }[],
  ) =>
    downloadCells(name, [
      [...headers, "Reason"],
      ...list.map(({ row, reason }) => [
        ...headers.map((_, i) => row.cells[i] ?? ""),
        reason,
      ]),
    ]);

  const tally = { add: 0, fill: 0, skip: 0, invalid: 0 };
  for (const row of fresh?.rows ?? []) tally[row.outcome]++;
  const duplicates = fresh?.rows.filter((r) => r.duplicate).length ?? 0;

  return (
    <div className="import">
      <Steps
        size="small"
        current={step}
        items={["Upload", "Match columns", "Review", "Import"].map((title) => ({
          title,
        }))}
      />

      {step === 0 && (
        <div className="import-step">
          <Upload.Dragger
            accept=".csv,.tsv,.txt,text/csv"
            showUploadList={false}
            beforeUpload={(file) => {
              void pickFile(file);
              return false;
            }}
          >
            <p className="import-drop-icon">
              <InboxOutlined />
            </p>
            <p className="import-drop-title">
              Drop a CSV file here, or click to choose one
            </p>
            <p className="import-muted">
              Any column names and order will do. You match them in the next
              step.
            </p>
          </Upload.Dragger>
          {error && <Alert type="error" showIcon title={error} />}
          <div className="import-foot">
            <Button
              icon={<DownloadOutlined />}
              onClick={() =>
                downloadCells(`${kind}-template.csv`, templateRows(kind))
              }
            >
              Download a template
            </Button>
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="import-step">
          <div className="import-bar">
            <div>
              <strong>{fileName}</strong>
              <p className="import-muted">
                {count(rows.length, ["row", "rows"])},{" "}
                {mapping.filter(Boolean).length} of{" "}
                {count(headers.length, ["column", "columns"])} matched
              </p>
            </div>
            <Checkbox
              checked={hasHeader}
              onChange={(e) => load(table, e.target.checked)}
            >
              First row has column names
            </Checkbox>
          </div>

          <div className="map-list">
            <div className="map-row map-head">
              <span>Column in your file</span>
              <span />
              <span>Goes into</span>
            </div>
            {headers.map((header, i) => {
              const samples = rows
                .flatMap((row) => row.cells[i] || [])
                .slice(0, 3);
              return (
                <div key={i} className={mapping[i] ? "map-row" : "map-row off"}>
                  <div className="map-column">
                    <b className="clip" title={header}>
                      {header}
                    </b>
                    <span
                      className="clip import-muted"
                      title={samples.join("\n")}
                    >
                      {samples.join("  ·  ") || "Empty column"}
                    </span>
                  </div>
                  {mapping[i] ? (
                    <ArrowRightOutlined className="map-on" />
                  ) : (
                    <MinusCircleOutlined />
                  )}
                  <Select
                    allowClear
                    aria-label={`Field for column ${header}`}
                    placeholder="Don't import"
                    value={mapping[i] ?? undefined}
                    onChange={(key?: string) =>
                      setMapping((m) =>
                        m.map((k, j) => (j === i ? (key ?? null) : k)),
                      )
                    }
                    showSearch={{ optionFilterProp: "label" }}
                    options={fields.map((f) => ({
                      value: f.key,
                      label: f.label,
                      disabled:
                        !f.multiple &&
                        mapping.some((k, j) => k === f.key && j !== i),
                    }))}
                  />
                </div>
              );
            })}
          </div>

          {kind === "contacts" && !namesCompany && (
            <label className="import-company">
              <span>No column holds the company. Add all contacts to:</span>
              <Select
                aria-label="Company for all contacts"
                placeholder="Choose a company"
                value={companyId}
                onChange={setCompanyId}
                showSearch={{ optionFilterProp: "label" }}
                options={companies.rows
                  .map((c) => ({
                    value: c.id,
                    label: c.name || "Unnamed company",
                  }))
                  .sort((a, b) => a.label.localeCompare(b.label))}
              />
            </label>
          )}

          <div className="import-foot">
            <Button onClick={() => setStep(0)}>Choose another file</Button>
            <span className="import-problem">{missing}</span>
            <Button
              type="primary"
              disabled={
                Boolean(missing) || companies.starting || contacts.starting
              }
              onClick={() => {
                setShow("all");
                setStep(2);
              }}
            >
              Review
            </Button>
          </div>
        </div>
      )}

      {step === 2 && fresh && (
        <div className="import-step">
          {(companies.error || contacts.error) && (
            <Alert
              type="warning"
              showIcon
              title="Your existing records did not fully load, so some duplicates may be missed. Refresh the list first."
            />
          )}
          {duplicates > 0 && (
            <div className="import-choice">
              <span>
                {count(duplicates, [
                  "row is a duplicate",
                  "rows are duplicates",
                ])}
                . What should happen to {duplicates === 1 ? "it" : "them"}?
              </span>
              <Radio.Group
                value={onDuplicate}
                onChange={(e) => {
                  setOnDuplicate(e.target.value);
                  setShow("all");
                }}
                options={[
                  { value: "skip", label: "Skip" },
                  { value: "fill", label: "Fill in missing details" },
                  { value: "add", label: "Add anyway" },
                ]}
              />
            </div>
          )}
          {fresh.newCompanies.length > 0 && (
            <div className="import-choice">
              <span>
                {count(fresh.newCompanies.length, [
                  "company in the file is",
                  "companies in the file are",
                ])}{" "}
                not in your list yet.
              </span>
              <Radio.Group
                value={createCompanies}
                onChange={(e) => {
                  setCreateCompanies(e.target.value);
                  setShow("all");
                }}
                options={[
                  { value: true, label: "Create" },
                  { value: false, label: "Leave out their contacts" },
                ]}
              />
            </div>
          )}

          <Segmented
            value={show}
            onChange={setShow}
            options={[
              { value: "all" as const, label: `All ${fresh.rows.length}` },
              ...(["add", "fill", "skip", "invalid"] as const)
                .filter((key) => tally[key])
                .map((key) => ({
                  value: key,
                  label: `${OUTCOMES[key].label} ${tally[key]}`,
                })),
            ]}
          />
          <Table<PlannedRow>
            size="small"
            rowKey={(r) => r.row.line}
            dataSource={fresh.rows.filter(
              (r) => show === "all" || r.outcome === show,
            )}
            pagination={{
              defaultPageSize: 8,
              showSizeChanger: false,
              hideOnSinglePage: true,
            }}
            tableLayout="fixed"
            scroll={{ x: 640 }}
            columns={[
              { title: "Row", width: 60, render: (_, r) => r.row.line },
              {
                title: "Name",
                width: 180,
                ellipsis: true,
                render: (_, r) => r.name || <span className="blank">–</span>,
              },
              {
                title: kind === "companies" ? "Website" : "Company",
                width: 170,
                ellipsis: true,
                render: (_, r) => r.detail || <span className="blank">–</span>,
              },
              {
                title: "Result",
                width: 124,
                render: (_, r) => (
                  <span
                    className="outcome"
                    style={
                      {
                        "--c": OUTCOMES[r.outcome].color,
                      } as React.CSSProperties
                    }
                  >
                    {OUTCOMES[r.outcome].label}
                  </span>
                ),
              },
              { title: "Notes", render: (_, r) => r.notes.join(". ") },
            ]}
          />

          <div className="import-foot">
            <Button onClick={() => setStep(1)}>Back</Button>
            <span className="import-problem">
              {!tally.add && !tally.fill && "There is nothing to import."}
            </span>
            <Button
              type="primary"
              disabled={!tally.add && !tally.fill}
              onClick={() => void run()}
            >
              {[
                tally.add && `Add ${count(tally.add, noun)}`,
                tally.fill &&
                  `${tally.add ? "update" : "Update"} ${tally.fill}`,
                createCompanies &&
                  fresh.newCompanies.length &&
                  `create ${count(fresh.newCompanies.length, NOUNS.companies)}`,
              ]
                .filter(Boolean)
                .join(", ") || "Import"}
            </Button>
          </div>
        </div>
      )}

      {step === 3 && !result && (
        <div className="import-step import-center">
          <Progress
            type="circle"
            percent={Math.round(
              (progress.done / Math.max(progress.total, 1)) * 100,
            )}
            strokeColor={{ "0%": "#6c93ff", "100%": "#2f5bea" }}
          />
          <p className="import-drop-title">
            Saving {progress.done} of {progress.total}
          </p>
          <p className="import-muted">Keep this page open until it finishes.</p>
          <Button onClick={() => (stopped.current = true)}>Stop</Button>
        </div>
      )}

      {result && (
        <div className="import-step import-center">
          <CheckCircleFilled
            className="import-done"
            style={{ color: result.failed.length ? "#d07d0c" : "#0f9272" }}
          />
          <p className="import-drop-title">
            {result.failed.length
              ? "Import finished with problems"
              : "Import finished"}
          </p>
          <dl className="import-result">
            <div>
              <dt>Added</dt>
              <dd>
                <CountUp value={result.added} />
              </dd>
            </div>
            {result.filled > 0 && (
              <div>
                <dt>Updated</dt>
                <dd>
                  <CountUp value={result.filled} />
                </dd>
              </div>
            )}
            {result.newCompanies > 0 && (
              <div>
                <dt>New companies</dt>
                <dd>
                  <CountUp value={result.newCompanies} />
                </dd>
              </div>
            )}
            <div>
              <dt>Failed</dt>
              <dd>
                <CountUp value={result.failed.length} />
              </dd>
            </div>
          </dl>
          {result.failed.length > 0 && (
            <>
              <p className="import-muted">
                Row {result.failed[0].row.line}: {result.failed[0].reason}
              </p>
              <Button
                icon={<DownloadOutlined />}
                onClick={() =>
                  downloadRows(`${kind}-failed.csv`, result.failed)
                }
              >
                Download failed rows
              </Button>
            </>
          )}
          <Button type="primary" onClick={onClose}>
            Done
          </Button>
        </div>
      )}
    </div>
  );
}
