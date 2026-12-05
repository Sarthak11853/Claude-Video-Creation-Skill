// VENUS'S WORLD. The characters, planets and props of "A Day on Venus Is Longer Than Its Year",
// built once (memo) and posed from the frame alone by the shots in venus.ts.
//
//   Mike      the same little teal robot as the Jonathan film (buildMike), floating in space.
//   Planets   Venus (amber and cream swirling clouds, a warm atmosphere rim), Earth (blue oceans,
//             green land, white clouds), Mercury (grey, cratered), the Sun (a glowing ball with a halo).
//             Venus and Earth carry a glowing surface MARKER: a pin on the equator that shows which
//             way the planet faces, so a spin can be read against the fixed stars.
//   Props     an observatory platform, a glass observation pod, a blank flip calendar, a glowing
//             clock, a luminous orbit ring, two progress rings, curved spin arrows, a compass rose
//             without letters, a burst of coloured stars, sparkles.
//
// Look: a modern animated-feature palette in space. A deep navy-violet sky (painted in 2D under the
// 3D), real fixed stars (points on a far sphere), a warm sun key, violet and cyan rims, glossy Mike.
// Everything is seeded; nothing reads a clock. Not to scale, on purpose.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Env } from "./core";
import { emissiveGlow, softShadows } from "../three-core/look";
import { rand } from "../three-core/stage";
import { buildMike, type Mike } from "./jonathanWorld";

const glossy = (color: THREE.ColorRepresentation, rough = 0.3) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12 });
const metal = (color: THREE.ColorRepresentation, rough = 0.25) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 1, clearcoat: 0.5, clearcoatRoughness: 0.1 });
const halo = (color: THREE.ColorRepresentation, opacity = 0.35) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => new THREE.Mesh(g, m);
const sphere = (r: number, w = 64, h = 40) => new THREE.SphereGeometry(r, w, h);

