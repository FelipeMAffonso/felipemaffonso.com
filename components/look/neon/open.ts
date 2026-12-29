/* THE THEME ARRIVES: a tube of light is lit at the height of the horizon, from the middle to both sides. Then it parts into two, and between the two tubes, which
   go up and down, the road opens. */

const LONG = 980, LIT = 0.27; // the share of the time in which the tube is lit

export function opens() {
  for (const name of ["nn-tube-up", "nn-tube-down"]) {
    const e = document.body.appendChild(document.createElement("div"));
    e.className = `nn-tube ${name}`;
    e.setAttribute("aria-hidden", "true");
    e.dataset.lookPlate = "";
  }
  return () => {
    const slow = "cubic-bezier(0.55, 0, 0.2, 1)", way = innerHeight / 2 + 60;
    const go = (of: string, cut: Keyframe[]) => document.documentElement.animate(cut, { duration: LONG, fill: "both", pseudoElement: `::view-transition-new(${of})` });
    const tubes = ([["nn-tube-up", -way], ["nn-tube-down", way]] as const).map(([of, to]) => go(of, [
      { offset: 0, transform: "translateY(0)", clipPath: "inset(0 50%)", easing: "cubic-bezier(0.3, 0, 0.2, 1)" },
      { offset: LIT, transform: "translateY(0)", clipPath: "inset(0 0)", easing: slow },
      { offset: 1, transform: `translateY(${to}px)`, clipPath: "inset(0 0)" },
    ]));
    return [...tubes, go("root", [
      { offset: 0, clipPath: "inset(50% 0)" },
      { offset: LIT, clipPath: "inset(50% 0)", easing: slow },
      { offset: 1, clipPath: "inset(-60px 0)" },
    ])];
  };
}
