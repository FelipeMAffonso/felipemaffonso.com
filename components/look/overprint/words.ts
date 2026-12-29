/* The words that Overprint prints large. Each is a word that stands in the site's own text: in a paper's title, a course, an award, a comment. */

/** One word for each paper; two words take turns where the paper compares two things. A new paper needs no entry: `byItself` takes a word of its title. */
export const WORDS: Record<string, string[]> = {
  "human-ai-delegation": ["Human", "AI"],
  "point-vs-range": ["Point", "Range"],
  "consumer-sickness-behavior": ["Sick"],
  "precise-predictions": ["Precise"],
  "cognitive-traps": ["Agents"],
  "concealing-prices": ["Prices"],
  "space-commons": ["Space"],
  "simple-eco-friendly": ["Simple", "Complex"],
  "disease-cues": ["Disease"],
  "marketing-by-design": ["Design"],
  "serendipity": ["Chance"],
  "constructive-choice": ["Choice"],
  "ad-skepticism": ["Skeptic"],
  "strategic-personalities": ["Strategy"],
  "data-quality": ["Quality"],
  "vertical-tacit-collusion": ["Collusion"],
  "complexity-visual-design": ["Visual"],
  "ai-assisted-shopping": ["Shopping"],
};

const DULL = /^(with|from|when|that|this|into|more|less|their|does|what|your|about|than|between|under|toward|towards|marketing|teaching|building|managerial|statistical|selected|course|courses|seminar)$/i;
/* The letters lie over one another and move, so for a moment only the beginning of a word is read. These begin badly: analysis, assistant, title, shift, dictator. */
const BADLY = /^(anal|ass|coc|cum|cun|dic|fag|nig|rap|sex|shi|slu|tit)/i;
export const longest = (text: string) => (text.match(/\b[A-Za-z]{4,11}\b/g) ?? []).filter((w) => !DULL.test(w) && !BADLY.test(w)).sort((a, b) => b.length - a.length)[0];

/** A paper nobody gave a word to: the longest short word of its title, which stands between the quotation marks. */
export const byItself = (citation: string) => longest(/[“"]([^”"]+)/.exec(citation)?.[1] ?? citation) ?? "Paper";

/* the words with which students praise a course; one of them stands in most comments */
const PRAISE = ["amazing", "awesome", "wonderful", "excellent", "favorite", "engaging", "interactive", "valuable", "helpful", "confident", "loved", "enjoyed", "passion", "cares", "learned", "useful", "clear", "great", "best", "thank"];
function praise(text: string, not?: string) {
  for (const w of PRAISE) {
    if (w === not) continue;
    const at = new RegExp(`(\\S+\\s+\\S+\\s+\\S+\\s+)?\\b${w}\\b`, "i").exec(text);
    if (at && !/\b(not|never|no|less|isn|wasn|don|didn|could|would|should|wish)\b/i.test(at[0])) return w;
  }
  return null;
}

/** The word for one part of the page: a paper, an award, a course, a comment, the title of a section. Null when it has none. `not` is the word of the comments above it. */
export function wordsOf(part: HTMLElement, not?: string): string[] | null {
  if (part.id.startsWith("pub-")) return WORDS[part.id.slice(4)] ?? [byItself(part.querySelector(".pub-text")?.textContent ?? "")];
  if (part.closest(".fb-grid")) { const w = praise(part.querySelector(".fb-quote")?.textContent ?? "", not); return w ? [w] : null; }
  const w = longest((part.querySelector(".pub-text") ?? part).textContent?.split(/[,(]/)[0] ?? "");
  return w ? [w] : null;
}
