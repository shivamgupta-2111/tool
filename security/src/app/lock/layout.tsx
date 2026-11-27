import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Apple Lock Document - Security Toolkit",
  description: "Lock Document - part of the Apple Security Toolkit.",
};
export default function L({ children }: { children: React.ReactNode }) {
  return <html lang="en" data-tool="lock" >
    <body>{children}</body>
  </html>;
}
