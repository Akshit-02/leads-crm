import { AntdRegistry } from "@ant-design/nextjs-registry";
import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { AppShell } from "@/components/AppShell";
import { SIDEBAR_SCRIPT } from "@/lib/sidebarScript";
import "./globals.css";

const sans = Geist({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: { default: "Zspace Leads", template: "%s · Zspace Leads" },
  description: "Company leads for Zspace",
  icons: { icon: "/favicon.ico" },
};

export const viewport: Viewport = { themeColor: "#f3f6fd" };

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={sans.variable} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: SIDEBAR_SCRIPT }} />
        <AntdRegistry>
          <AppShell>{children}</AppShell>
        </AntdRegistry>
      </body>
    </html>
  );
}
