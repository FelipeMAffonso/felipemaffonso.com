/* MOVES: how a body comes, goes, falls, leans and grows, and how long that takes. Every picture is a function of its second, so each move is one too:
   give it the second and it gives a number, mostly from 0 to 1. */
export const smooth = (k: number) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** from 0 to 1 between two seconds */
export const go = (t: number, a: number, b: number) => smooth((t - a) / (b - a));
/** 1 between two seconds, with a short way in and out */
export const during = (t: number, a: number, b: number, e = 0.3) => go(t, a, a + e) * (1 - go(t, b, b + e));
/** goes over its goal once and comes back: for things with mass */
export const jump = (t: number, a: number, s = 0.5) => { const k = (t - a) / s; return k <= 0 ? 0 : 1 - Math.exp(-5.2 * k) * Math.cos(7.2 * k); };
/** up and down once between two seconds: a hop, a nod */
export const hop = (t: number, a: number, b: number) => (t <= a || t >= b ? 0 : Math.sin(((t - a) / (b - a)) * Math.PI));
export const wave = (s: number, speed = 1.5, shift = 0) => Math.sin(s * speed + shift);
