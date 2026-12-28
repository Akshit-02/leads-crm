"use client";

import {
  AppstoreOutlined,
  MailOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  SendOutlined,
  ShopOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import { App, ConfigProvider, Tooltip } from "antd";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSidebar } from "@/lib/sidebar";
import { DataProvider, useData } from "./DataProvider";

const theme = {
  token: {
    colorPrimary: "#2f5bea",
    colorInfo: "#2f5bea",
    colorLink: "#2f5bea",
    colorText: "#17203a",
    colorTextSecondary: "#56617d",
    colorTextTertiary: "#69748f",
    colorTextPlaceholder: "#8a94ab",
    colorBorder: "#d5dcec",
    colorBorderSecondary: "#e8ecf6",
    colorBgLayout: "#f3f6fd",
    colorBgMask: "rgba(23, 32, 58, 0.28)",
    borderRadius: 10,
    controlHeight: 38,
    fontFamily: "var(--font-sans), system-ui, sans-serif",
    motionDurationMid: "0.25s",
    motionDurationSlow: "0.4s",
  },
  components: {
    Table: {
      headerBg: "#f8faff",
      headerColor: "#56617d",
      headerSplitColor: "transparent",
      headerSortActiveBg: "#eef3ff",
      headerSortHoverBg: "#eef3ff",
      bodySortBg: "#fbfcff",
      rowHoverBg: "#f5f8ff",
      rowSelectedBg: "#edf2ff",
      rowSelectedHoverBg: "#e4ebff",
      cellPaddingBlock: 13,
    },
    Button: {
      primaryShadow: "0 6px 16px -6px rgba(47, 91, 234, 0.55)",
      defaultShadow: "none",
    },
  },
};

const NAV = [
  { href: "/companies", label: "Companies", icon: <ShopOutlined /> },
  { href: "/contacts", label: "Contacts", icon: <TeamOutlined /> },
  { href: "/campaigns", label: "Campaigns", icon: <SendOutlined /> },
  { href: "/senders", label: "Senders", icon: <MailOutlined /> },
  { href: "/overview", label: "Overview", icon: <AppstoreOutlined /> },
];

function Sidebar() {
  const pathname = usePathname();
  const { companies, contacts, campaigns, senders } = useData();
  const { collapsed, toggle } = useSidebar();
  const activeIndex = NAV.findIndex((item) => pathname.startsWith(item.href));
  const counts: Record<string, number> = {
    "/companies": companies.rows.length,
    "/contacts": contacts.rows.length,
    "/campaigns": campaigns.rows.length,
    "/senders": senders.rows.length,
  };
  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand-mark" aria-hidden>
          Z
        </span>
        <span className="sidebar-text">Zspace Leads</span>
      </div>
      <nav aria-label="Main">
        {activeIndex >= 0 && (
          <span
            className="nav-marker"
            aria-hidden
            style={{ "--i": activeIndex } as React.CSSProperties}
          />
        )}
        {NAV.map((item) => {
          const active = pathname.startsWith(item.href);
          return (
            <Tooltip
              key={item.href}
              title={collapsed && item.label}
              placement="right"
            >
              <Link
                href={item.href}
                className={active ? "nav-item active" : "nav-item"}
                aria-current={active ? "page" : undefined}
              >
                {item.icon}
                <span className="sidebar-text">{item.label}</span>
                {counts[item.href] > 0 && (
                  <span className="nav-count">{counts[item.href]}</span>
                )}
              </Link>
            </Tooltip>
          );
        })}
      </nav>
      <Tooltip title={collapsed && "Expand sidebar"} placement="right">
        <button
          type="button"
          className="nav-item sidebar-toggle"
          aria-expanded={!collapsed}
          onClick={toggle}
        >
          {collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
          <span className="sidebar-text">
            {collapsed ? "Expand sidebar" : "Collapse sidebar"}
          </span>
        </button>
      </Tooltip>
    </aside>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <ConfigProvider theme={theme}>
      <App>
        <DataProvider>
          <div className="glow" aria-hidden />
          <div className="shell">
            <Sidebar />
            <main className="main">{children}</main>
          </div>
        </DataProvider>
      </App>
    </ConfigProvider>
  );
}
