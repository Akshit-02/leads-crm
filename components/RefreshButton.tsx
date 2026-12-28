"use client";

import { ReloadOutlined } from "@ant-design/icons";
import { App, Button, Tooltip } from "antd";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";

dayjs.extend(relativeTime);

/** The parts of a store that refreshing needs. */
export interface Refreshable {
  loading: boolean;
  /** When the records were read from the database, at the earliest. */
  readAt: string | null;
  /** Resolves to whether it worked. */
  refresh: () => Promise<boolean>;
}

/** Replaces what is shown with live data, and tells how old it is now. */
export function RefreshButton({ stores }: { stores: Refreshable[] }) {
  const { message } = App.useApp();
  const loading = stores.some((s) => s.loading);
  const oldest = stores
    .flatMap((s) => s.readAt ?? [])
    .sort()
    .at(0);

  const refresh = async () => {
    const results = await Promise.all(stores.map((s) => s.refresh()));
    if (results.every(Boolean)) message.success("Now showing live data");
    else message.error("Some data could not be refreshed");
  };

  return (
    <Tooltip
      title={
        oldest
          ? `Data from ${dayjs(oldest).format("D MMM YYYY, HH:mm")}. Select to load live data.`
          : undefined
      }
    >
      <Button
        icon={<ReloadOutlined />}
        loading={loading}
        onClick={() => void refresh()}
      >
        {loading ? "Loading" : "Refresh"}
        {oldest && !loading && (
          <span className="data-age">{dayjs(oldest).fromNow()}</span>
        )}
      </Button>
    </Tooltip>
  );
}
