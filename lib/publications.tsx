import type { CSSProperties, ReactNode } from "react";

/* ============================================================
   Publications — content carried over VERBATIM from research.njk.
   Citations (with bold author), abstracts, DOIs, links, covers,
   button labels/descriptions are unchanged. The panel that renders
   this is a LOCKED design; this file is only the data.
   ============================================================ */

/* "pdf": a PDF of the accepted manuscript hosted on this site (public/files/papers/), for a paper whose
   publisher allows that version on a personal homepage but where no preprint server is used
   (Felipe 2026-11-15: "we dont have a button for a pdf that is hosted on the website") */
export type LinkKind = "journal" | "download" | "pdf" | "osf" | "researchbox" | "github" | "arxiv" | "psyarxiv" | "ssrn";

export type PubLink = {
  kind: LinkKind;
  href: string;
  label: string;
  desc: string;
  download?: boolean;
  /* A link that works only for a while, such as Elsevier's free Share Link (50 days from 2026-11-14 for
     the TICS paper). It is shown in place of href and desc until the moment `until` (written with its
     Central offset); after that href and desc take over by themselves, in the browser (ActionButton in
     components/PublicationsSections.tsx reads the clock) and in every later build. */
  temporary?: { href: string; desc: string; until: string };
};

export type Cover = {
  src: string;
  alt: string;
  w: number;
  h: number;
  style?: CSSProperties;
};

export type Pub = {
  id: string;
  citation: ReactNode;
  links?: PubLink[];
  cover?: Cover;
  abstract: ReactNode;
};

const arxivCoverStyle: CSSProperties = { padding: 8, background: "#fff", boxSizing: "border-box" };

export const preprints: Pub[] = [
  {
    id: "strategic-personalities",
    citation: (
      <>
        <strong>Felipe M. Affonso</strong>, &quot;Large language models converge on competitive rationality but diverge on cooperation across providers and generations,&quot; <em>arXiv</em>.
      </>
    ),
    links: [
      { kind: "arxiv", href: "https://arxiv.org/abs/2604.18596", label: "arXiv", desc: "Preprint with PDF download" },
      { kind: "github", href: "https://felipemaffonso.github.io/strategic-personalities/", label: "Interactive explorer", desc: "Full dataset and dashboard" },
    ],
    cover: { src: "/images/covers/arxiv.jpg", alt: "arXiv", w: 136, h: 202, style: arxivCoverStyle },
    abstract: (
      <>
        <strong>Abstract:</strong> As language models are deployed as autonomous agents that negotiate, cooperate, and compete on behalf of human principals, their strategic dispositions acquire direct economic consequences. Here we show, across 51,906 game-theoretic trials generating 826,990 strategic decisions from 25 large language models spanning seven developers and 38 canonical games, that models converge on competitive and coordination behaviour (coefficient of variation 0.06 for coordination, 0.11 for strategic depth) while diverging 48-fold on cooperation, from 1.5 per cent (GPT-5 Nano) to 71.5 per cent (Claude Opus 4.6). Provider identity is the dominant predictor of cooperative disposition, and this divergence is generationally unstable: OpenAI cooperation fell from 50.3 to 1.5 per cent across four model generations while Google cooperation rose from 8.3 to 56.8 per cent. Endgame analysis reveals that Anthropic frontier models sustain 57 per cent cooperation in the final round of finitely repeated games, where backward induction predicts zero, while the newest Google models cooperate throughout but universally defect when punishment becomes impossible. These strategic personalities are shaped by training pipelines, shift unpredictably across model versions, and cannot be inferred from capability benchmarks, yet they determine the cooperative outcomes of every economic interaction these models mediate. The complete dataset and an interactive explorer for the data are publicly available at <a href="https://felipemaffonso.github.io/strategic-personalities/">felipemaffonso.github.io/strategic-personalities/</a>.
      </>
    ),
  },
  {
    id: "data-quality",
    citation: (
      <>
        Andrew Gordon, David Rothschild, <strong>Felipe M. Affonso</strong>, Justin Sulik, David J. Hauser, Karine Pepin, and Simon Jones, &quot;AI Agent Prevalence and Data Quality Across Multiple Online Sample Providers,&quot; <em>PsyArXiv</em>.
      </>
    ),
    links: [
      { kind: "psyarxiv", href: "https://osf.io/preprints/psyarxiv/pvdjr", label: "PsyArXiv", desc: "Preprint with PDF download" },
      { kind: "osf", href: "https://osf.io/m2asr/overview", label: "Data and code (OSF)", desc: "osf.io/m2asr" },
    ],
    cover: { src: "/images/covers/psyarxiv.png", alt: "PsyArXiv", w: 455, h: 533 },
    abstract: (
      <>
        <strong>Abstract:</strong> Online recruitment platforms have become the dominant infrastructure for behavioral research, yet data quality concerns have acquired new urgency with the emergence of large language models (LLMs). Recent work showing that LLM-based agents can complete surveys while evading standard quality checks has prompted alarm about synthetic respondents infiltrating samples at scale. However, demonstrating agent capability is not equivalent to demonstrating ecosystem-level deployment, and variation in quality among human respondents across platform types may be a more consequential threat. We address both questions in a single pre-registered study: (1) what is the actual prevalence of AI agents across platforms, and (2) how does human data quality vary across structural market segments? We recruited 5,200 respondents across 13 conditions from 10 platforms spanning direct first-party panels, hybrid networks, and marketplace aggregators. Agent detection employed an automated environment check achieving perfect discrimination in pilot testing, plus a secondary battery of six behavioral indicators. Human quality was assessed across seven behavioral dimensions alongside metadata including device type, ecosystem activity, and cost efficiency. Agent detections were concentrated almost exclusively on Amazon MTurk (11–16%), with all other platforms at or below 1%; detected responses showed profiles more consistent with traditional bots than LLM-based agents. Evidence of humans using LLMs to augment answers, particularly on open-ended or difficult items, was consistent with recent work assuming no deployed mitigation. Human data quality varied substantially by platform type, with direct panels outperforming hybrid platforms, which outperformed marketplace platforms, across nearly all measures, an effect several times larger than that of agents or LLM-augmentation. Cost-efficiency analyses revealed direct panels, despite higher nominal costs, were most economical once quality thresholds were applied. The field&apos;s most pressing data quality challenge remains systematic variation in human respondent quality by platform type, not AI agent infiltration.
      </>
    ),
  },
  {
    id: "vertical-tacit-collusion",
    citation: (
      <>
        <strong>Felipe M. Affonso</strong>, &quot;Vertical Tacit Collusion in AI-Mediated Markets,&quot; <em>arXiv</em>.
      </>
    ),
    links: [
      { kind: "arxiv", href: "https://arxiv.org/abs/2601.03061", label: "arXiv", desc: "Preprint with PDF download" },
      { kind: "osf", href: "https://osf.io/dfgvn/?view_only=2abf097e6c6b40629a5db00decdfc93e", label: "Data and code (OSF)", desc: "osf.io/dfgvn" },
    ],
    cover: { src: "/images/covers/arxiv.jpg", alt: "arXiv", w: 136, h: 202, style: arxivCoverStyle },
    abstract: (
      <>
        <strong>Abstract:</strong> AI shopping agents are being deployed to hundreds of millions of consumers, creating a new intermediary between platforms, sellers, and buyers. We identify a novel market failure: vertical tacit collusion, where platforms controlling rankings and sellers controlling product descriptions independently learn to exploit documented AI cognitive biases. Using multi-agent simulation calibrated to empirical measurements of large language model biases, we show that joint exploitation produces consumer harm more than double what would occur if strategies were independent. This super-additive harm arises because platform ranking determines which products occupy bias-triggering positions while seller manipulation determines conversion rates. Unlike horizontal algorithmic collusion, vertical tacit collusion requires no coordination and evades antitrust detection because harm emerges from aligned incentives rather than agreement. Our findings identify an urgent regulatory gap as AI shopping agents reach mainstream adoption.
      </>
    ),
  },
];

