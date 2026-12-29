import type { CSSProperties } from "react";
import { ParticleField } from "@/components/ParticleField";
import { PixelPortrait } from "@/components/PixelPortrait";
import { Dress, DressPortrait } from "@/components/look/Dress";
import { OnlyIn } from "@/components/look/LookProvider";

const personLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "Felipe M. Affonso",
  givenName: "Felipe",
  familyName: "Affonso",
  jobTitle: "Assistant Professor of Marketing",
  affiliation: { "@type": "Organization", name: "Oklahoma State University" },
  alumniOf: { "@type": "Organization", name: "University of Florida" },
  url: "https://felipemaffonso.com",
  email: "mailto:felipe.affonso@okstate.edu",
  sameAs: [
    "https://scholar.google.com/citations?user=AcRvZ2AAAAAJ&hl=en",
    "https://github.com/FelipeMAffonso",
    "https://osf.io/4stqk/",
    "https://www.linkedin.com/in/felipemaffonso/",
    "https://twitter.com/felipe_maffonso",
    "https://experts.okstate.edu/felipe.affonso",
  ],
};

export default function Home() {
  return (
    <main className="hero-full">
      <OnlyIn look="site"><ParticleField variant="hero" /></OnlyIn>
      <div className="hero-inner">
        <div className="hero-header enter" style={{ "--enter-i": 0 } as CSSProperties}>
          <h1 className="hero-name" translate="no">Felipe M. Affonso</h1>
          <p className="hero-title">Assistant Professor of Marketing, Oklahoma State University</p>
        </div>
        <div className="hero-grid enter" style={{ "--enter-i": 2 } as CSSProperties}>
          <DressPortrait><PixelPortrait /></DressPortrait>
          <div className="hero-bio">
            <p>
              Felipe M. Affonso is an Assistant Professor of Marketing at Oklahoma State University. He received his Ph.D. in Marketing from the University of Florida. His research focuses on consumer judgment and decision-making, consumer inference-making, human-AI interaction and technology, and health, environment, and policy. His work has been published in leading academic journals, including <em>Trends in Cognitive Sciences</em>, <em>Journal of Consumer Research</em>, <em>Journal of Marketing Research</em>, <em>Journal of Marketing</em>, and <em>Research Policy</em>.
            </p>
          </div>
        </div>
        <Dress place="home" />
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personLd) }} />
    </main>
  );
}
