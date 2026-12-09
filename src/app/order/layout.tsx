import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Preserve Your Family's Heritage — ForeverMemoirs",
  description:
    "Start with a single $49 photograph restoration or commission a complete documentary film. Backed by our Love It Or $0 pledge on every restoration.",
};

export default function OrderLayout({ children }: { children: React.ReactNode }) {
  return children;
}
