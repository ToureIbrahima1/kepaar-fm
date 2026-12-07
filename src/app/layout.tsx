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

/**
 * Tout le site est rendu à la demande à partir de la base : aucune page n'est figée
 * pendant la construction (qui n'a pas accès aux vraies données).
 */
export const dynamic = "force-dynamic";

const description =`Site officiel de ${site.name}, ${site.frequency}, radio communautaire et islamique basée à ${site.location.city}, au ${site.location.country}. ${site.tagline}.`;

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} – ${site.frequency} | ${site.tagline}`,
    template: `%s | ${site.name} ${site.frequency}`,
  },
  description,
  applicationName: site.name,
  openGraph: {
    type: "website",
    locale: "fr_SN",
    siteName: site.name,
    title: `${site.name} – ${site.frequency}`,
    description,
    // Logo officiel, servi tel quel (jamais modifié ni décliné).
    images: [{ url: site.logo.src, width: site.logo.width, height: site.logo.height, alt: site.logo.alt }],
  },
  twitter: { card: "summary", title: `${site.name} – ${site.frequency}`, description },
};

/**
 * Mise en page racine, commune à tout le projet (polices, langue, couleurs).
 * L'habillage du site public (en-tête, pied de page) est dans app/(site)/layout.tsx ;
 * l'espace d'administration (app/admin/) a sa propre interface.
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
