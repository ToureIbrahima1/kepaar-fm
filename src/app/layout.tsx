import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { site } from "@/config/site";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: `${site.name} ${site.frequency} | ${site.tagline}`,
    template: `%s | ${site.name} ${site.frequency}`,
  },
  description: `Site officiel de ${site.name}, ${site.frequency}, radio islamique basée à ${site.location.city}, au ${site.location.country}. ${site.tagline}.`,
};

/**
 * Mise en page racine, commune à tout le projet (polices, langue, couleurs).
 * L'habillage du site public (en-tête, pied de page) est dans app/(site)/layout.tsx,
 * pour que le futur espace administrateur (app/admin/) ait sa propre interface.
 */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  );
}