export const journals: Pub[] = [
  {
    /* Conditionally accepted at TiCS, 2026-10-13 (decision on TICS-D-26-00180R1); accepted 2026-10-20; online
       with its DOI in November 2026, not yet in an issue. The buttons came on 2026-11-15 (below); until then it
       had the abstract only. Citation as in the cv repo; abstract verbatim from
       the R2 manuscript submitted 2026-10-17 and accepted 2026-10-20 (research-intelligent-machine-delegation,
       tics/output/SUBMISSION_PACKAGE_R2/Manuscript.docx, read with pandoc); it replaced the R1 abstract on
       2026-11-13 (Felipe: the abstract has an example in the first sentence). */
    id: "human-ai-delegation",
    /* Placeholder cover until the issue cover exists (Felipe 2026-10-20): the TiCS logo tile with the Cell
       Press logo, built by scripts/build-placeholder-covers.py. */
    cover: { src: "/images/covers/tics-placeholder.svg", alt: "Trends in Cognitive Sciences", w: 760, h: 1000 },
    /* Felipe 2026-11-15. Journal website: Elsevier's free Share Link until Dec 31, 2026 (it expires about
       Jan 3), then the DOI. PDF: the accepted manuscript with Elsevier's CC-BY-NC-ND line and the DOI on its
       cover, which Elsevier allows on a personal homepage at once; no preprint server. Machine-readable: the
       .md built by docs/machine-readable/human-ai-delegation/build.py. */
    links: [
      {
        kind: "journal", href: "https://doi.org/10.1016/j.tics.2026.10.007", label: "Journal website", desc: "Full text",
        temporary: { href: "https://authors.elsevier.com/a/1o6O04sIRvapZe", desc: "Free full text", until: "2026-12-31T00:00:00-06:00" },
      },
      { kind: "pdf", href: "/files/papers/human-ai-delegation-accepted-manuscript.pdf", label: "PDF", desc: "Accepted manuscript" },
      { kind: "download", href: "/files/papers/human-ai-delegation.md", label: "Machine-readable", desc: "Markdown (.md)", download: true },
    ],
    citation: (
      <>
        <strong>Affonso, Felipe M.</strong> and Mark Steyvers (forthcoming), &quot;Interdependent Conditions for Successful Human-AI Delegation,&quot; <em>Trends in Cognitive Sciences</em>.
      </>
    ),
    abstract: (
      <>
        <strong>Abstract:</strong> People increasingly rely on AI systems for consequential tasks, from clinical diagnosis to software development. The gains are real yet difficult to realize reliably. We identify four psychological and structural conditions for successful delegation: accurate human assessment of AI capabilities, calibrated AI uncertainty communication, sustained human monitoring capacity, and compatible task structure. Each condition is well studied, yet we propose that they form an interdependent system in which each one’s effectiveness depends on the state of the others. Because these dependencies are bidirectional, we suggest they can compound over time into virtuous cycles or cascading degradation, and improving any single condition can fail or shift the bottleneck. These dynamics should intensify as AI moves from advisory roles to autonomous agents.
      </>
    ),
  },
  {
    id: "point-vs-range",
    citation: (
      <>
        Shiri, Amin, <strong>Felipe M. Affonso</strong>, and Keith Wilcox (forthcoming), &quot;When Consumers Prefer Point Versus Range Estimates of Product Performance,&quot; <em>Journal of Marketing Research</em>.
      </>
    ),
    links: [
      { kind: "journal", href: "https://doi.org/10.1177/00222437261490921", label: "Journal website", desc: "Full text" },
      { kind: "ssrn", href: "https://papers.ssrn.com/abstract=7495739", label: "SSRN", desc: "Preprint with PDF download" },
      { kind: "download", href: "/files/papers/point-vs-range.md", label: "Machine-readable", desc: "Markdown (.md)", download: true },
    ],
    cover: { src: "/images/covers/point-vs-range.png", alt: "Journal of Marketing Research", w: 1040, h: 1331 },
    abstract: (
      <>
        <strong>Abstract:</strong> Product performance claims play an important role in shaping consumers&apos; purchase decisions. Through six preregistered studies, including one field study, we demonstrate that consumers&apos; preferences for point versus range performance estimates in common comparative purchase settings depend on whether their attention is directed toward the content of the claim or the manner of its presentation. At baseline, consumers focus on what information is communicated and prefer point over range estimates because point estimates convey greater certainty about the expected performance outcome. When consumers&apos; persuasion knowledge is activated, however, they shift attention to how information is communicated. In this mode, the format of the claim, rather than the stated performance figures, becomes informative: range estimates signal brand transparency by acknowledging the natural variability of real-world performance, enhancing perceived trustworthiness and reversing consumer preference. These effects are attenuated when products are evaluated in isolation rather than compared side by side. Collectively, these findings inform both theory and practice by revealing when and why consumers prefer point versus range estimates of product performance.
      </>
    ),
  },
  {
    /* Accepted at JCP, 2026-11-13 (JCP-25-0500, David B. Wooten). Third, below the JMR paper and above the
       JEP:General paper (Felipe 2026-11-13). Online since 2026-11-24, in no issue yet (Crossref, read
       2026-12-27): only the Journal website button, as Felipe asked on 2026-11-15 (issue #6). Abstract verbatim
       from the R3 manuscript submitted 2026-10-20 (research-consumer-sickness-behavior,
       v3_revision/submission/CSB_Manuscript_R3.docx, read with pandoc). Cover: the current JCP issue cover
       (Volume 36, Issue 4, October 2026), which Felipe supplied; it is replaced when the paper's own issue cover
       exists. */
    id: "consumer-sickness-behavior",
    links: [
      { kind: "journal", href: "https://doi.org/10.1002/jcpy.70048", label: "Journal website", desc: "Full text" },
    ],
    cover: { src: "/images/covers/consumer-sickness-behavior.webp", alt: "Journal of Consumer Psychology", w: 595, h: 782 },
    citation: (
      <>
        <strong>Affonso, Felipe M.</strong> (forthcoming), &quot;Consumer Sickness Behavior: A Model for Understanding Consumption During Illness,&quot; <em>Journal of Consumer Psychology</em>.
      </>
    ),
    abstract: (
      <>
        <strong>Abstract:</strong> Illness is a near-universal and economically consequential consumer state, yet consumer theory has no framework for how being sick changes consumption. Prior work has focused on external pandemic responses and not the internal biological state of being sick, and little research connects the biological mechanisms of illness (inflammation, cytokine activation) to systematic change in consumer behavior. Drawing on converging evidence from immunology, neuroscience, and consumer behavior, we develop the Consumer Sickness Behavior (CSB) model. The model proposes that illness activates an adaptive motivational program with three psychological mediators: motivational reprioritization, risk-perception recalibration, and effort-value recalibration. It predicts a distinctive differential-effects pattern, the simultaneous suppression of exploratory and social consumption and amplification of comfort- and safety-seeking, that neither a single feeling state nor fatigue produces. By treating illness as a compound psychological state, in which acute inflammation produces feelings and motivational changes together, CSB explains marketplace patterns that no account based on a single feeling or on fatigue predicts and offers implications for marketing, consumer welfare, and public health.
      </>
    ),
  },
  {
    id: "precise-predictions",
    citation: (
      <>
        Rude, Eitan D., Amin Shiri, <strong>Felipe M. Affonso</strong>, Hal E. Hershfield, and Craig R. Fox (forthcoming), &quot;When Are Less Precise Predictions More Credible?&quot; <em>Journal of Experimental Psychology: General</em>.
      </>
    ),
    /* Title as accepted (APA acceptance letter and the authors' accepted manuscript, 2026-10-12). The DOI is
       registered but may not resolve until the article is published; Felipe asked for it anyway. */
    links: [
      { kind: "journal", href: "https://doi.org/10.1037/xge0002029", label: "Journal website", desc: "Full text" },
      { kind: "psyarxiv", href: "https://osf.io/preprints/psyarxiv/f4yzx_v2", label: "PsyArXiv", desc: "Preprint with PDF download" },
      { kind: "download", href: "/files/papers/precise-predictions.md", label: "Machine-readable", desc: "Markdown (.md)", download: true },
      { kind: "researchbox", href: "https://researchbox.org/3688", label: "Data and code", desc: "researchbox.org/3688" },
    ],
    cover: { src: "/images/covers/precise-predictions.gif", alt: "Journal of Experimental Psychology: General", w: 150, h: 200 },
    abstract: (
      <>
        <strong>Abstract:</strong> People expressing uncertain values frequently offer point predictions or intervals of varying widths (e.g., &quot;I&apos;d say your investment will earn $6,000&quot; versus &quot;I&apos;d say your investment will earn $5,000–$7,000&quot;). Interestingly, prior research has drawn conflicting conclusions concerning the credibility of more versus less precise predictions. We resolve this inconsistency by identifying a key moderator: the perceived nature of uncertainty. Specifically, we find that more precise predictions are more credible under epistemic (&quot;knowable&quot;) uncertainty because they convey the experts&apos; degree of confidence. Under aleatory (&quot;random&quot;) uncertainty, however, less precise predictions are more credible — if they are within reasonable bounds — because they convey experts&apos; assessments of outcome variability. These results inform literatures on both the communication of uncertainty and the interpretation of confidence intervals.
      </>
    ),
  },
  {
    id: "cognitive-traps",
    citation: (
      <>
        <strong>Affonso, Felipe M.</strong> (2026), &quot;Brief Commentary: A Framework for Detecting AI Agents in Online Research,&quot; <em>Journal of Consumer Research</em>, 53 (3), 619–633.
      </>
    ),
    links: [
      { kind: "journal", href: "https://doi.org/10.1093/jcr/ucag006", label: "Journal website", desc: "Open access" },
      { kind: "download", href: "/files/papers/cognitive-traps.md", label: "Machine-readable", desc: "Markdown (.md)", download: true },
      { kind: "osf", href: "https://osf.io/f2jhx/", label: "Data and code (OSF)", desc: "osf.io/f2jhx" },
      { kind: "github", href: "https://FelipeMAffonso.github.io/cognitive-trap-repository", label: "Cognitive trap repository", desc: "Validated traps" },
    ],
    cover: { src: "/images/covers/cognitive-traps.jpg", alt: "Journal of Consumer Research", w: 520, h: 688 },
    abstract: (
      <>
        <strong>Abstract:</strong> Online behavioral research assumes survey responses come from humans, yet vision-enabled AI agents can now autonomously complete surveys by capturing screenshots, processing questions, and submitting responses. Because these agents perceive the same rendered visual content that humans see, traditional detection methods are ineffective. This article introduces the Cognitive Trap Framework: researchers can transform architectural constraints of vision-language models into survey questions where the correct answers are simultaneously difficult for AI agents but easily processed by humans. Six traps derived from computer science benchmarks demonstrate the framework. Against 1,007 human participants (Prolific) and 526 researcher-deployed AI agents (e.g., ChatGPT Agent, Google Project Mariner), cognitive traps detected 97.1% of agents (vs. 2.3% with traditional attention checks), while flagging only 4.1% of humans. Pre-registered replications on Amazon MTurk and CloudResearch Connect demonstrate cross-platform effectiveness, and validation against 34 frontier models spanning two years reveals that model improvement is non-monotonic because each new architecture reconfigures which constraints it resolves and which it introduces. The framework can thus generate new cognitive traps as AI agent models evolve, and a public repository provides researchers with validated traps ready for deployment.
      </>
    ),
  },
  {
    id: "concealing-prices",
    /* no equal-authorship asterisks on the website (Felipe 2026-11-15, "remove the * in the pricing
       paper"); the CV keeps them */
    citation: (
      <>
        <strong>Affonso, Felipe M.</strong>, Amin Shiri, Diego Aparicio, Minzhe Xu, Xiang Wang, Chris Janiszewski, and Marco Bertini (forthcoming), &quot;Concealing Prices: How Delayed Price Disclosure Influences Consumer Purchase Decisions,&quot; <em>Journal of Consumer Research</em>.
      </>
    ),
    links: [
      { kind: "journal", href: "https://doi.org/10.1093/jcr/ucaf051", label: "Journal website", desc: "Full text" },
      { kind: "ssrn", href: "https://papers.ssrn.com/abstract=6610002", label: "SSRN", desc: "Preprint with PDF download" },
      { kind: "download", href: "/files/papers/concealing-prices.md", label: "Machine-readable", desc: "Markdown (.md)", download: true },
      { kind: "osf", href: "https://osf.io/xt42w/", label: "Data and code (OSF)", desc: "osf.io/xt42w" },
    ],
    cover: { src: "/images/covers/concealing-prices.jpg", alt: "Journal of Consumer Research", w: 520, h: 688 },
    abstract: (
      <>
        <strong>Abstract:</strong> This article presents the first systematic empirical investigation into a longstanding question in retail: is it better to display prices upfront or reveal them later in the purchase process? Two large-scale field studies demonstrate that delayed price disclosure can either increase or decrease sales. Supporting laboratory studies reveal that one plausible explanation is that a price delay allows price beliefs to shift consumers&apos; internal reference prices upward or downward, creating either positive or negative price expectation disconfirmations when prices are revealed. When consumers anticipate prices should be expensive (e.g., from premium brands or upscale stores), a price delay allows price beliefs to shift price expectations upward, making purchases more likely when prices are revealed. Conversely, when consumers anticipate prices should be inexpensive (e.g., sales events or discount stores), a price delay allows price beliefs to shift price expectations downward, making purchases less likely when prices are revealed. Our findings offer retailers actionable insights on when to reveal prices to customers. In doing so, the authors contribute to the literature on price obfuscation and challenge the conventional wisdom that shopping experiences should always minimize friction.
      </>
    ),
  },
  {
    id: "space-commons",
    citation: (
      <>
        <strong>Affonso, Felipe M.</strong> (2026), &quot;Behavioral Micro-Foundations for the Space Commons: A Policy Toolkit,&quot; <em>Research Policy</em>, 55 (6), 105511.
      </>
    ),
    links: [
      { kind: "journal", href: "https://doi.org/10.1016/j.respol.2026.105511", label: "Journal website", desc: "Full text" },
      { kind: "ssrn", href: "https://papers.ssrn.com/abstract=6575099", label: "SSRN", desc: "Preprint with PDF download" },
      { kind: "download", href: "/files/papers/behavioral-governance.md", label: "Machine-readable", desc: "Markdown (.md)", download: true },
    ],
    cover: { src: "/images/covers/space-commons.jpg", alt: "Research Policy", w: 576, h: 768 },
    abstract: (
      <>
        <strong>Abstract:</strong> Satellite megaconstellations are transforming the space economy, yet the same commercial expansion that connects remote communities and monitors climate change is contaminating observations from the Hubble Space Telescope, increasing collision risks to irreplaceable scientific assets, and overwhelming governance institutions designed for a handful of state actors. The behavioral forces driving this expansion (status competition, prestige signaling, systematic discounting of long-term costs) are precisely the forces that Cold War-era frameworks fail to address. Because these patterns are predictable, they are also designable. This paper develops the Astro-Economic Behavioral (AEB) Framework, which proposes that the psychological forces producing governance failures can be redirected through choice architecture toward sustainable outcomes without binding enforcement. Three theoretical pillars, Narrative Capital, Conspicuous Exploration, and Behavioral Governance, identify how symbolic value, costly signaling, and decision defaults shape space governance outcomes. These pillars inform four policy instruments that operate through existing international regimes, requiring no new treaty authority: sustainable-practice defaults, a reputational index, loss-framed site designations, and time-bounded safety zones. For each instrument, pre-specified quasi-experimental evaluation designs enable evidence-based iteration. The framework contributes to innovation policy by providing behavioral micro-foundations for governance in emerging sectors where rapid technological change outpaces institutional adaptation.
      </>
    ),
  },
  {
    id: "simple-eco-friendly",
    citation: (
      <>
        Ryu, Soo Yon, <strong>Felipe M. Affonso</strong>, and Aner Sela (2026), &quot;Simple is Eco-Friendly but Complex is Effective: Inferences from Visual Complexity in Package Design,&quot; <em>Journal of Advertising</em>, 55 (3), 382–400.
      </>
    ),
    links: [
      { kind: "journal", href: "https://doi.org/10.1080/00913367.2025.2593659", label: "Journal website", desc: "Full text" },
      { kind: "download", href: "/files/papers/simple-eco-friendly.md", label: "Machine-readable", desc: "Markdown (.md)", download: true },
      { kind: "osf", href: "https://osf.io/h6mk7/overview?view_only=52d694ee66754a8690ceb221d646052f", label: "Data and code (OSF)", desc: "osf.io/h6mk7" },
    ],
    cover: { src: "/images/covers/simple-eco-friendly.jpg", alt: "Journal of Advertising", w: 200, h: 259 },
    abstract: (
      <>
        <strong>Abstract:</strong> Package design is an important form of point-of-purchase advertising that often conveys information about product characteristics. But can the mere level of its visual complexity produce specific inferences? We suggest that consumers prefer products with visually complex package designs when product efficacy considerations are salient but prefer products with visually simple designs when eco-friendliness considerations are salient. This effect happens because package design complexity connotes the amount of tangible resources used to produce the product, and consumers associate a low (vs. high) amount of tangible resources with eco-friendliness (vs. efficacy). Our findings extend recent research on design perception and have important practical implications for marketers and product designers. Advertising practitioners can benefit from our findings by understanding when minimalism is valuable and when it is not valuable, and how to strategically use different levels of visual complexity to influence consumer perceptions.
      </>
    ),
  },
  {
    id: "disease-cues",
    citation: (
      <>
        <strong>Affonso, Felipe M.</strong> (2025), &quot;Consumer Responses to Infectious Disease Cues: An Integrative Framework and Research Agenda,&quot; <em>European Journal of Marketing</em>, 59 (4), 973–98.
      </>
    ),
    links: [
      { kind: "journal", href: "https://doi.org/10.1108/EJM-01-2024-0070", label: "Journal website", desc: "Full text" },
      { kind: "ssrn", href: "https://papers.ssrn.com/abstract=6609998", label: "SSRN", desc: "Preprint with PDF download" },
      { kind: "download", href: "/files/papers/disease-cues.md", label: "Machine-readable", desc: "Markdown (.md)", download: true },
    ],
    cover: { src: "/images/covers/disease-cues.jpg", alt: "European Journal of Marketing", w: 520, h: 717 },
    abstract: (
      <>
        <strong>Purpose:</strong> This paper aims to develop an integrative framework explaining how infectious disease cues influence consumer behavior by connecting evolutionary psychology and behavioral immune system literature with consumer research; <strong>Design/methodology/approach:</strong> The paper synthesizes pathogen-avoidance psychology and consumer behavior research to identify three psychological changes (affect, cognition, motivation) influencing consumer responses, developing theoretical propositions across five domains while identifying boundary conditions; <strong>Findings:</strong> Disease cues trigger changes in affect (disgust, anxiety), cognition (narrowed attention) and motivation (self-protection). These influence consumer responses across self-regulation, social behavior/identity, information processing, evaluation and prosocial/sustainable behaviors. The framework identifies boundary conditions moderating these effects; <strong>Research limitations/implications:</strong> The framework advances understanding of disease threats&apos; influence on consumer behavior and suggests future research directions, including contextual effects and individual differences; <strong>Practical implications:</strong> The framework helps marketers predict consumer responses to disease cues, offering insights for marketing strategies during health crises and normal times; <strong>Originality/value:</strong> To the best of the author&apos;s knowledge, this paper provides the first comprehensive framework explaining disease cues&apos; systematic influence on consumer behavior through psychological changes, extending behavioral immune system theory into consumer domains.
      </>
    ),
  },
  {
    id: "marketing-by-design",
    citation: (
      <>
        <strong>Affonso, Felipe M.</strong> and Chris Janiszewski (2023), &quot;Marketing by Design: The Influence of Perceptual Structure on Brand Performance,&quot; <em>Journal of Marketing</em>, 87 (5), 736–54.
      </>
    ),
    links: [
      { kind: "journal", href: "https://doi.org/10.1177/00222429221142281", label: "Journal website", desc: "Full text" },
      { kind: "ssrn", href: "https://papers.ssrn.com/abstract=6609978", label: "SSRN", desc: "Preprint with PDF download" },
      { kind: "download", href: "/files/papers/marketing-by-design.md", label: "Machine-readable", desc: "Markdown (.md)", download: true },
      { kind: "osf", href: "https://osf.io/f95e4/", label: "Data and code (OSF)", desc: "osf.io/f95e4" },
    ],
    cover: { src: "/images/covers/marketing-by-design.png", alt: "Journal of Marketing", w: 281, h: 360 },
    abstract: (
      <>
        <strong>Abstract:</strong> Visual marketing communications consist of two components: (1) semantic content (e.g., headings, images, copy) that communicates a brand&apos;s positioning, benefits, and personality and (2) visual design (e.g., font selection, image size, the organization of the content) that encourages inferences about brand claims. The authors investigate how visual design can be used to encourage inferences that support brand claims and improve brand performance. They find that brands with a utilitarian positioning perform better when the visual design of their marketing communications encourages structured perceptions, whereas brands with a hedonic positioning perform better when the visual design of their marketing communications encourages unstructured perceptions. In both cases, (un)structured perceptions encourage inferences that reinforce brand claims and, consequently, improve brand performance. This research offers actionable insights into how marketing communication specialists can coordinate logo design, product design, package design, visual merchandising, and retail environments to reinforce brand claims.
      </>
    ),
  },
  {
    id: "serendipity",
    citation: (
      <>
        Kim, Aekyoung, <strong>Felipe M. Affonso</strong>, Juliano Laran, and Kristina Durante (2021), &quot;Serendipity: Chance Encounters in the Marketplace Enhance Consumer Satisfaction,&quot; <em>Journal of Marketing</em>, 85 (4), 141–57.
      </>
    ),
    links: [
      { kind: "journal", href: "https://doi.org/10.1177/00222429211000344", label: "Journal website", desc: "Full text" },
      { kind: "download", href: "/files/papers/serendipity.md", label: "Machine-readable", desc: "Markdown (.md)", download: true },
    ],
    cover: { src: "/images/covers/serendipity.png", alt: "Journal of Marketing", w: 281, h: 360 },
    abstract: (
      <>
        <strong>Abstract:</strong> Despite evidence that consumers appreciate freedom of choice, they also enjoy recommendation systems, subscription services, and marketplace encounters that seemingly occur by chance. This article proposes that enjoyment can, in some contexts, be higher than that in contexts involving choice. This occurs as a result of feelings of serendipity that arise when a marketplace encounter is positive, unexpected, and attributed to some degree of chance. A series of studies shows that feelings of serendipity positively influence an array of consumer outcomes, including satisfaction and enjoyment, perceptions of meaningfulness of an experience, likelihood of recommending a company, and likelihood of purchasing additional products from the company. The findings show that strategies based on serendipity are even more effective when consumers perceive that randomness played a role in how an encounter occurred, and not effective when the encounter is negative, the encounter occurs deterministically (i.e., planned by marketers to target consumers), and consumers perceive that they have enough knowledge to make their own choices. Altogether, this research suggests that marketers can influence customer satisfaction by structuring marketplace encounters to appear more serendipitous, as opposed to expected or entirely chosen by the consumer.
      </>
    ),
  },
  {
    id: "constructive-choice",
    citation: (
      <>
        <strong>Affonso, Felipe M.</strong>, Chris Janiszewski, and James R. Bettman (2021), &quot;Boundaries of Constructive Choice: On the Accessibility of Maximize Accuracy and Minimize Effort Goals,&quot; <em>Journal of Consumer Psychology</em>, 31 (2), 217–39.
      </>
    ),
    links: [
      { kind: "journal", href: "https://doi.org/10.1002/jcpy.1184", label: "Journal website", desc: "Full text" },
      { kind: "ssrn", href: "https://papers.ssrn.com/abstract=6609858", label: "SSRN", desc: "Preprint with PDF download" },
      { kind: "download", href: "/files/papers/constructive-choice.md", label: "Machine-readable", desc: "Markdown (.md)", download: true },
      { kind: "osf", href: "https://osf.io/276gs/", label: "Data and code (OSF)", desc: "osf.io/276gs" },
    ],
    cover: { src: "/images/covers/constructive-choice.jpg", alt: "Journal of Consumer Psychology", w: 752, h: 1000 },
    abstract: (
      <>
        <strong>Abstract:</strong> The impact of decision difficulty on search behavior depends on the relative accessibility of maximize accuracy and minimize effort goals in memory. The default assumption, derived from constructive choice theory, is that maximize accuracy and minimize effort goals are both accessible. Thus, the two goals compete to influence a decision process. When this is the case, an increase in decision difficulty discourages search and the opportunity to make an accurate decision suffers. The alternative assumption, derived from goal systems theory, is that maximize accuracy and minimize effort goals can be differentially accessible. When one of these goals is more accessible, decision difficulty signals poor goal progress and reduces goal pursuit. That is, when a maximize accuracy (minimize effort) goal is more accessible, decision difficulty reduces (increases) search. Six studies show that goal systems theory holds when a maximize accuracy or minimize effort goal is more accessible, that is, is deliberately pursued. The results have implications for how decision difficulty influences information search, satisficing, and choice quality.
      </>
    ),
  },
  {
    id: "ad-skepticism",
    citation: (
      <>
        Hernandez, Jose Mauro da Costa, Scott Wright, and <strong>Felipe M. Affonso</strong> (2019), &quot;The Importance of Advertising Skepticism for Brand Extension Appeals,&quot; <em>Psychology &amp; Marketing</em>, 36 (7), 687–99.
      </>
    ),
    links: [
      { kind: "journal", href: "https://doi.org/10.1002/mar.21205", label: "Journal website", desc: "Full text" },
      { kind: "ssrn", href: "https://papers.ssrn.com/abstract=6609798", label: "SSRN", desc: "Preprint with PDF download" },
      { kind: "download", href: "/files/papers/ad-skepticism.md", label: "Machine-readable", desc: "Markdown (.md)", download: true },
    ],
    cover: { src: "/images/covers/ad-skepticism.jpg", alt: "Psychology & Marketing", w: 761, h: 1000 },
    abstract: (
      <>
        <strong>Abstract:</strong> According to existing research, ad persuasiveness decreases as advertising skepticism (i.e., the tendency to disbelieve advertising claims) increases. What remains unclear, however, is whether or not this effect extends to brand extension appeals. We suggest that the effect may vary according to brand extension similarity. Three studies test this assertion while providing process evidence and boundary conditions for the proposed effect. According to the findings, consumers automatically transfer associations from parent brands to highly similar extensions or automatically block these associations in the case of highly dissimilar extensions—reducing the impact of advertising skepticism on ad persuasiveness. At moderate levels, however, extension similarity is less predictive of the transfer process, increasing the negative effect of advertising skepticism on persuasion. Consistent with this account, the results identify brand transfer (i.e., the ability of the parent brand to make the extension) as the underlying mechanism explaining the advertising skepticism effect for moderately similar brand extension appeals. Furthermore, the results show how marketers can reduce these effects, and increase extension success, by emphasizing extension attributes that are shared with the parent brand. Collectively, these results provide a unique theoretical view, improving our understanding of advertising skepticism and the drivers of brand extension success.
      </>
    ),
  },
];

