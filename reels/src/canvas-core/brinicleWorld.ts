// THE BRINICLE'S WORLD. Props of "The Icicle That Grows Underwater!", built once (memo) and posed from the frame alone
// by brinicle.ts.
//
//   Ocean      calm polar water under a ceiling of floating sea ice (lumpy, sunlit from above, a small brine opening
//              where the brinicle hangs), drifting marine snow, soft sunbeams through the ice, a dim seafloor with rocks,
//              healthy sea stars and urchins well away from the brinicle.
//   Brinicle   a hollow, whitish, translucent ice tube hanging from the ice: knobbly outside, open at its tip, a stream
//              of cold brine (an illustrative violet tint, faint in the "real" shots) flowing down its centre and out of
//              its open tip. Its length is a clipping plane, so it grows without changing shape; small ice platelets can
//              grow on its outer wall.
//   Cutaway    the same kind of tube cut in half lengthwise (a teaching model): the outer wall, the inner wall, the flat
//              cut faces of the wall and the brine flowing in the open middle; its wall can be thin (newly formed) or
//              thick. And its counterpart, an ordinary icicle cut in half: solid ice all the way through.
//   Diagram    a cutaway block of freezing sea ice on seawater: columnar ice crystals, tiny pockets of salty liquid brine
//              between them, symbolic dots for the dissolved salt (left out of the new ice), brine channels draining
//              down, and the cold brine starting to sink below.
//   Studio     a dark-blue hologram stage for the diagram and the side-by-side comparison (two glass cases: an icicle in
//              air under a roof ledge, a brinicle in seawater under sea ice).
//   Sub        Mike's teal observation pod (from gsharkWorld: a glass dome he sits in).
// Everything is seeded; nothing reads a clock.
import * as THREE from "three";
import type { Env } from "./core";
import { emissiveGlow, softShadows } from "../three-core/look";
import { rand } from "../three-core/stage";
import { buildMike, type Mike } from "./jonathanWorld";
import { dotTexture, noise3 } from "./cleoWorld";
import { buildSub, haloM, type Sub } from "./gsharkWorld";
import { dataTex, lin, put, sstep } from "./sandboxWorld";

const TAU = Math.PI * 2;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => new THREE.Mesh(g, m);
const glossy = (color: THREE.ColorRepresentation, rough = 0.3) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.15 });
const matte = (color: THREE.ColorRepresentation, rough = 0.9) => new THREE.MeshStandardMaterial({ color, roughness: rough });

export const CEIL = 6;                                                    // the underside of the sea ice (seafloor at 0)
export const BRINE = "#a98cff";                                           // the illustrative brine tint

// ---------------------------------------------------------------- textures
const ICE_TEX = dataTex(256, 256, (d) => { const n = noise3(4901), m = noise3(4902), c = new THREE.Color(), a = lin("#e6f6ff"), b = lin("#a8daf2"), w = lin("#ffffff");
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const u = x / 256, v = y / 256;
    const k = n(u * 8, v * 8, 0.5, 4), cr = Math.abs(m(u * 5, v * 5, 1.5, 3) - 0.5) < 0.012 ? 1 : 0, bub = m(u * 40, v * 40, 3, 1) > 0.78 ? 1 : 0;
    c.copy(b).lerp(a, sstep(0.3, 0.7, k)).lerp(w, 0.6 * cr + 0.35 * bub); put(d, (y * 256 + x) * 4, c, 1); } });
// the underside of the sea ice: bright plates of ice with darker seams and pale bubbles, lit from above
const CEIL_TEX = dataTex(512, 512, (d) => { const n = noise3(4905), r = rand(4907), c = new THREE.Color(), hi = lin("#f4fcff"), mid = lin("#a8d8f0"), lo = lin("#5aa4cc"), seam = lin("#3a7cab");
  const S = 512, pts = Array.from({ length: 46 }, () => [r() * S, r() * S, r()]);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let d1 = 1e9, d2 = 1e9, id = 0;
    for (const [px, py, pv] of pts) for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { const dd = Math.hypot(x - px - ox, y - py - oy); if (dd < d1) { d2 = d1; d1 = dd; id = pv; } else if (dd < d2) d2 = dd; }
    const k = n(x / 80, y / 80, 0.5, 4), edge = 1 - sstep(1.5, 7, d2 - d1), b = n(x / 6, y / 6, 4, 1);
    c.copy(lo).lerp(mid, sstep(0.25, 0.6, k * 0.6 + id * 0.5)).lerp(hi, sstep(0.55, 0.85, k * 0.5 + id * 0.6)).lerp(seam, 0.8 * edge); if (b > 0.72) c.lerp(hi, 0.45); put(d, (y * S + x) * 4, c, 1); } });
const SAND_TEX = dataTex(256, 256, (d) => { const n = noise3(4903), c = new THREE.Color(), a = lin("#6f8090"), b = lin("#a2a8a0"), s = lin("#c8c4b4");
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const u = x / 256, v = y / 256, k = n(u * 10, v * 10, 0.2, 4), g = n(u * 60, v * 60, 7, 1);
    c.copy(a).lerp(b, sstep(0.35, 0.7, k)).lerp(s, g > 0.7 ? 0.4 : 0); put(d, (y * 256 + x) * 4, c, 1); } });
