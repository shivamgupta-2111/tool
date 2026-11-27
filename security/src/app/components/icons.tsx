// components/icons.tsx
// Small, consistent stroke icon set (24×24 grid, currentColor) used by the
// header mega-menu, footer and the Security tools panel.

export type IconName =
  | "compress" | "fileEdit" | "merge" | "split" | "scan" | "image" | "doc" | "braces"
  | "eraser" | "form" | "pen" | "shield" | "spark" | "hash" | "id" | "sort"
  | "lock" | "badge" | "key" | "password" | "fileLock" | "fileCheck" | "droplet"
  | "chevron" | "arrow" | "external" | "close" | "grid" | "mail" | "search" | "convert" | "wave"
  | "alert" | "check" | "upload" | "download" | "copy" | "loader" | "user" | "bolt" | "globe" | "trash"
  | "video" | "file" | "eye" | "tag" | "info" | "folder" | "table" | "list" | "dice" | "refresh" | "sliders" | "unlock";

const P: Record<IconName, string[]> = {
  compress: ["M4 14h6v6", "M20 10h-6V4", "M14 10l7-7", "M3 21l7-7"],
  fileEdit: ["M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z", "M14 3v5h5", "M9 17v-2l4.5-4.5 2 2L11 17z"],
  merge: ["M7 4v5a5 5 0 0 0 5 5", "M17 4v5a5 5 0 0 1-5 5v6"],
  split: ["M12 4v6", "M12 10l-5 5v5", "M12 10l5 5v5"],
  scan: ["M4 8V5a1 1 0 0 1 1-1h3", "M16 4h3a1 1 0 0 1 1 1v3", "M20 16v3a1 1 0 0 1-1 1h-3", "M8 20H5a1 1 0 0 1-1-1v-3", "M8 10h8", "M8 14h5"],
  image: ["M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z", "M4 16l5-5 4 4 2-2 5 5", "M15.5 8.5h.01"],
  doc: ["M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z", "M14 3v5h5", "M9 13h6", "M9 17h6"],
  braces: ["M8 4H7a2 2 0 0 0-2 2v4l-2 2 2 2v4a2 2 0 0 0 2 2h1", "M16 4h1a2 2 0 0 1 2 2v4l2 2-2 2v4a2 2 0 0 1-2 2h-1"],
  eraser: ["M8 20h12", "M4.6 15.4l9.2-9.2a2 2 0 0 1 2.8 0l2.2 2.2a2 2 0 0 1 0 2.8L11.6 18.4a2 2 0 0 1-1.4.6H8.4a2 2 0 0 1-1.4-.6l-2.4-2.4a.8.8 0 0 1 0-.6z", "M9 11l5 5"],
  form: ["M6 4h12a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z", "M9 9h6", "M9 13h6", "M9 17h3"],
  pen: ["M3 21c3 0 5-1 7-3", "M16 4l4 4-9.5 9.5-5 1 1-5z", "M14 6l4 4"],
  shield: ["M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6z"],
  spark: ["M12 3v4", "M12 17v4", "M3 12h4", "M17 12h4", "M6 6l2.5 2.5", "M15.5 15.5L18 18", "M6 18l2.5-2.5", "M15.5 8.5L18 6"],
  hash: ["M5 9h14", "M5 15h14", "M10 4L8 20", "M16 4l-2 16"],
  id: ["M4 6h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1z", "M7 10h5", "M7 14h8", "M16 10h1"],
  sort: ["M4 6h7", "M4 12h10", "M4 18h13", "M19 4v14", "M16.5 15.5L19 18l2.5-2.5"],
  lock: ["M5 11h14a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1z", "M8 11V7a4 4 0 0 1 8 0v4", "M12 15v2"],
  badge: ["M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6z", "M9 12l2 2 4-4"],
  key: ["M4 15.5a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0", "M10 13l9-9", "M16 7l2 2", "M13.5 9.5l1.5 1.5"],
  password: ["M4 7h16a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z", "M7.5 12h.01", "M12 12h.01", "M16.5 12h.01"],
  fileLock: ["M13 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h4", "M13 3v5h5v3", "M14 15h7v6h-7z", "M15.5 15v-1.5a2 2 0 0 1 4 0V15"],
  fileCheck: ["M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z", "M14 3v5h5", "M9 14.5l2 2 4-4"],
  droplet: ["M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z", "M9.5 14.5a2.5 2.5 0 0 0 2.5 2.5"],
  chevron: ["M6 9l6 6 6-6"],
  arrow: ["M5 12h14", "M13 6l6 6-6 6"],
  external: ["M14 4h6v6", "M20 4l-9 9", "M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"],
  close: ["M6 6l12 12", "M18 6L6 18"],
  grid: ["M4 4h6v6H4z", "M14 4h6v6h-6z", "M4 14h6v6H4z", "M14 14h6v6h-6z"],
  search: ["M4 11a7 7 0 1 0 14 0a7 7 0 1 0-14 0", "M20 20l-4-4"],
  convert: ["M4 9h14l-3.5-3.5", "M20 15H6l3.5 3.5"],
  wave: ["M3 12h1.5", "M7 8.5v7", "M11 5v14", "M15 8v8", "M19 10.5v3", "M21 12h0"],
  alert: ["M12 4l9 16H3z", "M12 10v4", "M12 17h.01"],
  check: ["M5 12.5l4.5 4.5L19 7"],
  upload: ["M12 15V4", "M7.5 8.5L12 4l4.5 4.5", "M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"],
  download: ["M12 4v11", "M7.5 10.5L12 15l4.5-4.5", "M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"],
  copy: ["M9 9h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V10a1 1 0 0 1 1-1z", "M5 15H4.5a.5.5 0 0 1-.5-.5V4a1 1 0 0 1 1-1h10.5a.5.5 0 0 1 .5.5V4"],
  loader: ["M12 3a9 9 0 1 0 9 9"],
  user: ["M8 8a4 4 0 1 0 8 0a4 4 0 1 0-8 0", "M4 20c1.5-3.5 4.5-5 8-5s6.5 1.5 8 5"],
  bolt: ["M13 3L5 14h6l-1 7 8-11h-6z"],
  globe: ["M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0", "M3 12h18", "M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9s1-6.5 3.5-9z"],
  trash: ["M4 7h16", "M10 11v6", "M14 11v6", "M6 7l1 12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-12", "M9 7V4h6v3"],
  video: ["M4 6h11a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1z", "M16 10l5-3v10l-5-3"],
  file: ["M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z", "M14 3v5h5"],
  eye: ["M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z", "M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0"],
  tag: ["M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z", "M7.5 7.5h.01"],
  info: ["M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0", "M12 11v5", "M12 8h.01"],
  folder: ["M3 7a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"],
  table: ["M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z", "M3 10h18", "M3 15h18", "M10 5v14"],
  list: ["M9 6h11", "M9 12h11", "M9 18h11", "M4.5 6h.01", "M4.5 12h.01", "M4.5 18h.01"],
  dice: ["M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z", "M8.5 8.5h.01", "M15.5 15.5h.01", "M12 12h.01", "M15.5 8.5h.01", "M8.5 15.5h.01"],
  refresh: ["M20 11a8 8 0 0 0-14.5-4.5L4 8", "M4 4v4h4", "M4 13a8 8 0 0 0 14.5 4.5L20 16", "M20 20v-4h-4"],
  sliders: ["M4 6h10", "M18 6h2", "M14 4v4", "M4 12h4", "M12 12h8", "M8 10v4", "M4 18h12", "M20 18h0", "M16 16v4"],
  unlock: ["M5 11h14a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1z", "M8 11V7a4 4 0 0 1 7.5-2", "M12 15v2"],
  mail: ["M4 6h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1z", "M3.5 7l8.5 6 8.5-6"],
};

export function Icon({ name, size = 18, stroke = 1.8, className, spin }: { name: IconName; size?: number; stroke?: number; className?: string; spin?: boolean }) {
  return (
    <svg
      width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round"
      aria-hidden="true" focusable="false" className={className}
      style={{ flexShrink: 0, display: "block", animation: spin ? "spin .8s linear infinite" : undefined }}
    >
      {P[name].map((d, i) => <path key={i} d={d} />)}
    </svg>
  );
}
