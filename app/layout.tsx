import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Big_Shoulders, Onest } from "next/font/google";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import BarreMobile from "@/components/BarreMobile";
import ApercuSurvol from "@/components/ApercuSurvol";
import Annonce from "@/components/Annonce";
import { ACTU_PUBLIEE } from "@/lib/actu";
import { anneeTop } from "@/lib/annee-liens";
import ConsentAnalytics from "@/components/ConsentAnalytics";
import Matomo from "@/components/Matomo";
import NeigeNoel from "@/components/noel/NeigeNoel";
import GestionEffets from "@/components/saison/GestionEffets";
import { CONTACT_EMAIL, ORG_ID, REPO_URL, SITE_URL } from "@/lib/site";
import { SCRIPT_SAISON } from "@/lib/saison";
import "./globals.css";
import "./saison.css";
import "./noel.css";
import "./nouvelan.css";
import "./themes.css";

// Police de toute l'interface (variable, 100 à 900)
const onest = Onest({
  variable: "--font-onest",
  subsets: ["latin"],
});

// Capitales de salle (velours, rendez-vous, chiffres). « Big Shoulders Display »
// est devenue la famille Big Shoulders : l'axe opsz, réglé à 72 dans
// globals.css, redonne la coupe Display. Préchargée : elle est dans le premier
// écran (titres sans logo, Top 10, badges) et, sans métriques de repli connues
// de Next, son arrivée tardive décalait la fiche (CLS 0,11, Lighthouse 29/10).
const bigShoulders = Big_Shoulders({
  variable: "--font-big-shoulders",
  subsets: ["latin"],
  axes: ["opsz"],
});

const DESCRIPTION =
  "Retrouvez chaque jour les nouvelles séries et films disponibles sur Netflix, Prime Video, Disney+, Apple TV, Canal+, HBO Max et Paramount+.";

const jsonLd = [
  {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": ORG_ID,
    name: "StreamActu.fr",
    // Mise en ligne : juin 2026 (premier commit du dépôt le 28 juin 2026)
    foundingDate: "2026-06",
    url: SITE_URL,
    logo: {
      "@type": "ImageObject",
      url: `${SITE_URL}/icones/symbole-512.png`,
      width: 512,
      height: 512,
    },
    description: DESCRIPTION,
    email: CONTACT_EMAIL,
    // Profil vérifiable : le code du site est public
    sameAs: [REPO_URL],
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer support",
      email: CONTACT_EMAIL,
      url: `${SITE_URL}/contact`,
      availableLanguage: "fr",
    },
  },
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    name: "StreamActu.fr",
    url: SITE_URL,
    inLanguage: "fr-FR",
    publisher: { "@id": ORG_ID },
  },
];

export const metadata: Metadata = {
  title: {
    default: "StreamActu.fr — Nouveautés streaming",
    template: "%s | StreamActu.fr",
  },
  description: DESCRIPTION,
  // Grands aperçus d'image autorisés (Google Discover, articles Actu). Une page
  // qui définit ses propres robots (noindex) remplace cette valeur.
  robots: { index: true, follow: true, "max-image-preview": "large" },
  metadataBase: new URL(SITE_URL),
  openGraph: {
    type: "website",
    locale: "fr_FR",
    siteName: "StreamActu.fr",
    title: "StreamActu.fr — Nouveautés streaming",
    description: DESCRIPTION,
    images: [
      {
        url: "/og-default.png",
        width: 1200,
        height: 630,
        alt: "StreamActu.fr — Nouveautés streaming",
      },
    ],
  },
  // Format de carte seulement : X reprend og:title, og:description et
  // og:image de chaque page. Un titre ici s'imposait à toutes les pages.
  twitter: {
    card: "summary_large_image",
  },
  // Pas de canonical ici : il serait hérité par toutes les pages qui ne le
  // redéfinissent pas, les faisant passer pour des doublons de l'accueil.
  // (les pages qui définissent leur propre `alternates` perdent le lien RSS :
  // sans conséquence, sa découverte se fait via l'accueil et le footer)
  alternates: {
    types: { "application/rss+xml": "/flux.xml" },
  },
  icons: {
    apple: "/icones/symbole-apple-touch-180.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#0A0A0B",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const anneeTopSeries = await anneeTop("serie");
  return (
    // suppressHydrationWarning : le script de saison pose data-saison avant l'hydratation
    <html
      lang="fr"
      className={`${onest.variable} ${bigShoulders.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* Thème de Noël : pose data-saison="noel" avant le premier affichage (lib/saison.ts) */}
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_SAISON }} />
      </head>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <Header />
        {/* En-tête fixe : le contenu commence dessous. Les pages qui ouvrent
            sur une scène éclairée (une, fiches) remontent sous l'en-tête. */}
        <main className="flex-1 pt-entete">{children}</main>
        <Footer />
        <BarreMobile
          explorer={[
            { href: `/top/series-${anneeTopSeries}`, label: "Tops", icone: "top" },
            { href: "/genre/policier", label: "Genres", icone: "grille" },
            ...(ACTU_PUBLIEE ? [{ href: "/actu", label: "Actu", icone: "actu" as const }] : []),
            { href: "/guides", label: "Guides", icone: "livre" },
            { href: "/lieux-de-tournage", label: "Lieux de tournage", icone: "carte" },
          ]}
          plaisir={[
            { href: "/jeux", label: "Jeux", icone: "jeu" },
            { href: "/surprise", label: "À la surprise", icone: "de" },
            { href: "/retrouver", label: "Retrouver un titre", icone: "loupeIA" },
          ]}
        />
        <ApercuSurvol />
        <NeigeNoel />
        <GestionEffets />
        <Annonce />
        {/* GA4 derrière consentement CNIL — inerte si NEXT_PUBLIC_GA_ID absent */}
        {process.env.NEXT_PUBLIC_GA_ID && (
          <ConsentAnalytics gaId={process.env.NEXT_PUBLIC_GA_ID} />
        )}
        {/* Matomo sans cookie, hors consentement — inerte si les variables sont absentes */}
        {process.env.NEXT_PUBLIC_MATOMO_URL && process.env.NEXT_PUBLIC_MATOMO_SITE_ID && (
          <Suspense fallback={null}>
            <Matomo
              url={process.env.NEXT_PUBLIC_MATOMO_URL}
              siteId={process.env.NEXT_PUBLIC_MATOMO_SITE_ID}
            />
          </Suspense>
        )}
      </body>
    </html>
  );
}
