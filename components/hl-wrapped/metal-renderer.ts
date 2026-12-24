// A small WebGL2 renderer for one metal plate.
//
// The face of the card arrives as a texture with three masks:
//   red   = engraved into the metal (recessed, matte, its walls catch the light)
//   green = soft inlay  (enamel, second colour)
//   blue  = main inlay  (enamel, main colour)
// The shader lights a brushed plate in a small studio of soft boxes. Tilting the
// card slides the reflections, and the engraving is shaded from its own slope,
// so the figures read as cut metal instead of print.

const VERT = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`

const FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;

uniform sampler2D uFace;
uniform vec2 uSize;      // card size in css px
uniform vec2 uTexel;     // 1 / texture size
uniform float uScale;    // device px per css px
uniform float uRadius;
uniform mat3 uRot;
uniform vec2 uLight;     // where the key light sits, -1..1
uniform vec2 uPointer;   // pointer on the card, -1..1
uniform float uGlare;
uniform vec3 uTint;
uniform vec3 uInk;
uniform vec3 uInkSoft;
uniform vec3 uEtch;
uniform float uRough;
uniform float uBrush;

const float VIEW = 1100.0;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}

float box(vec2 q, vec2 c, vec2 h, float soft) {
  vec2 d = abs(q - c) - h;
  return (1.0 - smoothstep(-soft, soft, d.x)) * (1.0 - smoothstep(-soft, soft, d.y));
}

// The studio: one long key box overhead, a narrow fill, a mint kicker, dim walls.
vec3 studio(vec3 r, float rough) {
  vec2 q = r.xy / max(r.z, 0.18) * 1.8;
  // the boxes hang a little askew, so their reflections cross the card on a diagonal
  q = mat2(0.94, 0.34, -0.34, 0.94) * q;
  float soft = 0.05 + rough * 0.6;
  float key = box(q, vec2(0.0, 0.40) + uLight * vec2(0.9, 0.6), vec2(2.4, 0.13), soft) * 1.7;
  float second = box(q, vec2(0.0, 0.80) + uLight * vec2(0.9, 0.6), vec2(2.4, 0.05), soft * 0.6) * 0.9;
  float fill = box(q, vec2(-1.05, -0.2) + uLight * vec2(0.5, 0.3), vec2(0.12, 1.4), soft) * 0.5;
  float kick = box(q, vec2(0.3, -0.50) + uLight * vec2(0.7, 0.5), vec2(1.6, 0.10), soft) * 0.8;
  float wall = 0.06 + 0.16 * smoothstep(-1.2, 1.2, q.y);
  return vec3(wall + key + second + fill) + vec3(0.59, 0.99, 0.89) * kick;
}

float relief(vec2 uv) {
  vec3 m = texture(uFace, uv).rgb;
  return m.r - 0.35 * (m.g + m.b);
}

void main() {
  vec2 p = vec2(vUv.x - 0.5, vUv.y - 0.5) * uSize;
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);

  // rounded plate and its chamfered edge
  vec2 q = abs(p) - uSize * 0.5 + uRadius;
  float dist = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uRadius;
  float coverage = clamp(0.5 - dist * uScale, 0.0, 1.0);
  if (coverage <= 0.0) { outColor = vec4(0.0); return; }
  vec2 outward = sign(p) * (q.x > 0.0 && q.y > 0.0 ? normalize(q) : (q.x > q.y ? vec2(1.0, 0.0) : vec2(0.0, 1.0)));
  float chamfer = smoothstep(-3.5, 0.0, dist);

  // slope of the engraving, from two rings of taps so the walls are bevelled
  vec2 a = uTexel * 1.3;
  vec2 b = uTexel * 3.0;
  float gx = (relief(uv + vec2(a.x, 0.0)) - relief(uv - vec2(a.x, 0.0))) * 0.6
           + (relief(uv + vec2(b.x, 0.0)) - relief(uv - vec2(b.x, 0.0))) * 0.4;
  float gy = (relief(uv + vec2(0.0, a.y)) - relief(uv - vec2(0.0, a.y))) * 0.6
           + (relief(uv + vec2(0.0, b.y)) - relief(uv - vec2(0.0, b.y))) * 0.4;
  vec3 mask = texture(uFace, uv).rgb;

  // brushed grain: long streaks along the card, absent on the blasted floor
  float streak = vnoise(vec2(p.x * 0.012, p.y * 2.2)) - 0.5;
  float fine = vnoise(vec2(p.x * 0.05, p.y * 5.0)) - 0.5;
  float brush = uBrush * (1.0 - mask.r);

  vec2 slope = vec2(gx, -gy) * 2.1;
  slope.y += (streak * 0.05 + fine * 0.025) * brush;
  slope += outward * chamfer * chamfer * 0.85;

  vec3 normal = uRot * normalize(vec3(slope, 1.0));
  vec3 position = uRot * vec3(p, 0.0);
  vec3 view = normalize(position - vec3(0.0, 0.0, VIEW));
  vec3 bounce = reflect(view, normal);

  float rough = clamp(uRough + abs(streak) * 0.25 * brush, 0.02, 1.0);
  vec3 env = studio(bounce, rough);
  vec3 envSoft = studio(bounce, 0.9);

  // pointer glare: a small hot spot that follows the hand
  vec2 toPointer = (uPointer * uSize * 0.5 - p) / 150.0;
  float glare = (exp(-dot(toPointer, toPointer) * 1.6) + exp(-dot(toPointer, toPointer) * 0.35) * 0.18) * uGlare;

  vec3 metal = uTint * (env + glare * 0.55) + (env + glare) * 0.045;
  // laser etch: a frosted floor that scatters the room instead of mirroring it
  vec3 floorCol = uEtch * (0.50 + envSoft * 0.35);
  vec3 color = mix(metal, floorCol, mask.r);

  // enamel inlays keep their own colour and only take a thin gloss
  float gloss = dot(env, vec3(0.3333)) * 0.10 + glare * 0.10;
  color = mix(color, uInkSoft * (0.80 + envSoft * 0.10) + gloss, mask.g);
  color = mix(color, uInk * (0.86 + envSoft * 0.08) + gloss, mask.b);

  // soft shoulder, gamma, and a dither far below visibility to stop banding
  color = min(color, 0.75) + 0.25 * (1.0 - exp(-max(color - 0.75, 0.0) / 0.25));
  color = pow(clamp(color, 0.0, 1.0), vec3(1.0 / 2.2));
  color += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
  outColor = vec4(color * coverage, coverage);
}`