const gradTex = (top: string, bot: string) => dataTex(4, 128, (d) => { const c = new THREE.Color(); for (let y = 0; y < 128; y++) { c.copy(lin(bot)).lerp(lin(top), y / 127); for (let x = 0; x < 4; x++) put(d, (y * 4 + x) * 4, c, 1); } });

// ---------------------------------------------------------------- the tube's shape (d = distance down from the ice)
const tn = noise3(4910);
export const rOut = (d: number) => 0.2 + 0.26 * Math.exp(-d / 0.45) + 0.03 * (tn(d * 2.2, 0.3, 0.7, 3) - 0.5) - 0.025 * sstep(2, 6, d);
export const rIn = (d: number) => rOut(d) - (0.055 + 0.05 * Math.exp(-d / 0.6));
const lumpy = (g: THREE.BufferGeometry, amp: number) => { const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z); if (r < 1e-5) continue; const a = Math.atan2(z, x);
    const k = 1 + amp * (tn(Math.cos(a) * 1.6 + 5, -y * 3.2, Math.sin(a) * 1.6, 3) - 0.5) * 2; p.setXYZ(i, x * k, y, z * k); }
  g.computeVertexNormals(); return g; };
const profile = (fr: (d: number) => number, len: number, step = 0.025) => { const pts: THREE.Vector2[] = []; for (let d = 0; d <= len + 1e-6; d += step) pts.push(new THREE.Vector2(Math.max(0.01, fr(d)), -d)); return pts; };

// the brine stream: soft streaks scrolling down, brighter in the core; uK = how strongly the tint shows
const plumeMat = () => new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uK: { value: 1 }, uC: { value: new THREE.Color(BRINE) }, uFade: { value: 0.2 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
  vertexShader: "varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
  fragmentShader: "uniform float uT; uniform float uK; uniform vec3 uC; uniform float uFade; varying vec2 vUv; varying vec3 vN; varying vec3 vV; float h(float x){ return fract(sin(x * 127.1) * 43758.5); } void main(){ float e = pow(abs(dot(normalize(vN), normalize(vV))), 1.3); float col = floor(vUv.x * 14.0); float s = fract(vUv.y * (3.0 + 2.0 * h(col)) + uT * (0.7 + 0.5 * h(col + 3.0)) + h(col + 7.0)); float streak = smoothstep(0.0, 0.25, s) * (1.0 - smoothstep(0.35, 0.9, s)); float fade = smoothstep(0.0, uFade, vUv.y); float a = (0.35 + 0.65 * streak) * e * uK * fade * 0.55; gl_FragColor = vec4(uC * a, a); }" });

export type Brinicle = { root: THREE.Group; outer: THREE.Mesh; inner: THREE.Mesh; lip: THREE.Mesh; plume: THREE.Mesh; out: THREE.Mesh; pm: THREE.ShaderMaterial; om: THREE.ShaderMaterial;
  crystals: THREE.InstancedMesh; seeds: number[][]; clipTip: THREE.Plane; clipCut: THREE.Plane; iceM: THREE.MeshPhysicalMaterial; set: (o: { len: number; f: number; tint?: number; flow?: number; tail?: number; cut?: THREE.Vector3 | null; crystals?: number }) => void };
