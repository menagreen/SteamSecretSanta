import type { Metadata } from "next";
import { Suspense } from "react";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import { NavbarServer } from "@/components/NavbarServer";
import { Navbar } from "@/components/Navbar";
import "./globals.css";

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Intercambio Steam | Amigo secreto navideño",
  description:
    "Organiza tu intercambio navideño en Steam con listas de deseos sincronizadas y rangos de precio automáticos.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${fraunces.variable} ${plusJakarta.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-[var(--bg)] text-[var(--text)]">
        <Suspense fallback={<Navbar user={null} />}>
          <NavbarServer />
        </Suspense>
        <main className="flex-1">{children}</main>
      </body>
    </html>
  );
}
