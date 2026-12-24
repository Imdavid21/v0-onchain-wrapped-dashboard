"use client"

import { useEffect, useRef } from "react"

// The room the card stands in: black above, and a slow band of mint light
// along the horizon, like the last of a sunset seen from very high up.

const VERT = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`

const FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform float uTime;
uniform float uAspect;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }

void main() {
  float x = (vUv.x - 0.5) * uAspect;
  float t = uTime * 0.11;
  // the horizon sags and lifts a little, never the same twice
  float line = 0.17
    + 0.030 * sin(x * 1.3 + t * 1.7)
    + 0.018 * sin(x * 2.9 - t * 2.3 + 1.2)
    + 0.010 * sin(x * 5.3 + t * 3.1)
    - 0.05 * x * x * 0.25;
  float d = vUv.y - line;
  float above = max(d, 0.0);
  float below = max(-d, 0.0);

  vec3 deep = vec3(0.012, 0.129, 0.110);   // 03211C
  vec3 teal = vec3(0.314, 0.824, 0.757);   // 50D2C1
  vec3 mint = vec3(0.592, 0.988, 0.894);   // 97FCE4
  vec3 white = vec3(0.918, 0.984, 0.969);  // EAFBF7

  float breathe = 0.85 + 0.15 * sin(t * 2.0 + x * 0.8);
  vec3 color = vec3(0.0);
  color += deep * 0.26 * exp(-above * 3.6);
  color += teal * 0.20 * exp(-above * 8.0) * breathe;
  color += mint * 0.42 * exp(-above * 24.0) * breathe;
  color += white * 0.80 * exp(-above * 110.0);
  // under the horizon the light dies quickly into the ground
  float ground = exp(-below * 60.0);
  color *= d >= 0.0 ? 1.0 : ground;
  color += deep * 0.25 * exp(-below * 9.0) * step(d, 0.0);
  // the sides fall away so the middle carries the light
  color *= 1.0 - 0.45 * smoothstep(0.5, 1.6, abs(x));

  color = pow(clamp(color, 0.0, 1.0), vec3(1.0 / 2.2));
  color += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
  outColor = vec4(color, 1.0);
}`

export function Aurora() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false })
    if (!gl) return // the css fallback behind the canvas stays

    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type) as WebGLShader
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      return shader
    }
    const program = gl.createProgram() as WebGLProgram
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VERT))
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAG))
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return
    gl.useProgram(program)
    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    const aPos = gl.getAttribLocation(program, "aPos")
    gl.enableVertexAttribArray(aPos)
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)
    const uTime = gl.getUniformLocation(program, "uTime")
    const uAspect = gl.getUniformLocation(program, "uAspect")
    canvas.style.opacity = "1"

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    let raf = 0
    const start = performance.now()
    const frame = (now: number) => {
      // soft light needs few pixels: draw at half size and let the browser stretch it
      const w = Math.max(2, Math.round(canvas.clientWidth / 2))
      const h = Math.max(2, Math.round(canvas.clientHeight / 2))
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
        gl.viewport(0, 0, w, h)
      }
      gl.uniform1f(uTime, still ? 0 : (now - start) / 1000)
      gl.uniform1f(uAspect, w / h)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      if (!still) raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    const onResize = () => still && requestAnimationFrame(frame)
    window.addEventListener("resize", onResize)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener("resize", onResize)
      gl.deleteProgram(program)
      gl.deleteBuffer(buffer)
    }
  }, [])

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0"
      style={{ background: "radial-gradient(120% 45% at 50% 82%, #0a3f36 0%, #03211C 45%, #000 100%)" }}
    >
      <canvas ref={ref} className="h-full w-full transition-opacity duration-700" style={{ opacity: 0 }} />
    </div>
  )
}
