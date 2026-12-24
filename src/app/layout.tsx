import type { Metadata, Viewport } from "next";
import { Inter, Noto_Sans_Bengali } from "next/font/google";
import { Toaster } from "sonner";
import { LanguageProvider } from "@/lib/i18n";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const notoBengali = Noto_Sans_Bengali({
  variable: "--font-noto-bengali",
  subsets: ["bengali"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Moto Bae Garage | Motorcycle Service & Genuine Parts",
    template: "%s | Moto Bae Garage",
  },
  description:
    "Trusted motorcycle repair, diagnostics, periodic maintenance, and genuine spare parts in Dhaka, Bangladesh.",
};

export const viewport: Viewport = {
  themeColor: "#09090b",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${notoBengali.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-white text-zinc-950 font-sans selection:bg-zinc-900/10 selection:text-zinc-950">
        <LanguageProvider>{children}</LanguageProvider>
        <Toaster position="top-right" richColors theme="light" />
      </body>
    </html>
  );
}
