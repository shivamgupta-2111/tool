import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Apple ULID Generator - Security Toolkit",
  description: "ULID Generator - part of the Apple Security Toolkit.",
};
export default function L({ children }: { children: React.ReactNode }) {
  return <html lang="en" data-tool="ulid" >
    <body>{children}</body>
  </html>;
}
