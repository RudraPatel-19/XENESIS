import type { Metadata } from "next";
import "@fontsource/anton/latin-400.css";
import "@fontsource-variable/space-grotesk/index.css";
import "@fontsource/orbitron/latin-900.css";
import "./globals.css";
import "./landing.css";
import "./portal.css";
import { Provider } from "@/components/Store";
export const metadata: Metadata = {
  title: "XENESIS | LDRP-ITR Gandhinagar",
  description:
    "Play. Compete. Connect. Discover campus games, manage your team and track your match schedule at Xenesis.",
};
export const dynamic = "force-dynamic";
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Provider>{children}</Provider>
      </body>
    </html>
  );
}
