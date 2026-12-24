import "@fontsource-variable/open-sans/wdth.css";
import "./globals.css";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SessionProvider } from "../components/session.tsx";

export const metadata: Metadata = {
  title: "Collateral Value Assurance",
};

export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>): React.JSX.Element {
  return (
    <html lang="en">
      <body>
        <SessionProvider>{children}</SessionProvider>
      </body>
    </html>
  );
}
