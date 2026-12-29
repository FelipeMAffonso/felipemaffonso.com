import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "@fontsource/alfa-slab-one"; // the poster-title slab serif, self-hosted
import "./globals.css";
import { Providers } from "@/components/Providers";
import { Nav } from "@/components/Nav";
import { FooterLine } from "@/components/FooterLine";
import { OnlyIn } from "@/components/look/LookProvider";
import { Dress, LookLayers } from "@/components/look/Dress";
import { LOOK_SCRIPT } from "@/lib/looks";

const SITE_DESCRIPTION =
  "Felipe M. Affonso. Assistant Professor of Marketing at Oklahoma State University. Research on consumer decision-making, human-technology interactions, and health/environmental policy.";

export const metadata: Metadata = {
  metadataBase: new URL("https://felipemaffonso.com"),
  title: {
    default: "Felipe M. Affonso",
    template: "%s | Felipe M. Affonso",
  },
  description: SITE_DESCRIPTION,
  icons: { icon: "/favicon.svg" },
  alternates: { canonical: "/" },
  verification: {
    // preserved exactly — losing this drops Google Search Console ownership
    google: "x66T2PCnYUqNbY4DC-jw_Y0M7glCv8RBEzie2C69vps",
  },
};

// Microsoft Clarity — preserved exactly (project wexegoktgd)
const CLARITY_SCRIPT = `(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window, document, "clarity", "script", "wexegoktgd");`;


export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`} suppressHydrationWarning>
      <head>
        {/* the chosen look (lib/looks.ts), before the first paint */}
        <script dangerouslySetInnerHTML={{ __html: LOOK_SCRIPT }} />
      </head>
      <body>
        {/* The CV download is prefetched on every page so it opens instantly.
            The /cv/ viewer itself is static images and needs no warming. */}
        <link rel="prefetch" href="/files/cv.pdf" />

        {/* analytics: rendered into the static HTML */}
        <script dangerouslySetInnerHTML={{ __html: CLARITY_SCRIPT }} />

        <Providers>
          <LookLayers />
          <Nav />
          {children}
          <footer className="footer-line">
            <OnlyIn look="site"><FooterLine /></OnlyIn>
            <Dress place="footer" />
          </footer>
        </Providers>

        {/* Cloudflare Web Analytics — preserved exactly */}
        <script
          defer
          src="https://static.cloudflareinsights.com/beacon.min.js"
          data-cf-beacon='{"token": "db16777525f64d0abb899762c3c29b9c"}'
        />
      </body>
    </html>
  );
}
