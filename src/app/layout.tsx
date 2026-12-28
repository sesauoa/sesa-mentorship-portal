import type { Metadata } from "next";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource/jetbrains-mono/500.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "SESA Mentorship", template: "%s · SESA Mentorship" },
  description: "The SESA mentorship programme: ask anything, no name attached.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