// ---------------------------------------------------------------- textures (painted once, seeded)
type Paint = (img: ImageData, w: number, h: number) => void;
const dataTexture = (w: number, h: number, paint: Paint) => {
  const img = { data: new Uint8ClampedArray(w * h * 4), width: w, height: h } as unknown as ImageData; paint(img, w, h);
  const t = new THREE.DataTexture(new Uint8Array(img.data.buffer), w, h, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
};
/** seeded value noise on the sphere (3D, so the texture's seam is invisible) */
const noise3 = (seed: number) => {
  const r = rand(seed), P = 256, perm = Array.from({ length: P }, (_, i) => i).sort(() => r() - 0.5), val = Array.from({ length: P }, () => r());
  const h = (x: number, y: number, z: number) => val[perm[(perm[(perm[x & 255] + y) & 255] + z) & 255]];
  const s = (t: number) => t * t * (3 - 2 * t), L = (a: number, b: number, t: number) => a + (b - a) * t;
  const n = (x: number, y: number, z: number) => {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = s(x - X), v = s(y - Y), w = s(z - Z);
    return L(L(L(h(X, Y, Z), h(X + 1, Y, Z), u), L(h(X, Y + 1, Z), h(X + 1, Y + 1, Z), u), v), L(L(h(X, Y, Z + 1), h(X + 1, Y, Z + 1), u), L(h(X, Y + 1, Z + 1), h(X + 1, Y + 1, Z + 1), u), v), w);
  };
  return (x: number, y: number, z: number, oct = 5) => { let a = 0, f = 1, amp = 0.5; for (let i = 0; i < oct; i++) { a += amp * n(x * f + 31.7 * i, y * f, z * f); f *= 2.03; amp *= 0.5; } return a; };
};
const onSphere = (w: number, h: number, x: number, y: number): [number, number, number] => {
  const lon = (x / w) * Math.PI * 2, lat = (0.5 - y / h) * Math.PI; return [Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)];
};
const mix3 = (a: number[], b: number[], t: number) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const venusTexture = () => dataTexture(1024, 512, (img, w, h) => {
  const n = noise3(7), d = img.data, deep = [196, 112, 38], mid = [236, 172, 82], cream = [255, 232, 176], pale = [255, 246, 222];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const [px, py, pz] = onSphere(w, h, x, y);
    // warped latitude bands with a sideways "Y" swirl: the look of Venus's cloud tops in UV, made cheerful
    const warp = n(px * 2.2, py * 2.2, pz * 2.2) * 2.2, lat = py + 0.22 * Math.sin(px * 3 + pz * 2 + warp * 2) + 0.12 * warp;
    const band = 0.5 + 0.5 * Math.sin(lat * 9 + warp * 3), fine = n(px * 7, py * 14, pz * 7, 4);
    let c = mix3(deep, mid, band); c = mix3(c, cream, Math.max(0, fine - 0.42) * 1.9); c = mix3(c, pale, Math.max(0, Math.abs(py) - 0.72) * 2.2);
    d.set([c[0], c[1], c[2], 255], (y * w + x) * 4);
  }
});
const earthTexture = () => dataTexture(1024, 512, (img, w, h) => {
  const n = noise3(23), cl = noise3(41), d = img.data, ocean = [28, 104, 214], shallow = [52, 170, 232], green = [72, 178, 76], dry = [190, 170, 96], ice = [246, 250, 255];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const [px, py, pz] = onSphere(w, h, x, y), land = n(px * 1.7, py * 1.7, pz * 1.7);
    let c = land > 0.53 ? mix3(green, dry, Math.min(1, Math.max(0, n(px * 5, py * 5, pz * 5) - 0.45) * 3)) : mix3(ocean, shallow, Math.max(0, land - 0.44) * 10);
    if (Math.abs(py) > 0.86) c = ice;
    const cloud = Math.max(0, cl(px * 3, py * 5, pz * 3) - 0.55) * 3.2; c = mix3(c, ice, Math.min(0.85, cloud));
    d.set([c[0], c[1], c[2], 255], (y * w + x) * 4);
  }
});
const mercuryTexture = () => dataTexture(512, 256, (img, w, h) => {
  const n = noise3(5), d = img.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const [px, py, pz] = onSphere(w, h, x, y), v = 120 + 110 * n(px * 4, py * 4, pz * 4) - 60 * Math.max(0, n(px * 11, py * 11, pz * 11) - 0.6); d.set([v * 1.02, v * 0.98, v * 0.95, 255], (y * w + x) * 4); }
});
const sunTexture = () => dataTexture(512, 256, (img, w, h) => {
  const n = noise3(9), d = img.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const [px, py, pz] = onSphere(w, h, x, y), v = n(px * 6, py * 6, pz * 6); d.set([255, 150 + 100 * v, 40 + 110 * v * v, 255], (y * w + x) * 4); }
});
/** a soft round dot for the stars and the halos */
const dotTexture = () => {
  const s = 64, data = new Uint8Array(s * s * 4);
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const r = Math.hypot(x + 0.5 - s / 2, y + 0.5 - s / 2) / (s / 2), a = Math.max(0, 1 - r) ** 1.6; data.set([255, 255, 255, Math.round(255 * a)], (y * s + x) * 4); }
  const t = new THREE.DataTexture(data, s, s, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
};
/** blank calendar page: a red header with two binder holes, a faint grid of empty day boxes. No text. */
const pageTexture = () => dataTexture(256, 320, (img, w, h) => {
  const d = img.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let c = [252, 249, 241];
    if (y < 70) c = [236, 72, 82]; else { const gx = (x - 18) % 31, gy = (y - 92) % 36; if (x > 14 && x < w - 14 && y > 88 && y < h - 16 && (gx < 2 || gy < 2)) c = [222, 214, 204]; }
    d.set([c[0], c[1], c[2], 255], (y * w + x) * 4);
  }
});

/** a rim glow: brighter where the surface turns away from the eye (an atmosphere) */
const atmosphere = (color: THREE.ColorRepresentation, power = 2.6, strength = 1.4) => new THREE.ShaderMaterial({
  uniforms: { uColor: { value: new THREE.Color(color) }, uPow: { value: power }, uK: { value: strength } },
  vertexShader: "varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
  fragmentShader: "uniform vec3 uColor; uniform float uPow; uniform float uK; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), uPow); gl_FragColor = vec4(uColor * f * uK, f); }",
  transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.FrontSide,
});

