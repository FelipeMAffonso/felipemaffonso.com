/* What road.ts and him.ts both need from WebGL. */
export type Places = Record<string, WebGLUniformLocation | null>;

export function program(gl: WebGL2RenderingContext, vs: string, fs: string) {
  const p = gl.createProgram()!;
  for (const [kind, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) { const s = gl.createShader(kind)!; gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); }
  gl.linkProgram(p);
  return p;
}

/** where a program keeps its numbers; it waits until the program is made, so it is asked after all of them have begun */
export function places(gl: WebGL2RenderingContext, p: WebGLProgram) {
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error([gl.getProgramInfoLog(p), ...(gl.getAttachedShaders(p) ?? []).map((s) => gl.getShaderInfoLog(s))].join("\n"));
  const at: Places = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i)!.name; at[n.replace("[0]", "")] = gl.getUniformLocation(p, n); }
  return at;
}

/** Is there a graphics card? On a remote desktop the processor draws, and the browser says so only in the name of what draws. */
let drawer: boolean | null = null, draws = false;
export function hasCard() {
  if (drawer !== null) return drawer;
  const gl = document.createElement("canvas").getContext("webgl2"), info = gl?.getExtension("WEBGL_debug_renderer_info");
  draws = !!gl;
  drawer = !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(String(gl?.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? ""));
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
  return drawer;
}
/** Can this browser draw the road at all? */
export const hasGl = () => (hasCard(), draws);
