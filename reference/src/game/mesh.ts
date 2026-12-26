import {
  AdditiveBlending, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Mesh,
  MeshBasicMaterial, NoColorSpace, NormalBlending,
} from 'three'
import type { Texture } from 'three'
import type { Pose } from '../sim/track.js'

export type V = [number, number, number]
export type Tint = number | string | Color
const scratch = new Color()

// The palette and Canvas artwork are already display-referred. Combine them
// directly and evaluate distance haze per vertex, including on software WebGL.
export function baked(mat: MeshBasicMaterial) {
  if (mat.map) mat.map.colorSpace = NoColorSpace
  mat.onBeforeCompile = shader => {
    shader.vertexShader = `
      uniform vec3 diffuse;
      varying vec2 coord;
      varying vec4 tint;
      vec3 displayRGB(vec3 c) {
        return mix(1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, c * 12.92, lessThan(c, vec3(0.0031308)));
      }
      void main() {
        vec4 eye = modelViewMatrix * vec4(position, 1.);
        gl_Position = projectionMatrix * eye;
        coord = uv;
        vec3 rgb = diffuse;
        #ifdef USE_COLOR
          rgb *= color;
        #endif
        tint = vec4(displayRGB(rgb), 1.);
        #ifdef USE_FOG
          float falloff = eye.z * 0.0069;
          tint.a = exp(-falloff * falloff);
        #endif
      }`
    shader.fragmentShader = `
      uniform float opacity;
      varying vec2 coord;
      varying vec4 tint;
      #ifdef USE_MAP
        uniform sampler2D map;
      #endif
      void main() {
        vec4 color = vec4(tint.rgb, opacity);
        #ifdef USE_MAP
          color *= texture2D(map, coord);
        #endif
        #ifdef USE_FOG
          #ifdef TRANSLUCENT_LIGHT
            color.a *= tint.a;
          #else
            color.rgb = mix(vec3(0.506, 0.278, 0.471), color.rgb, tint.a);
          #endif
        #endif
        gl_FragColor = color;
      }`
  }
  if (mat.transparent) mat.defines = { TRANSLUCENT_LIGHT: 1 }
  return mat
}

// Compose small, flat-shaded parts into one draw call per surface/shader type.
export class Batch {
  private pos: number[] = []
  private rgb: number[] = []
  private uv: number[] = []
  private idx: number[] = []

  private vertex(p: V, c: Tint, u: number, v: number) {
    this.pos.push(...p)
    scratch.set(c)
    this.rgb.push(scratch.r, scratch.g, scratch.b)
    this.uv.push(u, v)
  }

  get size() { return this.pos.length / 3 }

  tri(a: V, b: V, c: V, col: Tint) {
    const i = this.size
    this.vertex(a, col, 0, 0)
    this.vertex(b, col, 1, 0)
    this.vertex(c, col, 0.5, 1)
    this.idx.push(i, i + 1, i + 2)
  }

  quad(a: V, b: V, c: V, d: V, col: Tint, u0 = 0, v0 = 0, u1 = 1, v1 = 1, top: Tint = col) {
    const i = this.size
    this.vertex(a, col, u0, v0)
    this.vertex(b, col, u1, v0)
    this.vertex(c, top, u1, v1)
    this.vertex(d, top, u0, v1)
    this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }

  // Box with origin in its centre. Optional world-space basis for trackside objects.
  box(x: number, y: number, z: number, w: number, h: number, l: number, color: Tint, basis?: Pose) {
    const point = (a: number, b: number, c: number): V => basis ?
      local(basis, x + a * w / 2, y + b * h / 2, z + c * l / 2) :
      [x + a * w / 2, y + b * h / 2, z + c * l / 2]
    const a = point(-1, -1, -1), b = point(1, -1, -1), c = point(1, 1, -1), d = point(-1, 1, -1)
    const e = point(-1, -1, 1), f = point(1, -1, 1), g = point(1, 1, 1), i = point(-1, 1, 1)
    const side = new Color(color).multiplyScalar(0.7)
    this.quad(a, b, c, d, color)
    this.quad(e, f, g, i, color)
    this.quad(a, e, i, d, side)
    this.quad(b, f, g, c, side)
    this.quad(d, c, g, i, new Color(color).multiplyScalar(1.3))
    this.quad(a, b, f, e, side)
  }

  geometry() {
    const geo = new BufferGeometry()
    geo.setAttribute('position', new Float32BufferAttribute(this.pos, 3))
    geo.setAttribute('color', new Float32BufferAttribute(this.rgb, 3))
    geo.setAttribute('uv', new Float32BufferAttribute(this.uv, 2))
    geo.setIndex(this.idx)
    geo.computeBoundingSphere()
    return geo
  }

  mesh(map: Texture | null = null, add = false) {
    const mat = new MeshBasicMaterial({
      map, vertexColors: true, side: DoubleSide,
      transparent: add, depthWrite: !add,
      blending: add ? AdditiveBlending : NormalBlending,
    })
    mat.forceSinglePass = true
    return new Mesh(this.geometry(), baked(mat))
  }
}

export function local(p: Pose, x: number, y = 0, z = 0): V {
  const c = Math.cos(p.yaw), s = Math.sin(p.yaw)
  return [p.x + x * c - z * s, p.y + y, p.z + x * s + z * c]
}
