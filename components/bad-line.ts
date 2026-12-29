/* On a bad line the data of the next page (/teaching/index.txt) can get lost on its way. Next.js then sent the visitor to that very address, and the raw data stood
   on the screen (found on Dec 29, 2026; the site had always done so). Now it is asked for three times, and when it does not come at all, Next.js gets an answer after
   which it opens the page from its own address, as if somebody had typed it. A lost program file is the matter of app/global-error.tsx. */
const pause = (ms: number) => new Promise<void>((next) => setTimeout(next, ms));

if (typeof window !== "undefined") {
  const ask = window.fetch;
  window.fetch = async (what, how) => {
    if (!(what instanceof URL && what.origin === location.origin && what.pathname.endsWith("/index.txt"))) return ask(what, how);
    for (let left = 2; ; left--) {
      try {
        return await ask(what, how);
      } catch (e) {
        if (how?.signal?.aborted) throw e; // the visitor has left the page
        if (!left) return Object.defineProperty(new Response(null, { status: 503 }), "url", { value: what.href });
        await pause(500);
      }
    }
  };
}

export {};