export const makeBrinicle = (LEN = 6, seed = 1): Brinicle => {
  const root = new THREE.Group(), r = rand(4920 + seed);
  const clipTip = new THREE.Plane(V(0, 1, 0), 0), clipCut = new THREE.Plane(V(0, 0, 1), 1e3), planes = [clipTip, clipCut];
  const iceM = new THREE.MeshPhysicalMaterial({ color: "#f4fbff", map: ICE_TEX, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.2, transparent: true, opacity: 0.6, emissive: "#8ad6ff", emissiveIntensity: 0.18, depthWrite: false, side: THREE.FrontSide, clippingPlanes: planes });
  const innerM = new THREE.MeshPhysicalMaterial({ color: "#cfeaff", roughness: 0.4, transparent: true, opacity: 0.5, emissive: "#5aa8e0", emissiveIntensity: 0.12, depthWrite: false, side: THREE.BackSide, clippingPlanes: planes });
  const outer = mesh(lumpy(new THREE.LatheGeometry(profile(rOut, LEN), 72), 0.09), iceM); outer.renderOrder = 4; root.add(outer);
  const inner = mesh(lumpy(new THREE.LatheGeometry(profile(rIn, LEN), 72), 0.09), innerM); inner.renderOrder = 3; root.add(inner);
  const lip = mesh(new THREE.TorusGeometry(1, 0.2, 12, 56), new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.3, clearcoat: 1, transparent: true, opacity: 0.85, emissive: "#a8e4ff", emissiveIntensity: 0.25, clippingPlanes: [clipCut] }));
  lip.rotation.x = Math.PI / 2; lip.renderOrder = 5; root.add(lip);
  // the brine stream inside, and where it leaves the open tip
  const pm = plumeMat(), om = plumeMat(); om.uniforms.uFade.value = 0.9;
  const pg = new THREE.CylinderGeometry(1, 1, 1, 40, 1, true); pg.translate(0, -0.5, 0);
  const plume = mesh(pg, pm); plume.renderOrder = 2; root.add(plume);
  const og = new THREE.CylinderGeometry(1, 1.6, 1, 40, 1, true); og.translate(0, -0.5, 0);
  const out = mesh(og, om); out.renderOrder = 2; root.add(out);
  // ice platelets that grow on the outer wall
  const NC = 220, crystals = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 0.12, 6), new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.2, clearcoat: 1, transparent: true, opacity: 0.85, emissive: "#bfeaff", emissiveIntensity: 0.3, clippingPlanes: planes }), NC);
  const seeds: number[][] = []; for (let i = 0; i < NC; i++) seeds.push([r() * LEN, r() * TAU, (r() - 0.5) * 1.2, (r() - 0.5) * 1.2, 0.02 + 0.03 * r()]);
  root.add(crystals);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sv = V(1, 1, 1), pv = V(0, 0, 0);
  const set: Brinicle["set"] = (o) => {
    const L = Math.max(0.02, Math.min(LEN, o.len)), flow = o.flow ?? 1;
    root.updateMatrixWorld(true); const wy = root.localToWorld(V(0, -L, 0)).y;
    clipTip.set(V(0, 1, 0), -wy + 0.0001);
    if (o.cut) { const n = o.cut.clone().normalize(), c = root.getWorldPosition(V(0, 0, 0)); clipCut.set(n.clone().negate(), n.dot(c)); } else clipCut.set(V(0, 0, 1), 1e3);
    const ro = rOut(L), ri = rIn(L); lip.position.set(0, -L, 0); lip.scale.set((ro + ri) / 2, (ro + ri) / 2, (ro - ri) / 2 / 0.2);
    const tint = o.tint ?? 1;
    plume.scale.set(ri * 0.82, L, ri * 0.82); pm.uniforms.uT.value = o.f * 0.03 * flow; pm.uniforms.uK.value = tint;
    out.position.set(0, -L, 0); out.scale.set(ri * 0.8, o.tail ?? 0.5 + 0.4 * flow, ri * 0.8); om.uniforms.uT.value = o.f * 0.03 * flow; om.uniforms.uK.value = tint * flow;
    out.visible = flow > 0.01; plume.visible = tint > 0.01;
    const ck = o.crystals ?? 0; crystals.visible = ck > 0.001;
    if (crystals.visible) for (let i = 0; i < NC; i++) { const [d, a, tx, tz, s] = seeds[i];
      const k = d < L ? sstep(0, 1, ck * 1.6 - (i / NC) * 0.6) : 0, rr = rOut(d) * (1 + 0.06 * (tn(Math.cos(a) * 1.6 + 5, d * 3.2, Math.sin(a) * 1.6, 3) - 0.5) * 2);
      pv.set(Math.cos(a) * rr, -d, Math.sin(a) * rr); e.set(tx, -a, Math.PI / 2 + tz); q.setFromEuler(e); sv.set(s * k, s * k * 0.6, s * k);
      m4.compose(pv, q, sv); crystals.setMatrixAt(i, m4); }
    crystals.instanceMatrix.needsUpdate = true;
  };
  return { root, outer, inner, lip, plume, out, pm, om, crystals, seeds, clipTip, clipCut, iceM, set };
};

// ---------------------------------------------------------------- cut-in-half teaching models
const capStrip = (f0: (d: number) => number, f1: (d: number) => number, len: number, sgn: number) => { const s = new THREE.Shape(), step = 0.03;
  s.moveTo(sgn * f0(0), 0); for (let d = step; d <= len + 1e-6; d += step) s.lineTo(sgn * f0(d), -d); for (let d = len; d >= -1e-6; d -= step) s.lineTo(sgn * f1(d), -d); return new THREE.ShapeGeometry(s); };
