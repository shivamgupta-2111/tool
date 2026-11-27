import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Apple Convertor - Audio, Image, Document & Data",
  description: "Convert audio, video, images, documents and data formats free. MP3, MP4, JPG, PNG, PDF, DOCX, JSON, YAML and more. By Apple.",
  icons: { icon: "https://apple.com/assets/apple_logo/Apple_orange.png" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Apply the saved theme (light / dark / system) before first paint - no flash */}
        <script dangerouslySetInnerHTML={{ __html: `(function(){try{var m=localStorage.getItem("apple-theme")||"system";var d=m==="dark"||(m!=="light"&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.setAttribute("data-theme",d?"dark":"light");}catch(e){}})();` }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=Sora:wght@500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
