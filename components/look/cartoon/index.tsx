"use client";

import type { LookModule, Page } from "../types";
import { keepPictures } from "./art";
import { arrive, leave } from "./circle";
import { Ground } from "./Ground";
import { Over } from "./Over";
import { Banner, HomeParts, Paper, Portrait } from "./parts";
import { warm } from "./scenes";

/** Every painting of this theme is an AVIF, which Safari before 16 and other old browsers cannot read: the frame would be empty. This is one white point of that kind. */
const works = () => {
  const img = new Image();
  img.src = "data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADrbWV0YQAAAAAAAAAhaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAAAAAAAOcGl0bQAAAAAAAQAAAB5pbG9jAAAAAEQAAAEAAQAAAAEAAAETAAAAFwAAAChpaW5mAAAAAAABAAAAGmluZmUCAAAAAAEAAGF2MDFDb2xvcgAAAABqaXBycAAAAEtpcGNvAAAAFGlzcGUAAAAAAAAAAgAAAAIAAAAQcGl4aQAAAAADCAgIAAAADGF2MUOBAAwAAAAAE2NvbHJuY2x4AAEADQAGgAAAABdpcG1hAAAAAAAAAAEAAQQBAoMEAAAAH21kYXQSAAoFGAA2BCAyDBgACiiihAAAsBKamA==";
  return img.decode().then(() => img.naturalWidth > 0, () => false);
};
/** The pictures are held while they are prepared; when another look is chosen meanwhile nobody takes them over, and they are given back. */
const ready = (page: Page) => { const letGo = keepPictures(); return warm(page).finally(letGo); };

const look: LookModule = { works, ready, Ground, Over, Home: HomeParts, Banner, Portrait, Paper, leave, arrive };
export default look;
