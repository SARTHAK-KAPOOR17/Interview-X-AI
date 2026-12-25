import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { InterviewProvider } from "@/context/InterviewContext";
import AppChrome from "@/components/AppChrome";

export const metadata: Metadata = {
  title: "InterviewX AI - Advanced Adversarial Engineering Interview Simulator",
  description:
    "Next-generation AI interview preparation with live video rooms, P0 engineering crisis simulations, and forensic Resume Truth Map analysis.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900 antialiased selection:bg-blue-100 selection:text-blue-900">
        <AuthProvider>
          <InterviewProvider>
            <div className="flex min-h-screen flex-col bg-slate-50">
              <AppChrome>{children}</AppChrome>
            </div>
          </InterviewProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
