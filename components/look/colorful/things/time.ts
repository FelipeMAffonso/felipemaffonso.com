/* The small functions of time of which every movement is made. */
export const smooth = (k: number) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** from 0 to 1 between two seconds */
export const go = (t: number, a: number, b: number) => smooth((t - a) / (b - a));
/** a swing that is pushed at a second and dies out */
export const ring = (t: number, a: number, speed = 16, die = 4.5) => (t <= a ? 0 : Math.exp(-die * (t - a)) * Math.sin(speed * (t - a)));
/** up and down once between two seconds */
export const hop = (t: number, a: number, b: number) => (t <= a || t >= b ? 0 : Math.sin(((t - a) / (b - a)) * Math.PI));
/** a swing that never ends */
export const wave = (s: number, speed = 1.5, shift = 0) => Math.sin(s * speed + shift);
/** eyes that shut for a moment every few seconds */
export const wink = (s: number, every = 3.4, shift = 0) => { const k = ((s + shift) % every) / 0.17; return k < 1 ? Math.sin(Math.PI * k) : 0; };
/** two pictures that take turns in one place, about five seconds each: it turns over, and on its other side is the other one. `wide` is how much of
    its width one sees, `second` whether the other one is in front. */
export function turns(s: number, each = 5.4, long = 0.8) {
  const n = Math.floor(s / each), k = smooth(((s % each) - each + long) / long), c = Math.cos(Math.PI * k);
  return { wide: Math.max(0.03, Math.abs(c)), second: (n % 2 === 0) === k > 0.5 };
}
