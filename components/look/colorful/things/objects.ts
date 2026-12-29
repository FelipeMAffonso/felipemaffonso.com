/* THE DRAWN OBJECTS on the stage. They are the pictures of the design system, or pieces of them (scripts/themes/colorful/objects.py cuts them),
   and each piece keeps the 1024 x 1024 place of its picture. `pic` puts the point (ax, ay) of the picture at 0, 0, so that it turns and
   moves it there; pieces of one picture with the same point lie on each other as they were drawn. */
const FROM = "/looks/colorful/objects/";
export const pic = (name: string, ax = 512, ay = 512) => `<image href="${FROM}${name}.webp" x="${-ax}" y="${-ay}" width="1024" height="1024"/>`;

const had = new Map<string, Promise<void>>();
/** a picture that is loaded and ready to be shown; one that is missing holds nothing up */
export function fetched(name: string) {
  let job = had.get(name);
  if (!job) {
    const img = new Image();
    img.src = `${FROM}${name}.webp`;
    kept.push(img);
    job = img.decode().catch(() => { had.delete(name); });
    had.set(name, job);
  }
  return job;
}
const kept: HTMLImageElement[] = [];
