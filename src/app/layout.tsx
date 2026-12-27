import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { InterviewProvider } from "@/context/InterviewContext";
import AppChrome from "@/components/AppChrome";
import { THEME_SCRIPT } from "@/components/theme-script";

// The width axis gives the headlines their wide film-title shape.
const mona = localFont({
  src: "./fonts/mona-sans.woff2",
  variable: "--font-mona",
  weight: "200 900",
  declarations: [{ prop: "font-stretch", value: "75% 125%" }],
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "InterviewX AI: practise interviews out loud", template: "%s | InterviewX AI" },
  description: "Practise technical interviews with an AI interviewer that asks about your resume, listens to your answers and shows you what to improve.",
};
export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // The script below sets the theme before React starts, so <html> differs from what the server sent.
    <html lang="en" data-theme="light" suppressHydrationWarning className={`h-full ${mona.variable}`}>
      <head><script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} /></head>
      <body className="flex min-h-full flex-col font-sans antialiased selection:bg-lamp selection:text-night">
        <AuthProvider>
          <InterviewProvider>
            <AppChrome>{children}</AppChrome>
          </InterviewProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