// ---------------------------------------------------------------- planets
export type Planet = { root: THREE.Group; spin: THREE.Group; body: THREE.Mesh; marker: THREE.Group; markerGlow: THREE.Mesh; atmo?: THREE.Mesh };
const planet = (radius: number, map: THREE.Texture, o: { atmo?: string; marker?: string; rough?: number; tilt?: number } = {}): Planet => {
  const root = new THREE.Group(), spin = new THREE.Group(); root.add(spin); spin.rotation.z = o.tilt ?? 0;
  const body = mesh(sphere(radius, 96, 64), new THREE.MeshPhysicalMaterial({ map, roughness: o.rough ?? 0.75, clearcoat: 0.25, clearcoatRoughness: 0.5 })); spin.add(body);
  let atmo: THREE.Mesh | undefined;
  if (o.atmo) { atmo = mesh(sphere(radius * 1.06, 64, 40), atmosphere(o.atmo)); root.add(atmo); }
  // the marker: a short glowing pin standing out of the equator at longitude 0 (facing +z at rest)
  const marker = new THREE.Group(); marker.position.set(0, 0, radius); spin.add(marker);
  const mc = o.marker ?? "#62f4ff";
  const stem = mesh(new THREE.CylinderGeometry(radius * 0.02, radius * 0.02, radius * 0.26, 12), emissiveGlow(mc, 1.2)); stem.rotation.x = Math.PI / 2; stem.position.z = radius * 0.13; marker.add(stem);
  const tip = mesh(sphere(radius * 0.065, 24, 16), emissiveGlow(mc, 1.6)); tip.position.z = radius * 0.28; marker.add(tip);
  const markerGlow = mesh(sphere(radius * 0.18, 16, 12), halo(mc, 0.35)); markerGlow.position.z = radius * 0.28; marker.add(markerGlow);
  return { root, spin, body, marker, markerGlow, atmo };
};
export type Sun = { root: THREE.Group; core: THREE.Mesh; halos: THREE.Mesh[] };
const buildSun = (dot: THREE.Texture): Sun => {
  const root = new THREE.Group();
  const core = mesh(sphere(1, 64, 40), new THREE.MeshBasicMaterial({ map: sunTexture(), toneMapped: false, color: new THREE.Color(1.25, 1.1, 1.0) })); root.add(core);
  const halos = [1.35, 1.9, 3.0].map((s, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * s * 1.6, 2 * s * 1.6), new THREE.MeshBasicMaterial({ map: dot, color: ["#fff2b0", "#ffb347", "#ff7a3a"][i], transparent: true, opacity: [0.9, 0.55, 0.3][i], blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); root.add(m); return m; });
  return { root, core, halos };
};

