import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

const mona = localFont({
  src: "./fonts/mona-sans.woff2",
  weight: "200 900",
  declarations: [{ prop: "font-stretch", value: "75% 125%" }],
  variable: "--font-mona",
});

export const metadata: Metadata = {
  title: "Eighteen Ladders: a scale workstation",
  applicationName: "Eighteen Ladders",
  description:
    "Switch between 18 scales in 12 keys while the accompaniment follows. Play, juggle, build and recognise them by ear.",
};

export const viewport: Viewport = { themeColor: "#161618", viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={mona.variable}>
      <body>{children}</body>
    </html>
  );
}