export type Cutaway = { root: THREE.Group; outer: THREE.Mesh; caps: THREE.Group; plume: THREE.Mesh; out: THREE.Mesh; pm: THREE.ShaderMaterial; om: THREE.ShaderMaterial; len: number; set: (o: { wall: number; f: number; tint?: number }) => void };
export const makeCutaway = (len = 2.4): Cutaway => {
  const root = new THREE.Group(), half = (fr: (d: number) => number) => new THREE.LatheGeometry(profile(fr, len), 48, Math.PI / 2, Math.PI);
  const iceM = new THREE.MeshPhysicalMaterial({ color: "#f2fbff", map: ICE_TEX, roughness: 0.3, clearcoat: 1, emissive: "#8ad6ff", emissiveIntensity: 0.22, side: THREE.DoubleSide });
  const outer = mesh(half(rOut), iceM); root.add(outer);
  const innerM = new THREE.MeshPhysicalMaterial({ color: "#bfe0f6", roughness: 0.45, emissive: "#3a7ab0", emissiveIntensity: 0.15, side: THREE.DoubleSide });
  root.add(mesh(half(rIn), innerM));
  const capM = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.25, clearcoat: 1, emissive: "#cdeeff", emissiveIntensity: 0.35, side: THREE.DoubleSide });
  const caps = new THREE.Group(); root.add(caps);
  const pm = plumeMat(), om = plumeMat(); om.uniforms.uFade.value = 0.9;
  const pg = new THREE.CylinderGeometry(1, 1, 1, 40, 1, true); pg.translate(0, -0.5, 0);
  const plume = mesh(pg, pm); plume.scale.set(rIn(len) * 0.85, len, rIn(len) * 0.85); plume.renderOrder = 2; root.add(plume);
  const core = mesh(pg, new THREE.MeshBasicMaterial({ color: BRINE, transparent: true, opacity: 0.22, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); core.scale.set(rIn(len) * 0.5, len, rIn(len) * 0.5); plume.add(core); core.scale.set(0.6, 1, 0.6);
  const og = new THREE.CylinderGeometry(1, 1.7, 1, 40, 1, true); og.translate(0, -0.5, 0);
  const out = mesh(og, om); out.position.y = -len; out.scale.set(rIn(len) * 0.8, 0.7, rIn(len) * 0.8); out.renderOrder = 2; root.add(out);
  let lastWall = -1;
  const set: Cutaway["set"] = (o) => {
    const k = Math.round(Math.min(1, Math.max(0.15, o.wall)) * 40) / 40;
    if (k !== lastWall) { lastWall = k; for (const c of [...caps.children]) { (c as THREE.Mesh).geometry.dispose(); caps.remove(c); }
      const fo = (d: number) => rIn(d) + (rOut(d) - rIn(d)) * k; for (const sgn of [-1, 1]) caps.add(mesh(capStrip(rIn, fo, len, sgn), capM));
      outer.scale.set(fo(len * 0.5) / rOut(len * 0.5), 1, fo(len * 0.5) / rOut(len * 0.5)); }
    const tint = o.tint ?? 1; pm.uniforms.uT.value = o.f * 0.03; pm.uniforms.uK.value = tint * 1.3; om.uniforms.uT.value = o.f * 0.03; om.uniforms.uK.value = tint;
  };
  set({ wall: 1, f: 0 });
  return { root, outer, caps, plume, out, pm, om, len, set };
};
// an ordinary icicle in air, also cut in half: solid ice all the way through
export const makeIcicle = (len = 1.6) => {
  const root = new THREE.Group(), fr = (d: number) => 0.2 * Math.pow(1 - d / len, 0.85) * (1 + 0.08 * Math.sin(d * 9)) + 0.004;
  const iceM = new THREE.MeshPhysicalMaterial({ color: "#f2fbff", map: ICE_TEX, roughness: 0.2, clearcoat: 1, emissive: "#9adcff", emissiveIntensity: 0.2, side: THREE.DoubleSide });
  root.add(mesh(new THREE.LatheGeometry(profile(fr, len), 48, Math.PI / 2, Math.PI), iceM));
  const s = new THREE.Shape(), step = 0.03; s.moveTo(-fr(0), 0); for (let d = step; d <= len; d += step) s.lineTo(-fr(d), -d); for (let d = len; d >= 0; d -= step) s.lineTo(fr(d), -d);
  root.add(mesh(new THREE.ShapeGeometry(s), new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.2, clearcoat: 1, emissive: "#d8f2ff", emissiveIntensity: 0.4, side: THREE.DoubleSide })));
  return { root };
};