/* Books: none yet. The Books section and its filter button appear only when
   this list has an entry (Felipe 2026-10-12: Journal Publications, Preprints,
   Books, Book Chapters, in that order). */
export const books: Pub[] = [];

/* Invited book chapters. Citations verbatim from the cv repo
   (data/07_other_publications.yaml); abstracts as Felipe supplied them
   2026-10-12. No links until the publisher pages exist. */
export const chapters: Pub[] = [
  {
    id: "complexity-visual-design",
    /* The book's own cover, from Routledge's page for ISBN 9781041084327, taken 2026-12-27 (issue #4). */
    cover: { src: "/images/covers/book-advertising-theory.jpg", alt: "Advertising Theory, 3rd edition", w: 700, h: 1005 },
    citation: (
      <>
        Ryu, Soo Yon, <strong>Felipe M. Affonso</strong>, and Aner Sela (forthcoming, 2027), &quot;Complexity in Visual Design: Psychological Mechanisms and Practical Implications,&quot; in: <em>Advertising Theory</em>, 3rd edition, eds. Shelly Rodgers and Esther Thorson (New York and London: Routledge, Taylor &amp; Francis Group).
      </>
    ),
    abstract: (
      <>
        <strong>Abstract:</strong> Complexity is a central dimension of any visual design. A burgeoning stream of research has examined the diverse ways in which visual complexity in advertising, logo, and packaging design influences consumers’ perceptions, attitudes, and decisions. This chapter organizes the literature around two dominant explanations for how visual complexity shapes consumer responses: a processing fluency account and a symbolic inference account. We then propose a goal-contingent framework that integrates these perspectives, arguing that consumer goals determine whether visual complexity signals positive attributes (e.g., efficacy, richness) or negative ones (e.g., wastefulness, artificiality). The framework reconciles contradictory findings and generates implications for advertising strategy, brand positioning, and future research on visual design.
      </>
    ),
  },
  {
    id: "ai-assisted-shopping",
    /* No cover until the book exists (Felipe 2026-10-20: "the book chapters will not have anything"); issue #5 adds it. */
    citation: (
      <>
        <strong>Affonso, Felipe M.</strong> (forthcoming, 2027), &quot;AI-Assisted Shopping: On the Preferences of Consumers and Machines,&quot; in: <em>Consumer Psychology and AI</em>, 1st edition, ed. Martin Reimann (New Jersey: Wiley).
      </>
    ),
    abstract: (
      <>
        <strong>Abstract:</strong> Artificial intelligence is increasingly mediating consumer shopping experiences, yet research has largely examined either the consumer side (trust, adoption, algorithm aversion) or the machine side (biases, misalignment) in isolation. This chapter bridges both perspectives, reviewing how consumers form preferences when assisted by AI and how large language models exhibit systematic &quot;preferences&quot; of their own that steer shopping outcomes. By examining the intersection of consumer and machine preferences, the chapter offers an integrated framework with implications for researchers, managers, and policymakers navigating AI-assisted commerce.
      </>
    ),
  },
];