export interface PlateLook {
  tint: string
  ink: string
  inkSoft: string
  etch: string
  roughness: number
  brush: number
}

export interface PlateFrame {
  rotateX: number // degrees
  rotateY: number // degrees
  lightX: number
  lightY: number
  pointerX: number
  pointerY: number
  glare: number
}

export interface PlateRenderer {
  resize(cssWidth: number, cssHeight: number, scale: number): void
  setFace(source: HTMLCanvasElement): void
  setLook(look: PlateLook): void
  draw(frame: PlateFrame): void
  dispose(): void
}

function linear(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16)
  const channel = (v: number) => Math.pow(v / 255, 2.2)
  return [channel((n >> 16) & 255), channel((n >> 8) & 255), channel(n & 255)]
}

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type)
  if (!shader) throw new Error("shader allocation failed")
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(shader) ?? "shader compile failed")
  }
  return shader
}

export function createPlateRenderer(canvas: HTMLCanvasElement, radius: number): PlateRenderer | null {
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false })
  if (!gl) return null

  let program: WebGLProgram
  try {
    program = gl.createProgram() as WebGLProgram
    gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERT))
    gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAG))
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? "link failed")
  } catch (err) {
    console.error("[hl-wrapped] metal shader unavailable", err)
    return null
  }
  gl.useProgram(program)

  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
  const aPos = gl.getAttribLocation(program, "aPos")
  gl.enableVertexAttribArray(aPos)
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)

  const texture = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]))
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)

  const u = (name: string) => gl.getUniformLocation(program, name)
  const loc = {
    size: u("uSize"),
    texel: u("uTexel"),
    scale: u("uScale"),
    radius: u("uRadius"),
    rot: u("uRot"),
    light: u("uLight"),
    pointer: u("uPointer"),
    glare: u("uGlare"),
    tint: u("uTint"),
    ink: u("uInk"),
    inkSoft: u("uInkSoft"),
    etch: u("uEtch"),
    rough: u("uRough"),
    brush: u("uBrush"),
  }
  gl.uniform1i(u("uFace"), 0)
  gl.uniform1f(loc.radius, radius)
  gl.uniform2f(loc.texel, 1, 1)

  const rot = new Float32Array(9)

  return {
    resize(cssWidth, cssHeight, scale) {
      const w = Math.max(1, Math.round(cssWidth * scale))
      const h = Math.max(1, Math.round(cssHeight * scale))
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
      gl.viewport(0, 0, w, h)
      gl.uniform2f(loc.size, cssWidth, cssHeight)
      gl.uniform1f(loc.scale, scale)
    },
    setFace(source) {
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
      gl.generateMipmap(gl.TEXTURE_2D)
      gl.uniform2f(loc.texel, 1 / source.width, 1 / source.height)
    },
    setLook(look) {
      gl.uniform3fv(loc.tint, linear(look.tint))
      gl.uniform3fv(loc.ink, linear(look.ink))
      gl.uniform3fv(loc.inkSoft, linear(look.inkSoft))
      gl.uniform3fv(loc.etch, linear(look.etch))
      gl.uniform1f(loc.rough, look.roughness)
      gl.uniform1f(loc.brush, look.brush)
    },
    draw(frame) {
      // Same turn the css transform applies, expressed with y pointing up.
      const ax = (frame.rotateX * Math.PI) / 180
      const ay = (frame.rotateY * Math.PI) / 180
      const cx = Math.cos(ax)
      const sx = Math.sin(ax)
      const cy = Math.cos(ay)
      const sy = Math.sin(ay)
      // column major: Rx * Ry
      rot[0] = cy
      rot[1] = -sx * sy
      rot[2] = -cx * sy
      rot[3] = 0
      rot[4] = cx
      rot[5] = -sx
      rot[6] = sy
      rot[7] = sx * cy
      rot[8] = cx * cy
      gl.uniformMatrix3fv(loc.rot, false, rot)
      gl.uniform2f(loc.light, frame.lightX, frame.lightY)
      gl.uniform2f(loc.pointer, frame.pointerX, frame.pointerY)
      gl.uniform1f(loc.glare, frame.glare)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    },
    dispose() {
      gl.deleteTexture(texture)
      gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
    },
  }
}