// ---------------------------------------------------------------- the polar ocean under the sea ice
export type Ocean = { root: THREE.Group; ice: THREE.Mesh; snow: THREE.Points; beams: THREE.Mesh[]; beamMat: THREE.ShaderMaterial; floor: THREE.Mesh; life: THREE.Group; hole: THREE.Mesh };
export const floorH = (x: number, z: number) => 0.25 * (tn(x * 0.15 + 9, z * 0.15, 2, 3) - 0.5) * 2 + 0.08 * Math.sin(x * 0.7) * Math.cos(z * 0.6);
export const iceH = (x: number, z: number) => CEIL - 0.45 * (tn(x * 0.22, z * 0.22, 7, 4) - 0.35) * sstep(0.6, 3, Math.hypot(x, z)) - 0.1 * (tn(x * 1.3, z * 1.3, 9, 2) - 0.5) - 0.18 * Math.exp(-(x * x + z * z) / 0.6);
const buildOcean = (dot: THREE.Texture): Ocean => {
  const root = new THREE.Group(), r = rand(4930);
  // the sea-ice ceiling, seen from below
  const ig = new THREE.PlaneGeometry(90, 90, 220, 220); ig.rotateX(Math.PI / 2);
  { const p = ig.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) p.setY(i, iceH(p.getX(i), p.getZ(i))); ig.computeVertexNormals(); }
  const tex = CEIL_TEX.clone(); tex.repeat.set(5, 5); tex.needsUpdate = true;
  const iceM = new THREE.MeshStandardMaterial({ color: "#6a9ab8", map: tex, roughness: 0.6, emissive: "#e0f6ff", emissiveMap: tex, emissiveIntensity: 0.9, side: THREE.DoubleSide });
  const ice = mesh(ig, iceM); root.add(ice);
  // rounded lumps and keels of ice hanging from the underside
  { const lg = new THREE.SphereGeometry(1, 24, 14), lumps = new THREE.InstancedMesh(lg, new THREE.MeshStandardMaterial({ color: "#8fc4e0", roughness: 0.6, emissive: "#bfe8fa", emissiveIntensity: 0.55 }), 90), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (let i = 0; i < 90; i++) { const a = r() * TAU, d = 1.6 + Math.pow(r(), 0.7) * 22, x = Math.cos(a) * d, z = Math.sin(a) * d - 3, sx = 0.6 + r() * 1.8, sz = 0.6 + r() * 1.8, sy = 0.15 + r() * 0.4;
      q.setFromAxisAngle(V(0, 1, 0), r() * TAU); m4.compose(V(x, iceH(x, z) + 0.05, z), q, V(sx, sy, sz)); lumps.setMatrixAt(i, m4); }
    root.add(lumps); }
  // the small opening the brine drains from (a darker ring in the ice)
  const hole = mesh(new THREE.RingGeometry(0.22, 0.5, 48), new THREE.MeshBasicMaterial({ color: "#7fb8d8", transparent: true, opacity: 0.5, depthWrite: false })); hole.rotation.x = Math.PI / 2; hole.position.y = iceH(0, 0) - 0.02; root.add(hole);
  // marine snow, drifting slowly
  const P = 6, NS = 1400, sp = new Float32Array(NS * 3 * 3);
  for (let i = 0; i < NS; i++) { const x = (r() - 0.5) * 26, y = r() * P, z = (r() - 0.5) * 26; for (let k = 0; k < 3; k++) sp.set([x, y + k * P - P * 0.5, z], (i * 3 + k) * 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(sp, 3));
  const snow = new THREE.Points(sg, new THREE.PointsMaterial({ size: 0.035, map: dot, color: "#d8f4ff", transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); snow.userData.period = P; root.add(snow);
  // soft beams of light through the ice
  const beamMat = new THREE.ShaderMaterial({ uniforms: { uK: { value: 0.3 }, uC: { value: new THREE.Color("#bff0ff") } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
    vertexShader: "varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
    fragmentShader: "uniform float uK; uniform vec3 uC; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ float e = pow(abs(dot(normalize(vN), normalize(vV))), 2.0); float a = pow(vUv.y, 1.8) * e * uK; gl_FragColor = vec4(uC * a, a); }" });
  const beams: THREE.Mesh[] = [];
  for (let i = 0; i < 9; i++) { const b = mesh(new THREE.CylinderGeometry(0.35 + r() * 0.3, 0.9 + r() * 0.7, 7, 24, 1, true), beamMat); b.position.set(-9 + i * 2.2 + r(), CEIL - 3.5, -2 - r() * 7); b.rotation.set(0, 0, (r() - 0.5) * 0.2 + 0.1); root.add(b); beams.push(b); }
  // the seafloor, with rocks and healthy sea life well away from the brinicle
  const fg = new THREE.PlaneGeometry(90, 90, 160, 160); fg.rotateX(-Math.PI / 2);
  { const p = fg.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) p.setY(i, floorH(p.getX(i), p.getZ(i))); fg.computeVertexNormals(); }
  const st = SAND_TEX.clone(); st.repeat.set(16, 16); st.needsUpdate = true;
  const floor = mesh(fg, new THREE.MeshStandardMaterial({ color: "#9ab0c0", map: st, roughness: 0.95 })); floor.receiveShadow = true; root.add(floor);
  const life = new THREE.Group(); root.add(life);
  const rockM = new THREE.MeshStandardMaterial({ color: "#56677a", roughness: 0.9, flatShading: true });
  for (let i = 0; i < 26; i++) { const a = r() * TAU, d = 3 + r() * 12, x = Math.cos(a) * d, z = Math.sin(a) * d - 2, g = new THREE.IcosahedronGeometry(0.25 + r() * 0.5, 1), p = g.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < p.count; k++) { const s = 0.75 + 0.5 * tn(p.getX(k) * 3 + i, p.getY(k) * 3, p.getZ(k) * 3, 2); p.setXYZ(k, p.getX(k) * s, p.getY(k) * s * 0.6, p.getZ(k) * s); } g.computeVertexNormals();
    const m = mesh(g, rockM); m.position.set(x, floorH(x, z), z); m.rotation.y = r() * TAU; m.castShadow = m.receiveShadow = true; life.add(m); }
  const starS = new THREE.Shape(); for (let i = 0; i <= 60; i++) { const a = (i / 60) * TAU, rr = 0.06 + 0.11 * Math.pow(Math.abs(Math.cos((a * 5) / 2)), 2.2); const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) starS.lineTo(x, y); else starS.moveTo(x, y); }
  const starG = new THREE.ExtrudeGeometry(starS, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 3, curveSegments: 4 }); starG.rotateX(-Math.PI / 2);
  const starCols = ["#ff8a4a", "#ff6a7a", "#ffb04a", "#e870c8"];
  const STARS: [number, number][] = [[3.2, 1.2], [-3.6, 0.6], [2.4, -2.6], [-2.8, -3.2], [4.6, -1.0], [-4.8, 2.4], [1.6, 3.4], [-1.8, 3.6], [5.4, 2.6], [-5.8, -1.4], [3.8, 4.2], [-3.4, 5.0]];
  STARS.forEach(([x, z], i) => { const m = mesh(starG, glossy(starCols[i % 4], 0.45)); m.position.set(x, floorH(x, z) + 0.02, z); m.rotation.y = r() * TAU; m.scale.setScalar(1.1 + r() * 0.8); m.castShadow = true; life.add(m); });
  const urchinG = new THREE.IcosahedronGeometry(0.09, 2), urM = glossy("#7a3aa0", 0.5), spikeG = new THREE.ConeGeometry(0.008, 0.09, 4); spikeG.translate(0, 0.045, 0);
  [[2.8, 2.6], [-3.0, 1.8], [4.0, 0.2], [-4.4, -2.4], [1.2, -3.8], [-2.0, 4.4]].forEach(([x, z]) => { const u = new THREE.Group(); u.add(mesh(urchinG, urM)); for (let k = 0; k < 40; k++) { const s = mesh(spikeG, urM); const a = r() * TAU, b = Math.acos(2 * r() - 1); s.quaternion.setFromUnitVectors(V(0, 1, 0), V(Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a))); u.add(s); }
    u.position.set(x, floorH(x, z) + 0.07, z); life.add(u); });
  return { root, ice, snow, beams, beamMat, floor, life, hole };
};

