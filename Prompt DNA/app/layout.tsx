import type { Metadata } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { ThemeProvider } from "@/components/theme-provider";
import { MotionProvider } from "@/components/motion-provider";

export const metadata: Metadata = {
  title: "PromptDNA",
  description: "Extract reusable visual DNA from any image and generate platform-ready AI prompts.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>): React.ReactElement {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider>
          <MotionProvider>
            <a
              href="#main-content"
              className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-background focus:px-4 focus:py-2 focus:text-sm focus:shadow-panel focus:ring-2 focus:ring-ring"
            >
              Skip to content
            </a>
            <SiteHeader />
            <main id="main-content">{children}</main>
          </MotionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
