import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Apple Password Generator - Security Toolkit",
  description: "Password Generator - part of the Apple Security Toolkit.",
};
export default function L({ children }: { children: React.ReactNode }) {
  return <html lang="en" data-tool="password" >
    <body>{children}</body>
  </html>;
}