// ---------------------------------------------------------------- the sea-ice diagram (a cutaway block on seawater)
export type Diagram = { root: THREE.Group; cols: THREE.InstancedMesh; pockets: THREE.InstancedMesh; salt: THREE.InstancedMesh; channels: THREE.Group; drips: THREE.Mesh[]; dm: THREE.ShaderMaterial; water: THREE.Mesh;
  set: (o: { freeze: number; drain: number; f: number }) => void; pocketAt: THREE.Vector3[] };
export const buildDiagram = (): Diagram => {
  const root = new THREE.Group(), r = rand(4940), W = 3.0, D = 1.0, H = 2.2, TOP = 0.08, THICK = 0.85;
  const water = mesh(new THREE.BoxGeometry(W, H, D), new THREE.MeshPhysicalMaterial({ color: "#2a7ac0", roughness: 0.1, transparent: true, opacity: 0.35, depthWrite: false, emissive: "#0a3a70", emissiveIntensity: 0.4 }));
  water.position.y = -H / 2; root.add(water);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(W, H + 0.3, D)), new THREE.LineBasicMaterial({ color: "#9fe8ff", transparent: true, opacity: 0.6 })); edges.position.y = -H / 2 + 0.15; root.add(edges);
  const surf = mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshBasicMaterial({ color: "#7fd8ff", transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide })); surf.rotation.x = -Math.PI / 2; root.add(surf);
  // columnar ice crystals growing down from the surface
  const nx = 15, nz = 5, NCOL = nx * nz, colG = new THREE.CylinderGeometry(0.098, 0.098, 1, 6); colG.translate(0, -0.5, 0);
  const cols = new THREE.InstancedMesh(colG, new THREE.MeshPhysicalMaterial({ color: "#eef9ff", roughness: 0.25, clearcoat: 1, transparent: true, opacity: 0.82, emissive: "#9ad8ff", emissiveIntensity: 0.25 }), NCOL);
  const colSeed: number[][] = []; for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) colSeed.push([-W / 2 + 0.1 + i * ((W - 0.2) / (nx - 1)), -D / 2 + 0.1 + k * ((D - 0.2) / (nz - 1)), 0.85 + 0.15 * r(), r() * TAU]);
  root.add(cols);
  // pockets of salty liquid brine trapped between crystals
  const NP = 70, pockets = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 10), new THREE.MeshPhysicalMaterial({ color: "#c6b4ff", roughness: 0.15, clearcoat: 1, emissive: BRINE, emissiveIntensity: 0.6, transparent: true, opacity: 0.85 }), NP);
  const pocketAt: THREE.Vector3[] = [], pocketS: number[] = [];
  for (let i = 0; i < NP; i++) { const ci = Math.floor(r() * (nx - 1)), ck = Math.floor(r() * nz); const x = colSeed[ci * nz + ck][0] + 0.1, z = colSeed[ci * nz + ck][1] + (r() - 0.5) * 0.05; pocketAt.push(V(x, TOP - 0.08 - r() * (THICK - 0.15), z)); pocketS.push(0.025 + 0.025 * r()); }
  root.add(pockets);
  // symbolic dots for the dissolved salt
  const NSALT = 260, salt = new THREE.InstancedMesh(new THREE.SphereGeometry(0.018, 10, 8), emissiveGlow("#ffd45a", 1.2), NSALT);
  const saltSeed: number[][] = []; for (let i = 0; i < NSALT; i++) saltSeed.push([(r() - 0.5) * (W - 0.1), -0.05 - r() * 1.0, (r() - 0.5) * (D - 0.1), r() < 0.55 ? Math.floor(r() * NP) : -1, r(), r() * TAU]);
  root.add(salt);
  // brine channels draining down through the ice, and the dense brine starting to sink below
  const channels = new THREE.Group(), dm = plumeMat(); dm.uniforms.uFade.value = 0.9; root.add(channels);
  const chM = new THREE.MeshBasicMaterial({ color: BRINE, transparent: true, opacity: 0.8, toneMapped: false, depthWrite: false });
  const CH = [-1.1, -0.45, 0.25, 0.9]; const drips: THREE.Mesh[] = [];
  for (const x of CH) { const pts: THREE.Vector3[] = []; for (let k = 0; k <= 8; k++) { const t = k / 8; pts.push(V(x + 0.07 * Math.sin(t * 7 + x * 3), TOP - 0.1 - t * (THICK - 0.05), 0.45 * (0.5 - r() * 0.0) - 0.0 + (r() - 0.5) * 0.05)); }
    const c = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, 0.03, 8, false), chM); channels.add(c);
    const g = new THREE.CylinderGeometry(0.03, 0.12, 1, 24, 1, true); g.translate(0, -0.5, 0); const dp = mesh(g, dm); dp.position.set(pts[8].x, TOP - THICK, pts[8].z); channels.add(dp); drips.push(dp); }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sv = V(1, 1, 1), pv = V(0, 0, 0), up = V(0, 1, 0);
  const set: Diagram["set"] = (o) => {
    const fz = Math.max(0.02, o.freeze), th = THICK * fz;
    colSeed.forEach(([x, z, h, a], i) => { q.setFromAxisAngle(up, a); pv.set(x, TOP, z); sv.set(1, th * h, 1); m4.compose(pv, q, sv); cols.setMatrixAt(i, m4); }); cols.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < NP; i++) { const p = pocketAt[i], on = sstep(-0.02, 0.05, TOP - p.y < th ? 1 : -1) * sstep(0.1, 0.3, fz), s = pocketS[i] * on * (1 + 0.6 * o.drain); pv.copy(p); sv.set(s * 1.8, s, s * 1.2); q.identity(); m4.compose(pv, q, sv); pockets.setMatrixAt(i, m4); } pockets.instanceMatrix.needsUpdate = true;
    saltSeed.forEach(([x, y, z, pi, st, ph], i) => { const wob = 0.01 * Math.sin(o.f / 9 + ph), k = sstep(st * 0.5, st * 0.5 + 0.5, fz);
      let tx = x, ty = y, tz = z;
      if (pi >= 0 && TOP - pocketAt[pi].y < th) { const p = pocketAt[pi]; tx = p.x + 0.03 * Math.cos(ph); ty = p.y + 0.015 * Math.sin(ph * 2); tz = p.z + 0.03 * Math.sin(ph); }
      else { const below = TOP - th - 0.04 - 0.3 * st; if (ty > below) ty = below; }
      const dy = -o.drain * 0.6 * (pi < 0 ? st : 0);
      pv.set(x + (tx - x) * k + wob, y + (ty - y) * k + dy, z + (tz - z) * k); q.identity(); sv.set(1, 1, 1); m4.compose(pv, q, sv); salt.setMatrixAt(i, m4); }); salt.instanceMatrix.needsUpdate = true;
    channels.visible = o.drain > 0.01; chM.opacity = 0.8 * sstep(0, 0.4, o.drain);
    drips.forEach((d, i) => { d.position.y = TOP - th; d.scale.set(1, 0.05 + 1.1 * sstep(0.1 + i * 0.05, 1, o.drain), 1); }); dm.uniforms.uT.value = o.f * 0.03; dm.uniforms.uK.value = 1.6 * o.drain;
  };
  return { root, cols, pockets, salt, channels, drips, dm, water, set, pocketAt };
};

