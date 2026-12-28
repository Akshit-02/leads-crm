"use client";

import {
  CheckOutlined,
  PauseOutlined,
  PlayCircleOutlined,
} from "@ant-design/icons";
import { App, Button } from "antd";
import { useState } from "react";
import { statusProblem } from "@/lib/campaigns";
import type { CampaignRow } from "@/lib/lists";
import { useData } from "./DataProvider";

/** Changes the status of a campaign, unless the campaign is not ready for it. */
export function useCampaignStatus() {
  const { campaigns } = useData();
  return async (id: string, status: string) => {
    const campaign = campaigns.rows.find((c) => c.id === id);
    const problem = campaign && statusProblem(campaign, status);
    if (problem) throw new Error(problem);
    return campaigns.update(id, { status });
  };
}

const START = { status: "ACTIVE", icon: <PlayCircleOutlined /> };
const COMPLETE = {
  status: "COMPLETED",
  label: "Complete",
  icon: <CheckOutlined />,
};

/** The first step is the one to take next. */
const stepsFrom = (status: string | null) => {
  if (status === "ACTIVE")
    return [
      { status: "PAUSED", label: "Pause", icon: <PauseOutlined /> },
      COMPLETE,
    ];
  if (status === "PAUSED") return [{ ...START, label: "Resume" }, COMPLETE];
  if (status === "COMPLETED") return [{ ...START, label: "Restart" }];
  return [{ ...START, label: "Start" }];
};

/** Buttons that start, pause, resume and complete a campaign. */
export function CampaignSteps({
  campaign,
  compact,
}: {
  campaign: CampaignRow;
  /** Only the next step, as a small button. */
  compact?: boolean;
}) {
  const { message } = App.useApp();
  const changeStatus = useCampaignStatus();
  const [saving, setSaving] = useState<string | null>(null);

  const change = async (status: string) => {
    setSaving(status);
    try {
      await changeStatus(campaign.id, status);
    } catch (e) {
      message.error((e as Error).message);
    } finally {
      setSaving(null);
    }
  };

  const steps = stepsFrom(campaign.status);
  return (compact ? steps.slice(0, 1) : steps).map((step) => (
    <Button
      key={step.status}
      size={compact ? "small" : "medium"}
      icon={step.icon}
      loading={saving === step.status}
      disabled={saving !== null && saving !== step.status}
      onClick={(e) => {
        e.stopPropagation();
        void change(step.status);
      }}
    >
      {step.label}
    </Button>
  ));
}

/** Which of the chosen contacts will be left out of a campaign, and why. */
export function SkippedNote({ skipped }: { skipped: string[] }) {
  if (!skipped.length) return null;
  return (
    <div className="skipped">
      <p>These will not be added:</p>
      <ul>
        {skipped.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </div>
  );
}

export const contactsText = (count: number) =>
  `${count.toLocaleString()} ${count === 1 ? "contact" : "contacts"}`;
