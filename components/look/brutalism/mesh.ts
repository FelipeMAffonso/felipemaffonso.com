/* Reads the files that scripts/themes/brutalism/meshfile.py writes: the city, and one monument for each paper. */

export type V3 = [number, number, number];
export type Head = { faces: number; corners: number; lo: V3; size: V3; pieces?: Record<string, [number, number]> } & Partial<{ eye: V3; aim: V3; box: [number, number, number, number, number, number] }>;
/** 20 bytes for a corner: place 3 x 16 bit, light 2 x 16, facing 3 x 8, material, floor or lamps, part, window 16, two spare */
export const CORNER = 20;

export type Mesh = { head: Head; buf: ArrayBuffer; index: Uint32Array; first: number[] };

export async function readMesh(url: string): Promise<Mesh> {
  const res = await fetch(url);
  if (!res.ok || !res.body) throw new Error(`${url}: ${res.status}`);
  const raw = new Uint8Array(await new Response(res.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
  const long = new DataView(raw.buffer).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + long))) as Head;
  const { faces, corners, lo, size } = head;
  let at = 4 + long;
  const bytes = (n: number) => raw.subarray(at, (at += n));
  const count = bytes(faces), mat = bytes(faces), group = bytes(faces), part = bytes(faces), w0 = bytes(faces), w1 = bytes(faces);
  /** 16 bit numbers, each kept as the difference to the one before it */
  const chain = (n: number) => {
    const a = bytes(n), b = bytes(n), out = new Uint16Array(n);
    for (let i = 0, v = 0; i < n; i++) out[i] = v = (v + a[i] + (b[i] << 8)) & 65535;
    return out;
  };
  const ch = [0, 1, 2, 3, 4].map(() => chain(corners));
  const buf = new ArrayBuffer(corners * CORNER), u16 = new Uint16Array(buf), i8 = new Int8Array(buf), u8 = new Uint8Array(buf);
  let tris = 0;
  for (let f = 0; f < faces; f++) tris += count[f] - 2;
  const index = new Uint32Array(tris * 3), first: number[] = new Array(faces + 1);
  const px = (i: number) => ch[0][i] * size[0], py = (i: number) => ch[1][i] * size[1], pz = (i: number) => ch[2][i] * size[2];
  let c = 0, t = 0;
  for (let f = 0; f < faces; f++) {
    const k = count[f], x = px(c), y = py(c), z = pz(c);
    let nx = 0, ny = 0, nz = 0;
    first[f] = t;
    for (let j = 1; j < k - 1; j++) {
      const ax = px(c + j) - x, ay = py(c + j) - y, az = pz(c + j) - z, bx = px(c + j + 1) - x, by = py(c + j + 1) - y, bz = pz(c + j + 1) - z;
      nx += ay * bz - az * by; ny += az * bx - ax * bz; nz += ax * by - ay * bx;
      index[t++] = c; index[t++] = c + j; index[t++] = c + j + 1;
    }
    const l = Math.hypot(nx, ny, nz) || 1;
    for (let j = 0; j < k; j++, c++) {
      for (let q = 0; q < 5; q++) u16[c * 10 + q] = ch[q][c];
      i8[c * 20 + 10] = Math.round((nx / l) * 127); i8[c * 20 + 11] = Math.round((ny / l) * 127); i8[c * 20 + 12] = Math.round((nz / l) * 127);
      u8[c * 20 + 13] = mat[f]; u8[c * 20 + 14] = group[f]; u8[c * 20 + 15] = part[f];
      u16[c * 10 + 8] = w0[f] + (w1[f] << 8);
    }
  }
  first[faces] = t;
  void lo;
  return { head, buf, index, first };
}