// ---------------------------------------------------------------- the studio and the two comparison cases
export type Studio = { root: THREE.Group; ring: THREE.Mesh };
const buildStudio = (): Studio => {
  const root = new THREE.Group();
  const floor = mesh(new THREE.CircleGeometry(9, 96), new THREE.MeshStandardMaterial({ color: "#0e2a44", roughness: 0.5, metalness: 0.2 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; root.add(floor);
  const ring = mesh(new THREE.RingGeometry(3.2, 3.28, 128), emissiveGlow("#5fe0ff", 1.2)); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.005; root.add(ring);
  const ring2 = mesh(new THREE.RingGeometry(1.5, 1.53, 96), emissiveGlow("#5fe0ff", 0.8)); ring2.rotation.x = -Math.PI / 2; ring2.position.y = 0.005; root.add(ring2);
  const wall = mesh(new THREE.CylinderGeometry(12, 12, 14, 64, 1, true), new THREE.MeshBasicMaterial({ map: gradTex("#0a1e3a", "#123a5e"), side: THREE.BackSide, fog: false })); wall.position.y = 6; root.add(wall);
  return { root, ring };
};
export type Case = { root: THREE.Group; tube?: Cutaway };
const glassCase = (w: number, h: number, d: number, back: THREE.Texture) => { const g = new THREE.Group();
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d)), new THREE.LineBasicMaterial({ color: "#bff2ff", transparent: true, opacity: 0.8 })); edges.position.y = h / 2; g.add(edges);
  const bp = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: back, fog: false })); bp.position.set(0, h / 2, -d / 2); g.add(bp);
  const base = mesh(new THREE.BoxGeometry(w + 0.12, 0.1, d + 0.12), glossy("#1a3e5a", 0.3)); base.position.y = 0.05; g.add(base); return g; };