// ---------------------------------------------------------------- props
export type Ring = { group: THREE.Group; set: (p: number, glow?: number) => void; icon: THREE.Group };
const progressRing = (color: string, R = 0.9): Ring => {
  const group = new THREE.Group();
  const track = mesh(new THREE.TorusGeometry(R, 0.05, 16, 128), glossy("#2a2f66", 0.4)); group.add(track);
  const n = 120, seg = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 16, 12), emissiveGlow(color, 1.25), n), m = new THREE.Matrix4();
  group.add(seg);
  const head = mesh(sphere(0.12, 24, 16), emissiveGlow("#ffffff", 1.4)); group.add(head);
  const headGlow = mesh(sphere(0.3, 16, 12), halo(color, 0.45)); head.add(headGlow);
  const glow = mesh(new THREE.TorusGeometry(R, 0.22, 16, 96), halo(color, 0.0)); group.add(glow);
  const icon = new THREE.Group(); group.add(icon);
  const set = (p: number, g = 0) => {
    const k = Math.max(0, Math.min(1, p));
    for (let i = 0; i < n; i++) { const a = Math.PI / 2 - (i / n) * Math.PI * 2, on = i / n < k ? 1 : 0; m.makeTranslation(Math.cos(a) * R, Math.sin(a) * R, 0.02); m.scale(new THREE.Vector3(on, on, on)); seg.setMatrixAt(i, m); }
    seg.instanceMatrix.needsUpdate = true;
    const a = Math.PI / 2 - k * Math.PI * 2; head.position.set(Math.cos(a) * R, Math.sin(a) * R, 0.05); head.visible = k > 0.001;
    (glow.material as THREE.MeshBasicMaterial).opacity = 0.35 * g;
  };
  set(0); return { group, set, icon };
};
/** a curved arrow round a circle, counterclockwise as seen from +z (mirror it for clockwise) */
const curvedArrow = (color: string, R: number, arc = Math.PI * 1.45) => {
  const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.3), toneMapped: false, side: THREE.DoubleSide });
  const body = mesh(new THREE.TorusGeometry(R, R * 0.05, 12, 96, arc), mat); g.add(body);
  const head = mesh(new THREE.ConeGeometry(R * 0.14, R * 0.3, 24), mat);
  head.position.set(Math.cos(arc) * R, Math.sin(arc) * R, 0); head.rotation.z = arc; g.add(head); // a cone points +y; at angle a the tangent is a + 90 deg
  const glow = mesh(new THREE.TorusGeometry(R, R * 0.16, 12, 96, arc), halo(color, 0.3)); g.add(glow);
  return g;
};
const star5 = (outer = 0.1, inner = 0.045, depth = 0.03) => {
  const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? inner : outer; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i) s.lineTo(x, y); else s.moveTo(x, y); }
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: depth * 0.3, bevelSize: depth * 0.3, bevelSegments: 2 }); g.center(); return g;
};
export type Props = {
  all: THREE.Group; platform: THREE.Group; pod: THREE.Group; calendar: THREE.Group; pages: THREE.Group[]; clock: THREE.Group; hourHand: THREE.Object3D; minuteHand: THREE.Object3D;
  orbit: THREE.Mesh; sheets: THREE.InstancedMesh; ringOrbit: Ring; ringSpin: Ring; arrowCCW: THREE.Group; arrowCW: THREE.Group; compass: THREE.Group; westGlow: THREE.Mesh; burst: THREE.InstancedMesh; sparkles: THREE.Group;
};
const buildProps = (r: () => number, dot: THREE.Texture): Props => {
  const all = new THREE.Group();
  // observatory platform: a glossy navy disc with a teal light ring and an underglow
  const platform = new THREE.Group(); all.add(platform);
  const deck = mesh(new THREE.CylinderGeometry(1.25, 1.1, 0.14, 96), glossy("#1d2458", 0.35)); deck.position.y = -0.07; deck.receiveShadow = true; platform.add(deck);
  const lip = mesh(new THREE.TorusGeometry(1.24, 0.03, 12, 128), emissiveGlow("#5ff2ff", 1.1)); lip.rotation.x = Math.PI / 2; lip.position.y = 0.0; platform.add(lip);
  const under = mesh(new THREE.CircleGeometry(1.6, 64), halo("#4fd8ff", 0.22)); under.rotation.x = Math.PI / 2; under.position.y = -0.2; platform.add(under);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, l = mesh(sphere(0.035, 12, 8), emissiveGlow(i % 2 ? "#ffd23f" : "#ff7eb6", 1.3)); l.position.set(Math.cos(a) * 1.05, 0.005, Math.sin(a) * 1.05); platform.add(l); }
  // observation pod: a clear glass bubble on a teal collar with a little thruster glow behind
  const pod = new THREE.Group(); all.add(pod);
  const glass = mesh(sphere(0.78, 64, 40), new THREE.MeshPhysicalMaterial({ color: "#bdf4ff", roughness: 0.05, metalness: 0, transparent: true, opacity: 0.16, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false, side: THREE.DoubleSide })); glass.position.y = 0.5; pod.add(glass);
  const collar = mesh(new THREE.TorusGeometry(0.62, 0.09, 20, 96), glossy("#17b8ab", 0.25)); collar.rotation.x = Math.PI / 2; collar.position.y = 0.0; pod.add(collar);
  const base = mesh(sphere(0.6, 48, 24, ), glossy("#e9eef7", 0.3)); base.scale.set(1, 0.32, 1); base.position.y = -0.06; pod.add(base);
  const jet = mesh(sphere(0.18, 16, 12), emissiveGlow("#7fe7ff", 1.5)); jet.position.set(0, 0.05, -0.68); pod.add(jet);
  const jetGlow = mesh(sphere(0.45, 16, 12), halo("#5fdcff", 0.4)); jetGlow.position.copy(jet.position); pod.add(jetGlow);
  // calendar: a board with binder rings and a stack of blank pages that flip over the top
  const calendar = new THREE.Group(); all.add(calendar);
  const board = mesh(new RoundedBoxGeometry(0.62, 0.78, 0.05, 4, 0.02), glossy("#3b4a9a", 0.35)); board.position.set(0, -0.36, -0.03); calendar.add(board);
  const pageMat = new THREE.MeshStandardMaterial({ map: pageTexture(), roughness: 0.8, side: THREE.DoubleSide });
  const pages: THREE.Group[] = [];
  for (let i = 0; i < 7; i++) { const pv = new THREE.Group(); pv.position.set(0, 0, 0.002 + i * 0.002); const sh = mesh(new THREE.PlaneGeometry(0.56, 0.7), pageMat); sh.position.y = -0.36; pv.add(sh); calendar.add(pv); pages.push(pv); }
  for (const x of [-0.17, 0.17]) { const ring = mesh(new THREE.TorusGeometry(0.035, 0.009, 8, 24), metal("#d9dee6")); ring.rotation.y = Math.PI / 2; ring.position.set(x, 0.0, 0.01); calendar.add(ring); }
  // loose blank sheets that stream past (shot 4)
  const sheets = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.28, 0.35), pageMat, 40); sheets.userData.seeds = Array.from({ length: 40 }, () => [r(), r(), r(), r()]); all.add(sheets);
  // clock: a glowing dial with ticks and two hands
  const clock = new THREE.Group(); all.add(clock);
  const face = mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.06, 64), glossy("#fff8ea", 0.3)); face.rotation.x = Math.PI / 2; clock.add(face);
  const bez = mesh(new THREE.TorusGeometry(0.46, 0.05, 16, 96), glossy("#ffc53a", 0.25)); clock.add(bez);
  const bezGlow = mesh(new THREE.TorusGeometry(0.47, 0.14, 12, 64), halo("#ffd36a", 0.3)); clock.add(bezGlow);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, t = mesh(new THREE.BoxGeometry(0.02, i % 3 ? 0.05 : 0.09, 0.02), glossy("#2a2f66", 0.4)); t.position.set(Math.sin(a) * 0.36, Math.cos(a) * 0.36, 0.04); t.rotation.z = -a; clock.add(t); }
  const hand = (len: number, w: number, color: string) => { const p = new THREE.Group(); const b = mesh(new THREE.BoxGeometry(w, len, 0.02), glossy(color, 0.3)); b.position.y = len / 2 - 0.03; p.add(b); p.position.z = 0.05; clock.add(p); return p; };
  const hourHand = hand(0.22, 0.04, "#2a2f66"), minuteHand = hand(0.32, 0.026, "#e8475a");
  const pin = mesh(sphere(0.035, 12, 8), glossy("#ffc53a", 0.2)); pin.position.z = 0.07; clock.add(pin);
  // the orbit ring: a luminous thin circle (radius 1, scaled per shot)
  const orbit = mesh(new THREE.TorusGeometry(1, 0.008, 8, 256), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffe7a8").multiplyScalar(1.1), toneMapped: false, transparent: true, opacity: 0.85 })); orbit.rotation.x = Math.PI / 2; all.add(orbit);
  const ringOrbit = progressRing("#ffc53a"), ringSpin = progressRing("#5ff2ff"); all.add(ringOrbit.group, ringSpin.group);
  const arrowCCW = curvedArrow("#5ff2ff", 1), arrowCW = curvedArrow("#ffb347", 1); arrowCW.scale.x = -1; all.add(arrowCCW, arrowCW);
  // compass rose without letters: four long points, four short, on a ring; the west point can glow
  const compass = new THREE.Group(); all.add(compass);
  const rose = new THREE.Shape(); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, rr = i % 4 === 0 ? 1 : i % 2 === 0 ? 0.55 : 0.18; const x = Math.sin(a) * rr, y = Math.cos(a) * rr; if (i) rose.lineTo(x, y); else rose.moveTo(x, y); }
  const roseM = mesh(new THREE.ExtrudeGeometry(rose, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 }), glossy("#ffe08a", 0.25)); compass.add(roseM);
  const cring = mesh(new THREE.TorusGeometry(0.82, 0.035, 12, 96), glossy("#5ff2ff", 0.25)); cring.position.z = 0.03; compass.add(cring);
  const westGlow = mesh(sphere(0.32, 16, 12), halo("#ffb347", 0.0)); westGlow.position.set(-1.0, 0, 0.05); compass.add(westGlow);
  // the burst: coloured stars that fly out from a point
  const bc = ["#ffd23f", "#ff7eb6", "#62f4ff", "#9b8cff", "#7dff9a", "#ff9a5a"], NB = 160;
  const burst = new THREE.InstancedMesh(star5(0.07, 0.03, 0.025), new THREE.MeshPhysicalMaterial({ roughness: 0.35, clearcoat: 1, emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.25 }), NB);
  const seeds: number[][] = []; const c = new THREE.Color();
  for (let i = 0; i < NB; i++) { seeds.push([r(), r(), r(), r(), r()]); burst.setColorAt(i, c.set(bc[i % bc.length])); }
  burst.userData.seeds = seeds; all.add(burst);
  // sparkles: soft four-point twinkles (camera-facing, set per frame)
  const sparkles = new THREE.Group(); all.add(sparkles);
  const tw = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, rr = i % 2 ? 0.03 : 0.16; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) tw.lineTo(x, y); else tw.moveTo(x, y); }
  const twG = new THREE.ShapeGeometry(tw), twM = new THREE.MeshBasicMaterial({ color: "#fff7d6", transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  for (let i = 0; i < 20; i++) { const s = mesh(twG, twM); const h2 = mesh(new THREE.PlaneGeometry(0.4, 0.4), new THREE.MeshBasicMaterial({ map: dot, color: "#ffe6a0", transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); s.add(h2); sparkles.add(s); }
  return { all, platform, pod, calendar, pages, clock, hourHand, minuteHand, orbit, sheets, ringOrbit, ringSpin, arrowCCW, arrowCW, compass, westGlow, burst, sparkles };
};

// ---------------------------------------------------------------- the world
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rimA: THREE.DirectionalLight; rimB: THREE.DirectionalLight; fill: THREE.HemisphereLight;
  stars: THREE.Group; mike: Mike; orbitDot: THREE.Object3D; spinIcon: THREE.Group; venus: Planet; earth: Planet; mercury: Planet; sun: Sun; props: Props; cloudSea: THREE.Mesh; dot: THREE.Texture };
export const buildWorld = (env: Env, renderer: THREE.WebGLRenderer): World => {
  void env;
  const scene = new THREE.Scene();
  { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.5; pm.dispose(); }
  const key = new THREE.DirectionalLight("#fff0d6", 2.8); key.position.set(5, 6, 6); scene.add(key, key.target);
  softShadows(key, { size: 4, mapSize: 2048 });
  const rimA = new THREE.DirectionalLight("#c79bff", 2.4); rimA.position.set(-6, 3, -6); scene.add(rimA, rimA.target);
  const rimB = new THREE.DirectionalLight("#7fe7ff", 1.6); rimB.position.set(6, 2, -6); scene.add(rimB, rimB.target);
  const fill = new THREE.HemisphereLight("#9fb6ff", "#3a2454", 0.75); scene.add(fill);
  const dot = dotTexture(), r = rand(31);
  // fixed stars: three sizes of points on a far sphere, a few warm, a few blue
  const stars = new THREE.Group(); scene.add(stars);
  for (const [n, size, op] of [[2200, 2.2, 0.75], [600, 3.6, 0.9], [120, 6.0, 1]] as const) {
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), cc = new THREE.Color();
    for (let i = 0; i < n; i++) { const u = r() * 2 - 1, a = r() * Math.PI * 2, s = Math.sqrt(1 - u * u), R = 160; pos.set([Math.cos(a) * s * R, u * R, Math.sin(a) * s * R], i * 3); cc.set(["#ffffff", "#fff1c9", "#cfe0ff", "#ffd6f0"][Math.floor(r() * 4)]); col.set([cc.r, cc.g, cc.b], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    stars.add(new THREE.Points(g, new THREE.PointsMaterial({ size, sizeAttenuation: false, map: dot, vertexColors: true, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })));
  }
  const vt = venusTexture();
  const venus = planet(1, vt, { atmo: "#ffc777", marker: "#5ff2ff", rough: 0.85, tilt: 0.05 });
  const earth = planet(1, earthTexture(), { atmo: "#7fc6ff", marker: "#ffd23f", rough: 0.55, tilt: 0.41 });
  const mercury = planet(1, mercuryTexture(), { rough: 0.95 }); mercury.marker.visible = false;
  const sun = buildSun(dot);
  // the cloud sea of shot 8: a vast Venus, its cloud tops as a horizon
  const seaTex = vt.clone(); seaTex.repeat.set(6, 3); seaTex.wrapT = THREE.RepeatWrapping; seaTex.needsUpdate = true;
  const cloudSea = mesh(sphere(60, 192, 96), new THREE.MeshPhysicalMaterial({ map: seaTex, color: "#f2b779", roughness: 0.85, clearcoat: 0.2 }));
  scene.add(venus.root, earth.root, mercury.root, sun.root, cloudSea);
  const mike = buildMike(); scene.add(mike.rig.root);
  mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  const props = buildProps(r, dot); scene.add(props.all);
  // the progress rings' icons: a little sun with a planet going round it; a little Venus whose pin turns
  const vMat = new THREE.MeshPhysicalMaterial({ map: vt, roughness: 0.8, clearcoat: 0.3 });
  { const ic = props.ringOrbit.icon, s = mesh(sphere(0.15, 32, 20), emissiveGlow("#ffd36a", 1.3)); ic.add(s); s.add(mesh(sphere(0.3, 16, 12), halo("#ffb347", 0.35)));
    const path = mesh(new THREE.TorusGeometry(0.45, 0.008, 8, 96), new THREE.MeshBasicMaterial({ color: "#ffe7a8", transparent: true, opacity: 0.6, toneMapped: false })); ic.add(path); }
  const orbitDot = new THREE.Group(); props.ringOrbit.icon.add(orbitDot); orbitDot.add(mesh(sphere(0.09, 32, 20), vMat));
  const spinIcon = new THREE.Group(); props.ringSpin.icon.add(spinIcon); spinIcon.add(mesh(sphere(0.32, 48, 32), vMat));
  { const pinM = emissiveGlow("#5ff2ff", 1.4), st = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.16, 10), pinM); st.position.y = 0.38; spinIcon.add(st); const tp = mesh(sphere(0.045, 16, 12), pinM); tp.position.y = 0.47; spinIcon.add(tp); tp.add(mesh(sphere(0.1, 12, 8), halo("#5ff2ff", 0.4))); }
  // a fixed tick at twelve o'clock: where the pin started (the fixed-star reference)
  { const t = mesh(sphere(0.035, 12, 8), emissiveGlow("#ffffff", 1.2)); t.position.set(0, 0.6, 0); props.ringSpin.icon.add(t); }
  return { scene, key, rimA, rimB, fill, stars, mike, orbitDot, spinIcon, venus, earth, mercury, sun, props, cloudSea, dot };
};

/** hide everything that belongs to a shot; each shot turns on what it uses */
export const showOnly = (w: World, names: string[]) => {
  const on = new Set(names);
  const objs: Record<string, THREE.Object3D> = { venus: w.venus.root, earth: w.earth.root, mercury: w.mercury.root, sun: w.sun.root, cloudSea: w.cloudSea, mike: w.mike.rig.root,
    platform: w.props.platform, pod: w.props.pod, calendar: w.props.calendar, clock: w.props.clock, orbit: w.props.orbit, ringOrbit: w.props.ringOrbit.group, ringSpin: w.props.ringSpin.group,
    arrowCCW: w.props.arrowCCW, arrowCW: w.props.arrowCW, sheets: w.props.sheets, compass: w.props.compass, burst: w.props.burst, sparkles: w.props.sparkles };
  for (const [k, o] of Object.entries(objs)) o.visible = on.has(k);
};
