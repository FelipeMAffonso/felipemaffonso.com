import { useEffect, useState } from "react";

/** The address of his portrait once the one picture that the ground draws has come, so that the picture on the page never asks for it a second time. */
export function useFace(fetchFace: () => HTMLImageElement): string | undefined {
  const [src, setSrc] = useState<string>();
  useEffect(() => {
    let here = true;
    const face = fetchFace();
    face.decode().then(() => { if (here) setSrc(face.src); }, () => {});
    return () => { here = false; };
  }, [fetchFace]);
  return src;
}