export const buildAirCase = (): Case => {
  const root = glassCase(1.5, 2.4, 0.8, gradTex("#9fd8ff", "#e8f6ff"));
  const ledge = new THREE.Group(); ledge.position.set(0, 2.15, 0); root.add(ledge);
  const roof = mesh(new THREE.BoxGeometry(1.4, 0.16, 0.7), matte("#8a5a3a", 0.8)); ledge.add(roof);
  const snowTop = mesh(new THREE.CapsuleGeometry(0.1, 1.2, 8, 24).rotateZ(Math.PI / 2), matte("#ffffff", 0.7)); snowTop.position.y = 0.1; snowTop.scale.set(1, 0.8, 3.2); ledge.add(snowTop);
  const ic = makeIcicle(1.5); ic.root.position.set(0, -0.08, 0.05); ledge.add(ic.root);
  return { root };
};
export const buildSeaCase = (): Case => {
  const root = glassCase(1.5, 2.4, 0.8, gradTex("#3a9ad8", "#0a3a78"));
  const water = mesh(new THREE.BoxGeometry(1.5, 2.25, 0.8), new THREE.MeshPhysicalMaterial({ color: "#3a8ad0", transparent: true, opacity: 0.18, depthWrite: false })); water.position.y = 0.1 + 2.25 / 2 - 0.1; root.add(water);
  const slab = mesh(new THREE.BoxGeometry(1.5, 0.22, 0.8), new THREE.MeshPhysicalMaterial({ color: "#eaf8ff", map: ICE_TEX, roughness: 0.3, clearcoat: 1, emissive: "#8ad6ff", emissiveIntensity: 0.25 })); slab.position.y = 2.25; root.add(slab);
  const tube = makeCutaway(1.6); tube.root.position.set(0, 2.14, 0.05); tube.root.scale.setScalar(0.9); root.add(tube.root);
  return { root, tube };
};

// ---------------------------------------------------------------- the world
export type Props = { sparkles: THREE.Group; glint: THREE.Mesh };
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rimA: THREE.DirectionalLight; rimB: THREE.DirectionalLight; fill: THREE.HemisphereLight; fog: THREE.Fog; mike: Mike; sub: Sub;
  ocean: Ocean; brin: Brinicle; small: Brinicle; cut: Cutaway; diagram: Diagram; studio: Studio; air: Case; sea: Case; props: Props };
export const buildWorld = (env: Env, renderer: THREE.WebGLRenderer): World => {
  void env; renderer.localClippingEnabled = true;
  const scene = new THREE.Scene(), fog = new THREE.Fog(new THREE.Color("#0c3e6e"), 4, 30); scene.fog = fog;
  { const s = new THREE.Scene(), g = new THREE.SphereGeometry(10, 32, 16), col = new Float32Array(g.attributes.position.count * 3), c = new THREE.Color();
    for (let i = 0; i < g.attributes.position.count; i++) { const y = g.attributes.position.getY(i) / 10; c.set(y > 0.4 ? "#d8f6ff" : y > -0.1 ? "#4aa8d8" : "#0a2a50").multiplyScalar(1.1); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3)); s.add(mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(s, 0.02).texture; pm.dispose(); }
  scene.environmentIntensity = 0.7;
  const key = new THREE.DirectionalLight("#e8fbff", 2.2); key.position.set(2, 12, 3); scene.add(key, key.target);
  softShadows(key, { size: 8, mapSize: 2048, far: 60 });
  const rimA = new THREE.DirectionalLight("#7fe0ff", 1.4); rimA.position.set(5, 4, -6); scene.add(rimA, rimA.target);
  const rimB = new THREE.DirectionalLight("#ffd8a0", 0.8); rimB.position.set(-5, 3, -5); scene.add(rimB, rimB.target);
  const fill = new THREE.HemisphereLight("#9fe4ff", "#0a2a4a", 1.0); scene.add(fill);
  const dot = dotTexture();
  const mike = buildMike(); scene.add(mike.rig.root); mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  const sub = buildSub(), ocean = buildOcean(dot), brin = makeBrinicle(6, 1), small = makeBrinicle(1.2, 2), cut = makeCutaway(2.6), diagram = buildDiagram(), studio = buildStudio(), air = buildAirCase(), sea = buildSeaCase();
  scene.add(sub.root, ocean.root, brin.root, small.root, cut.root, diagram.root, studio.root, air.root, sea.root);
  const glint = mesh(new THREE.RingGeometry(0.6, 1.0, 64), new THREE.MeshBasicMaterial({ map: dot, color: "#e8fbff", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, fog: false })); scene.add(glint);
  const sparkles = new THREE.Group(); scene.add(sparkles);
  { const tw = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, rr = i % 2 ? 0.03 : 0.16; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) tw.lineTo(x, y); else tw.moveTo(x, y); }
    const twG = new THREE.ShapeGeometry(tw), twM = new THREE.MeshBasicMaterial({ color: "#f2fbff", transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
    for (let i = 0; i < 30; i++) { const s = mesh(twG, twM); s.add(mesh(new THREE.PlaneGeometry(0.4, 0.4), haloM("#9fe8ff", 0.5))); sparkles.add(s); } }
  scene.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh) o.frustumCulled = false; });
  return { scene, key, rimA, rimB, fill, fog, mike, sub, ocean, brin, small, cut, diagram, studio, air, sea, props: { sparkles, glint } };
};

export type Name = "mike" | "sub" | "ocean" | "brin" | "small" | "cut" | "diagram" | "studio" | "air" | "sea" | "sparkles" | "glint";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set<string>(names), P = w.props;
  const objs: Record<Name, THREE.Object3D> = { mike: w.mike.rig.root, sub: w.sub.root, ocean: w.ocean.root, brin: w.brin.root, small: w.small.root, cut: w.cut.root, diagram: w.diagram.root, studio: w.studio.root,
    air: w.air.root, sea: w.sea.root, sparkles: P.sparkles, glint: P.glint };
  for (const [k, o] of Object.entries(objs)) o.visible = on.has(k);
};
