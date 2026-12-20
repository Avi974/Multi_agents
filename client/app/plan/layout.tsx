import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Plan My Trip - Wayfarer AI",
  description: "Multi-agent travel planning tailored to your journey",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
