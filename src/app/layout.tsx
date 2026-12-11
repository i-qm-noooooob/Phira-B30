import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Phira B30 — Community Rating",
  description: "Community B30 rankings for Phira players."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="vi"><body>{children}</body></html>;
}
