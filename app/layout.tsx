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
  metadataBase: new URL("https://eighteen-ladders.vercel.app"),
  title: "Eighteen Ladders: scales, chords and beats",
  applicationName: "Eighteen Ladders",
  description:
    "Learn 18 scales on piano, guitar and flute, 18 beats on the drums, 18 taals on the tabla and 18 moves on the DJ console. Play them, build them, recognise them by ear, and see where each one comes from.",
};

export const viewport: Viewport = { themeColor: "#161618", viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={mona.variable}>
      <body>{children}</body>
    </html>
  );
}
