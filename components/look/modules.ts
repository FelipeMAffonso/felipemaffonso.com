import type { LookId } from "@/lib/looks";
import type { LookModule } from "./types";

/** Each look's module is fetched only when somebody presses that look, or comes back with it chosen. The names of the chunks are for
    scripts/themes/look_files.mjs, which tells the page's head what to ask for. */
export const MODULES: Partial<Record<LookId, () => Promise<{ default: LookModule }>>> = {
  colorful: () => import(/* webpackChunkName: "look-colorful" */ "./colorful"),
  brutalism: () => import(/* webpackChunkName: "look-brutalism" */ "./brutalism"),
  bauhaus: () => import(/* webpackChunkName: "look-bauhaus" */ "./bauhaus"),
  futura: () => import(/* webpackChunkName: "look-futura" */ "./futura"),
  grain: () => import(/* webpackChunkName: "look-grain" */ "./grain"),
  cartoon: () => import(/* webpackChunkName: "look-cartoon" */ "./cartoon"),
  comic: () => import(/* webpackChunkName: "look-comic" */ "./comic"),
  woodblock: () => import(/* webpackChunkName: "look-woodblock" */ "./woodblock"),
  overprint: () => import(/* webpackChunkName: "look-overprint" */ "./overprint"),
  neon: () => import(/* webpackChunkName: "look-neon" */ "./neon"),
};
