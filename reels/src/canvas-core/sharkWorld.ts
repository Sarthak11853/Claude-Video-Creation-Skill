// THE SHARK'S WORLD. Characters, animals and sets of "Sharks Are Older Than Trees!", built once (memo)
// and posed from the frame alone by the shots in shark.ts.
//
//   Mike       the same little teal robot (buildMike).
//   Sharks     one parametric, friendly cartoon builder (nose along +x), countershaded (dark back, pale
//              belly), with real anatomy for each kind: a great-white-like shark, a reef shark with dark fin
//              tips, a hammerhead (the wide cephalofoil, eyes at its ends), a spotted whale shark; and the
//              stylised ancient relatives: an acanthodian ("spiny shark", a spine before every fin), a
//              Cladoselache-like early shark (blunt snout, big crescent tail), a Stethacanthus-like shark
//              (the flat-topped brush on its back) and a speculative jawless armoured fish (Ordovician).
//              The reconstructions are illustrative, as the brief says.
//   Seabed     Ordovician: sand with caustics, rocks, crinoids (stalked sea lilies, feathery arms) and
//              trilobites (head shield, segmented body in three lobes, tail shield). No corals, no trees.
//   Coast      barren rock, a few low green mats at the water's edge, the open sea, a golden sun.
//   Forest     Devonian: cladoxylopsid trees (Wattieza / Calamophyton-like: a slender trunk with a flared
//              base, a crown of branches ending in finger-like tufts, no leaves), low leafless stems.
//   Props      a time portal, a glass pod, a lab magnifier, the dermal denticle (a shark scale: a rhombic
//              base and a ridged crown that points back), a layered rock slab that opens, a museum plinth,
//              an unlabelled timeline path, a symbolic Earth whose continents change, sparkles, bubbles.
// Everything is seeded; nothing reads a clock.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Env } from "./core";
import { emissiveGlow, softShadows } from "../three-core/look";
import { rand } from "../three-core/stage";
import { buildMike, type Mike } from "./jonathanWorld";

const glossy = (color: THREE.ColorRepresentation, rough = 0.3) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12 });
const satin = (color: THREE.ColorRepresentation, rough = 0.6) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, sheen: 0.5, sheenRoughness: 0.6, sheenColor: new THREE.Color(color).lerp(new THREE.Color("#ffffff"), 0.4) });
const metal = (color: THREE.ColorRepresentation, rough = 0.25) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 1, clearcoat: 0.5, clearcoatRoughness: 0.1 });
const halo = (color: THREE.ColorRepresentation, opacity = 0.35) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => new THREE.Mesh(g, m);
const sphere = (r: number, w = 48, h = 32) => new THREE.SphereGeometry(r, w, h);
const TAU = Math.PI * 2;
const shadowAll = (o: THREE.Object3D) => o.traverse((c) => { if ((c as THREE.Mesh).isMesh) { (c as THREE.Mesh).castShadow = true; (c as THREE.Mesh).receiveShadow = true; } });

// ---------------------------------------------------------------- textures (painted once, seeded)
type Paint = (img: Uint8ClampedArray, w: number, h: number) => void;
const dataTexture = (w: number, h: number, paint: Paint) => {
  const data = new Uint8ClampedArray(w * h * 4); paint(data, w, h);
  const t = new THREE.DataTexture(new Uint8Array(data.buffer), w, h, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
};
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
const onSphere = (w: number, h: number, x: number, y: number): [number, number, number] => { const lon = (x / w) * TAU, lat = (0.5 - y / h) * Math.PI; return [Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)]; };
/** a symbolic Earth: `ancient` gathers the land into one big southern landmass; modern scatters it into continents with ice caps */
const earthTexture = (ancient: boolean) => dataTexture(1024, 512, (img, w, h) => {
  const n = noise3(ancient ? 410 : 2024), m = noise3(77), c = new THREE.Vector3(Math.cos(-0.55) * Math.cos(0.3), Math.sin(-0.55), Math.cos(-0.55) * Math.sin(0.3));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const [px, py, pz] = onSphere(w, h, x, y), e = n(px * 1.8 + 3, py * 1.8, pz * 1.8, 5), d = px * c.x + py * c.y + pz * c.z;
    const land = ancient ? e * 0.7 + (d + 1) * 0.42 - 0.95 : e - 0.53, lat = Math.abs(py), det = m(px * 9, py * 9, pz * 9, 3);
    let col: number[];
    if (land > 0) { const k = Math.min(1, land * 6); col = ancient ? [196 - 50 * k + 30 * det, 150 - 20 * k + 20 * det, 96 - 20 * k] : [104 + 70 * det - 40 * k, 170 - 30 * k + 20 * det, 84 - 10 * k]; if (!ancient && lat > 0.86) col = [244, 250, 255]; }
    else { const sh = Math.max(0, 1 + land * 9); col = [24 + 50 * sh, 104 + 80 * sh, 178 + 50 * sh]; }
    img.set([col[0], col[1], col[2], 255], (y * w + x) * 4);
  }
});
const causticTexture = () => {
  const s = 256, data = new Uint8Array(s * s * 4), r = rand(77), pts = Array.from({ length: 28 }, () => [r() * s, r() * s]);
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    let d1 = 1e9, d2 = 1e9;
    for (const [px, py] of pts) for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) { const d = Math.hypot(x - px - ox, y - py - oy); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
    const e = Math.max(0, 1 - (d2 - d1) / 9) ** 2.2, v = Math.round(255 * e); data.set([v, v, v, 255], (y * s + x) * 4);
  }
  const t = new THREE.DataTexture(data, s, s, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(7, 7); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
};
const dotTexture = () => {
  const s = 64, data = new Uint8Array(s * s * 4);
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const rr = Math.hypot(x + 0.5 - s / 2, y + 0.5 - s / 2) / (s / 2), a = Math.max(0, 1 - rr) ** 1.6; data.set([255, 255, 255, Math.round(255 * a)], (y * s + x) * 4); }
  const t = new THREE.DataTexture(data, s, s, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
};
const atmosphere = (color: THREE.ColorRepresentation, power = 2.6, strength = 1.4) => new THREE.ShaderMaterial({
  uniforms: { uColor: { value: new THREE.Color(color) }, uPow: { value: power }, uK: { value: strength } },
  vertexShader: "varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
  fragmentShader: "uniform vec3 uColor; uniform float uPow; uniform float uK; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), uPow); gl_FragColor = vec4(uColor * f * uK, f); }",
  transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
});

// ---------------------------------------------------------------- sharks and their relatives
export type SharkKind = "white" | "reef" | "hammer" | "whale" | "spiny" | "clado" | "stetha" | "jawless";
export type Shark = { root: THREE.Group; body: THREE.Group; tail: THREE.Group; kind: SharkKind; len: number; set: (f: number, rate?: number) => void };
const SPEC: Record<SharkKind, { L: number; R: number; top: string; belly: string; fin?: string; tip?: string; nose: number; tailK: number; sym?: boolean }> = {
  white: { L: 1.6, R: 0.22, top: "#6f87a3", belly: "#f4f7fb", nose: 0.8, tailK: 1 },
  reef: { L: 1.4, R: 0.165, top: "#9aa7b6", belly: "#f6f8fb", tip: "#2a3040", nose: 0.75, tailK: 1 },
  hammer: { L: 1.6, R: 0.17, top: "#8b9aab", belly: "#f2f5f9", nose: 0.7, tailK: 1.1 },
  whale: { L: 2.6, R: 0.36, top: "#38598a", belly: "#eef3f8", nose: 0.45, tailK: 0.9 },
  spiny: { L: 0.9, R: 0.105, top: "#6f8b5a", belly: "#e6e9c8", nose: 0.7, tailK: 0.9 },
  clado: { L: 1.3, R: 0.16, top: "#8a7656", belly: "#ede0c4", nose: 0.5, tailK: 1.1, sym: true },
  stetha: { L: 1.05, R: 0.17, top: "#6c6a5c", belly: "#e8e4d4", nose: 0.55, tailK: 1 },
  jawless: { L: 0.9, R: 0.13, top: "#7c6a54", belly: "#d9ccb2", nose: 0.4, tailK: 0.7 },
};
const finGeo = (pts: [number, number][], thick = 0.018) => {
  const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i + 1 < pts.length; i += 2) s.quadraticCurveTo(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelThickness: thick * 0.8, bevelSize: thick * 0.8, bevelSegments: 3, curveSegments: 10 }); g.translate(0, 0, -thick / 2); return g;
};
const DORSAL = finGeo([[0.13, 0], [0.04, 0.2], [-0.09, 0.3], [-0.07, 0.12], [-0.14, 0]]);
const SMALLFIN = finGeo([[0.06, 0], [0.02, 0.07], [-0.04, 0.1], [-0.03, 0.04], [-0.07, 0]], 0.012);
const TAILFIN = finGeo([[0.02, 0.03], [-0.14, 0.14], [-0.3, 0.36], [-0.2, 0.12], [-0.13, 0], [-0.2, -0.07], [-0.22, -0.2], [-0.08, -0.06], [0.02, -0.03]]);
const TAILSYM = finGeo([[0.02, 0.03], [-0.12, 0.12], [-0.28, 0.32], [-0.18, 0.1], [-0.14, 0], [-0.18, -0.1], [-0.28, -0.32], [-0.12, -0.12], [0.02, -0.03]]);
const SIMPLETAIL = finGeo([[0.02, 0.03], [-0.1, 0.06], [-0.22, 0.16], [-0.16, 0], [-0.22, -0.14], [-0.1, -0.05], [0.02, -0.03]]);
export const makeShark = (kind: SharkKind, seed = 1): Shark => {
  const sp = SPEC[kind], { L, R } = sp, root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  // the body: a lathe along +x, blunt or pointed at the nose, countershaded by vertex colour
  const prof = (t: number) => R * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.62)), 0.72);
  const pts: THREE.Vector2[] = []; for (let i = 0; i <= 40; i++) { const t = i / 40; pts.push(new THREE.Vector2(Math.max(0.0005, prof(t) * (t > 0.82 ? Math.pow(Math.sin(((1 - t) / 0.18) * Math.PI / 2), sp.nose) : 1)), (t - 0.5) * L)); }
  const g = new THREE.LatheGeometry(pts, 40); g.rotateZ(-Math.PI / 2);
  { const p = g.getAttribute("position"), col = new Float32Array(p.count * 3), a = new THREE.Color(sp.belly), b = new THREE.Color(sp.top), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), z = p.getZ(i), k = Math.atan2(y, Math.abs(z) + 1e-6) / (Math.PI / 2); c.copy(a).lerp(b, Math.min(1, Math.max(0, 0.5 + k * 1.6))); col.set([c.r, c.g, c.b], i * 3); p.setY(i, y * 1.08); p.setZ(i, z * 0.92); }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); }
  const skin = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.38, clearcoat: 0.8, clearcoatRoughness: 0.2 });
  const trunk = mesh(g, skin); body.add(trunk);
  const finM = glossy(sp.fin ?? sp.top, 0.38), tipM = glossy(sp.tip ?? sp.top, 0.35), dark = glossy("#141826", 0.15);
  const rAt = (t: number) => R * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.62)), 0.72);
  // dorsal fin, second dorsal, pectorals, pelvics and anal fin
  if (kind !== "jawless") {
    const d = mesh(DORSAL, kind === "reef" ? tipM : finM); d.position.set(L * 0.04, rAt(0.54) * 1.0, 0); d.scale.setScalar(R / 0.2 * (kind === "whale" ? 0.75 : 1)); body.add(d);
    if (kind === "stetha") { d.visible = false; const brush = new THREE.Group(); brush.position.set(L * 0.04, rAt(0.54) * 0.95, 0); body.add(brush);
      const stem = mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.16, 12), finM); stem.position.y = 0.08; brush.add(stem);
      const top = mesh(new RoundedBoxGeometry(0.2, 0.05, 0.12, 3, 0.02), glossy("#3a3630", 0.6)); top.position.y = 0.18; brush.add(top);
      for (let i = 0; i < 24; i++) { const bt = mesh(new THREE.ConeGeometry(0.008, 0.035, 5), glossy("#2a2622", 0.6)); bt.position.set(-0.085 + (i % 8) * 0.024, 0.215, -0.04 + Math.floor(i / 8) * 0.04); brush.add(bt); } }
    const d2 = mesh(SMALLFIN, kind === "reef" ? tipM : finM); d2.position.set(-L * 0.24, rAt(0.26) * 0.95, 0); d2.scale.setScalar(R / 0.2); body.add(d2);
    for (const s of [-1, 1]) {
      const pf = mesh(DORSAL, kind === "reef" ? tipM : finM); pf.position.set(L * 0.17, -rAt(0.67) * 0.45, s * rAt(0.67) * 0.75); pf.rotation.set(s * (Math.PI / 2 + 0.55), 0, -0.25); pf.scale.set(R / 0.2 * 1.05, R / 0.2 * 0.95, R / 0.2); body.add(pf);
      const pv = mesh(SMALLFIN, finM); pv.position.set(-L * 0.16, -rAt(0.34) * 0.7, s * rAt(0.34) * 0.5); pv.rotation.set(s * (Math.PI / 2 + 0.7), 0, -0.3); pv.scale.setScalar(R / 0.2); body.add(pv);
    }
    const an = mesh(SMALLFIN, finM); an.position.set(-L * 0.27, -rAt(0.24) * 0.9, 0); an.rotation.x = Math.PI; an.scale.setScalar(R / 0.2 * 0.8); body.add(an);
    if (kind === "spiny") { // a spine before every fin, and extra paired spines along the belly
      const sp1 = new THREE.ConeGeometry(0.012, 0.13, 6); sp1.translate(0, 0.065, 0); const spM = glossy("#e8e2c8", 0.3);
      const add = (x: number, y: number, z: number, rx: number, rz: number, s = 1) => { const c = mesh(sp1, spM); c.position.set(x, y, z); c.rotation.set(rx, 0, rz); c.scale.setScalar(s); body.add(c); };
      add(L * 0.1, rAt(0.6), 0, 0, 0.45, 1.3); add(-L * 0.19, rAt(0.3), 0, 0, 0.5, 1);
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) add(L * (0.18 - i * 0.11), -rAt(0.66 - i * 0.11) * 0.7, s * rAt(0.66 - i * 0.11) * 0.5, s * 2.3, 0.6, 0.85);
    }
  }
  // the tail: a pivot at the tail stock; sharks carry a longer upper lobe (heterocercal)
  const tail = new THREE.Group(); tail.position.set(-L * 0.47, 0, 0); body.add(tail);
  const tf = mesh(kind === "clado" ? TAILSYM : kind === "jawless" ? SIMPLETAIL : TAILFIN, kind === "reef" ? tipM : finM); tf.scale.setScalar(R / 0.2 * sp.tailK * (kind === "whale" ? 0.9 : 1)); tail.add(tf);
  // head: eyes with a highlight, a gentle smile, gill slits (no teeth anywhere)
  const head = new THREE.Group(); body.add(head);
  const eyeR = R * (kind === "whale" ? 0.09 : 0.16), eyeX = L * (kind === "whale" ? 0.43 : 0.37);
  const eye = (z: number, x = eyeX, y = rAt(0.87) * 0.35) => { const e = mesh(sphere(eyeR, 20, 14), dark); e.position.set(x, y, z); head.add(e); const hl = mesh(sphere(eyeR * 0.35, 10, 8), new THREE.MeshBasicMaterial({ color: "#ffffff" })); hl.position.set(x + eyeR * 0.3, y + eyeR * 0.45, z + Math.sign(z) * eyeR * 0.75); head.add(hl); };
  if (kind === "hammer") {
    const hw = R * 3.6, hammer = mesh(new RoundedBoxGeometry(R * 1.0, R * 0.42, hw, 4, R * 0.2), skin); hammer.position.set(L * 0.44, rAt(0.9) * 0.1, 0); head.add(hammer);
    for (const s of [-1, 1]) eye(s * (hw / 2 - eyeR * 0.6), L * 0.44, rAt(0.9) * 0.15);
  } else for (const s of [-1, 1]) eye(s * rAt(0.87) * 0.82 * 0.92);
  if (kind !== "jawless") for (const s of [-1, 1]) {
    const sm = mesh(new THREE.TorusGeometry(R * (kind === "whale" ? 0.5 : 0.28), R * 0.03, 6, 20, Math.PI * 0.55), dark); sm.position.set(L * 0.42, -R * 0.32, s * R * 0.42); sm.rotation.set(0, s > 0 ? 0 : Math.PI, Math.PI * 1.22); sm.scale.set(1, 0.6, 1); head.add(sm);
    for (let k = 0; k < (kind === "spiny" ? 0 : 4); k++) { const gs = mesh(new THREE.CapsuleGeometry(R * 0.022, R * 0.4, 3, 6), glossy(new THREE.Color(sp.top).multiplyScalar(0.7), 0.4)); gs.position.set(L * (0.27 - k * 0.035), 0, s * rAt(0.77 - k * 0.035) * 0.88); gs.rotation.x = 0.1; head.add(gs); }
  } else { // the jawless armoured fish: a bony head shield
    const shield = mesh(sphere(R * 1.1, 32, 20), glossy("#a8875a", 0.35)); shield.scale.set(1.6, 0.8, 1); shield.position.set(L * 0.3, R * 0.1, 0); head.add(shield);
  }
  if (kind === "whale") { // pale spots and stripes on the back
    const r = rand(seed * 13 + 5), spot = new THREE.InstancedMesh(sphere(R * 0.055, 10, 8), new THREE.MeshPhysicalMaterial({ color: "#f2f6ff", roughness: 0.4 }), 90), m = new THREE.Matrix4();
    for (let i = 0; i < 90; i++) { const t = 0.15 + r() * 0.75, a = 0.15 + r() * (Math.PI - 0.3), rr = rAt(t); m.compose(new THREE.Vector3((t - 0.5) * L, Math.sin(a) * rr * 1.08, Math.cos(a) * rr * 0.92), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1)); spot.setMatrixAt(i, m); }
    body.add(spot);
  }
  shadowAll(root);
  const ph = seed * 1.7;
  const set = (f: number, rate = 1) => { const w = Math.sin(f * 0.16 * rate + ph); tail.rotation.y = w * 0.42; body.rotation.y = -w * 0.06; trunk.scale.set(1, 1, 1); };
  set(0);
  return { root, body, tail, kind, len: L, set };
};

// ---------------------------------------------------------------- trilobites and crinoids
export type Trilobite = { root: THREE.Group; set: (f: number) => void };
export const makeTrilobite = (seed: number, hue = "#c9814a"): Trilobite => {
  const root = new THREE.Group(), r = rand(seed), shell = glossy(hue, 0.32), shellD = glossy(new THREE.Color(hue).multiplyScalar(0.78), 0.35), eyeM = glossy("#2a1c12", 0.2);
  const ceph = mesh(sphere(0.2, 32, 20), shell); ceph.scale.set(0.62, 0.32, 1); ceph.position.x = 0.2; root.add(ceph);
  const glab = mesh(sphere(0.07, 20, 14), shellD); glab.scale.set(1.3, 0.9, 0.9); glab.position.set(0.24, 0.05, 0); root.add(glab);
  for (const s of [-1, 1]) { const e = mesh(sphere(0.03, 14, 10), eyeM); e.position.set(0.2, 0.05, s * 0.09); root.add(e);
    const sp = mesh(new THREE.ConeGeometry(0.025, 0.24, 8), shell); sp.position.set(0.04, 0, s * 0.17); sp.rotation.set(0, 0, Math.PI / 2 + 0.1); sp.rotation.y = s * 0.25; root.add(sp);
    const an = mesh(new THREE.CylinderGeometry(0.006, 0.004, 0.22, 5), shellD); an.position.set(0.38, 0.01, s * 0.05); an.rotation.set(s * 0.4, 0, -Math.PI / 2 + 0.25); root.add(an); }
  for (let i = 0; i < 8; i++) { const w = 0.3 - i * 0.022, seg = mesh(new THREE.CapsuleGeometry(0.03, w, 4, 10), i % 2 ? shell : shellD); seg.rotation.x = Math.PI / 2; seg.position.set(0.04 - i * 0.045, 0.01, 0); seg.scale.set(1, 1, 0.6); root.add(seg);
    const ax = mesh(sphere(0.032, 12, 8), shellD); ax.position.set(0.04 - i * 0.045, 0.035, 0); ax.scale.set(1, 0.7, 1); root.add(ax); }
  const pyg = mesh(sphere(0.12, 24, 16), shell); pyg.scale.set(0.7, 0.3, 1.05); pyg.position.x = -0.34; root.add(pyg);
  shadowAll(root);
  const ph = r() * 10;
  return { root, set: (f) => { root.position.y = 0.03 + 0.005 * Math.sin(f / 6 + ph); } };
};
export type Crinoid = { root: THREE.Group; crown: THREE.Group; arms: THREE.Group[]; set: (f: number) => void };
export const makeCrinoid = (seed: number, color: string, h = 1.1): Crinoid => {
  const root = new THREE.Group(), r = rand(seed), stemM = satin(new THREE.Color(color).lerp(new THREE.Color("#f1e3c8"), 0.55), 0.55), armM = satin(color, 0.5);
  const segs: THREE.Group[] = []; let parent: THREE.Object3D = root;
  for (let i = 0; i < 12; i++) { const g = new THREE.Group(); g.position.y = i ? h / 12 : 0; parent.add(g); const c = mesh(new THREE.CylinderGeometry(0.022, 0.026, h / 12 * 0.9, 10), stemM); c.position.y = h / 24; g.add(c); segs.push(g); parent = g; }
  const crown = new THREE.Group(); crown.position.y = h / 12; parent.add(crown);
  const cup = mesh(new THREE.ConeGeometry(0.08, 0.14, 12), armM); cup.rotation.x = Math.PI; cup.position.y = 0.06; crown.add(cup);
  const arms: THREE.Group[] = [];
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * TAU, arm = new THREE.Group(); arm.position.y = 0.12; arm.rotation.set(0, a, 0); crown.add(arm);
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.12, 0.16, 0), new THREE.Vector3(0.22, 0.24, 0), new THREE.Vector3(0.3, 0.16, 0), new THREE.Vector3(0.3, 0.02, 0)]);
    arm.add(mesh(new THREE.TubeGeometry(curve, 20, 0.012, 6), armM));
    for (let j = 1; j < 12; j++) { const p = curve.getPoint(j / 12), tg = curve.getTangent(j / 12); for (const s of [-1, 1]) { const pin = mesh(new THREE.CylinderGeometry(0.004, 0.002, 0.07, 4), armM); pin.position.copy(p).add(new THREE.Vector3(0, 0, s * 0.03)); pin.lookAt(p.clone().add(new THREE.Vector3(-tg.y, tg.x, s * 2))); pin.rotateX(Math.PI / 2); arm.add(pin); } }
    arms.push(arm);
  }
  const hold = mesh(sphere(0.06, 16, 10), stemM); hold.scale.y = 0.5; root.add(hold);
  shadowAll(root);
  const ph = r() * 10;
  const set = (f: number) => { segs.forEach((s, i) => { s.rotation.z = Math.sin(f / 40 + ph) * 0.03 * (i > 2 ? 1 : 0); s.rotation.x = Math.cos(f / 47 + ph) * 0.02 * (i > 2 ? 1 : 0); }); arms.forEach((a, k) => { a.rotation.z = 0.25 * Math.sin(f / 18 + k * 0.6 + ph) - 0.1; }); };
  set(0);
  return { root, crown, arms, set };
};

// ---------------------------------------------------------------- the fossil scale (a dermal denticle)
export type Denticle = { root: THREE.Group; mats: THREE.MeshPhysicalMaterial[] };
export const makeDenticle = (fossil = false): Denticle => {
  const root = new THREE.Group(), col = fossil ? "#8c5a2e" : "#efe4c6";
  const enamel = new THREE.MeshPhysicalMaterial({ color: col, roughness: fossil ? 0.4 : 0.18, clearcoat: 1, clearcoatRoughness: 0.08, emissive: new THREE.Color(fossil ? "#4a2a10" : "#9fd8ff"), emissiveIntensity: fossil ? 0.15 : 0.12 });
  const baseM = new THREE.MeshPhysicalMaterial({ color: fossil ? "#6e4522" : "#d8c9a2", roughness: 0.5, clearcoat: 0.6 });
  // the base: a rounded rhomb that sits in the skin
  const bs = new THREE.Shape(); bs.moveTo(0.34, 0); bs.quadraticCurveTo(0.2, 0.22, 0, 0.28); bs.quadraticCurveTo(-0.2, 0.22, -0.34, 0); bs.quadraticCurveTo(-0.2, -0.22, 0, -0.28); bs.quadraticCurveTo(0.2, -0.22, 0.34, 0);
  const base = mesh(new THREE.ExtrudeGeometry(bs, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 4, curveSegments: 16 }), baseM); base.rotation.x = -Math.PI / 2; root.add(base);
  const neck = mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.16, 20), baseM); neck.position.y = 0.16; root.add(neck);
  // the crown: a shield that leans back to a point, with three ridges running along it
  const cs = new THREE.Shape(); cs.moveTo(0.26, 0); cs.quadraticCurveTo(0.26, 0.26, 0.02, 0.28); cs.quadraticCurveTo(-0.42, 0.22, -0.82, 0); cs.quadraticCurveTo(-0.42, -0.22, 0.02, -0.28); cs.quadraticCurveTo(0.26, -0.26, 0.26, 0);
  const crownG = new THREE.ExtrudeGeometry(cs, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 5, curveSegments: 20 });
  const crown = mesh(crownG, enamel); crown.rotation.set(-Math.PI / 2, 0, 0); crown.position.y = 0.26; const cg = new THREE.Group(); cg.add(crown); cg.rotation.z = 0.22; root.add(cg);
  const groove = new THREE.MeshPhysicalMaterial({ color: fossil ? "#5a3618" : "#bba57a", roughness: 0.4, clearcoat: 0.6 });
  for (const z of [-0.14, 0, 0.14]) { const len = 0.7 - Math.abs(z) * 2.2, rg = mesh(new THREE.CapsuleGeometry(0.04, len, 6, 12), enamel); rg.rotation.z = Math.PI / 2; rg.position.set(-0.2 + Math.abs(z) * 0.5, 0.37, z); rg.scale.set(1, 1, 0.8); cg.add(rg); }
  for (const z of [-0.07, 0.07]) { const gv = mesh(new THREE.CapsuleGeometry(0.012, 0.5, 4, 8), groove); gv.rotation.z = Math.PI / 2; gv.position.set(-0.12, 0.345, z); cg.add(gv); }
  shadowAll(root);
  return { root, mats: [enamel, baseM] };
};

// ---------------------------------------------------------------- trees
/** a Devonian cladoxylopsid: a slender trunk on a flared base, a crown of branches ending in finger-like tufts; no leaves */
export const makeProtoTree = (seed: number, h = 3): THREE.Group => {
  const g = new THREE.Group(), r = rand(seed), bark = satin(new THREE.Color("#7c6c46").offsetHSL(0, 0, (r() - 0.5) * 0.06), 0.85), twig = satin(new THREE.Color("#8fae4a").offsetHSL((r() - 0.5) * 0.03, 0, (r() - 0.5) * 0.08), 0.7);
  const trunk = mesh(new THREE.CylinderGeometry(h * 0.022, h * 0.04, h, 14, 6), bark); trunk.position.y = h / 2; g.add(trunk);
  const flare = mesh(new THREE.CylinderGeometry(h * 0.04, h * 0.085, h * 0.12, 14), bark); flare.position.y = h * 0.06; g.add(flare);
  for (let i = 0; i < 6; i++) { const scar = mesh(new THREE.TorusGeometry(h * 0.026, h * 0.004, 6, 16), bark); scar.rotation.x = Math.PI / 2; scar.position.y = h * (0.35 + i * 0.1); g.add(scar); }
  const crown = new THREE.Group(); crown.position.y = h; g.add(crown);
  const nb = 9 + Math.floor(r() * 3);
  for (let i = 0; i < nb; i++) {
    const a = (i / nb) * TAU + r() * 0.3, tilt = 0.45 + r() * 0.5, len = h * (0.18 + r() * 0.08), br = new THREE.Group(); br.rotation.set(0, a, tilt, "YXZ"); crown.add(br);
    const b = mesh(new THREE.CylinderGeometry(h * 0.006, h * 0.01, len, 6), twig); b.position.y = len / 2; br.add(b);
    for (let k = 0; k < 4; k++) { const tw = mesh(new THREE.CylinderGeometry(h * 0.003, h * 0.005, len * 0.38, 5), twig); const tg = new THREE.Group(); tg.position.y = len; tg.rotation.set((k - 1.5) * 0.35, 0, 0.3 * (k % 2 ? 1 : -1)); tw.position.y = len * 0.19; tg.add(tw); br.add(tg); }
  }
  // a few drooping old branches below the crown
  for (let i = 0; i < 3; i++) { const a = r() * TAU, br = new THREE.Group(); br.position.y = h * (0.86 - i * 0.03); br.rotation.set(0, a, 2.2 + r() * 0.4, "YXZ"); g.add(br); const b = mesh(new THREE.CylinderGeometry(h * 0.004, h * 0.007, h * 0.14, 5), satin("#9a8a5a", 0.8)); b.position.y = h * 0.07; br.add(b); }
  shadowAll(g);
  return g;
};
/** a modern leafy tree, small, for the opening comparison */
const leafyTree = (r: () => number) => {
  const g = new THREE.Group();
  const trunk = mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.8, 12), satin("#7a5233", 0.8)); trunk.position.y = 0.4; g.add(trunk);
  for (let i = 0; i < 6; i++) { const b = mesh(new THREE.IcosahedronGeometry(0.28 + r() * 0.12, 3), satin(new THREE.Color("#3fae45").offsetHSL(0, 0, (r() - 0.5) * 0.1), 0.75)); b.position.set((r() - 0.5) * 0.45, 0.95 + r() * 0.35, (r() - 0.5) * 0.45); g.add(b); }
  shadowAll(g); return g;
};

// ---------------------------------------------------------------- props
export type Portal = { root: THREE.Group; disc: THREE.Mesh; mat: THREE.ShaderMaterial; set: (open: number, t: number) => void };
const makePortal = (): Portal => {
  const root = new THREE.Group();
  const ring = mesh(new THREE.TorusGeometry(1, 0.06, 20, 120), emissiveGlow("#62f4ff", 2.2)); root.add(ring);
  const ring2 = mesh(new THREE.TorusGeometry(1.02, 0.025, 12, 120), emissiveGlow("#c58cff", 2)); ring2.position.z = 0.03; root.add(ring2);
  root.add(mesh(new THREE.TorusGeometry(1, 0.22, 12, 96), halo("#7fe7ff", 0.3)));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uA: { value: 1 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: `uniform float uT; uniform float uA; varying vec2 vUv;
      void main(){ vec2 p = vUv * 2.0 - 1.0; float r = length(p), a = atan(p.y, p.x);
        float sw = sin(a * 5.0 + r * 9.0 - uT * 2.4) * 0.5 + 0.5, sw2 = sin(a * 3.0 - r * 6.0 + uT * 1.7) * 0.5 + 0.5;
        vec3 c = mix(vec3(0.24, 0.55, 1.0), vec3(0.75, 0.45, 1.0), sw); c = mix(c, vec3(0.6, 1.0, 1.0), sw2 * 0.45); c += vec3(1.0) * pow(max(0.0, 1.0 - r), 3.0) * 0.6;
        float edge = smoothstep(1.0, 0.92, r); gl_FragColor = vec4(c, edge * uA * (0.55 + 0.25 * sw)); }`,
  });
  const disc = mesh(new THREE.CircleGeometry(0.98, 64), mat); root.add(disc);
  const set = (open: number, t: number) => { root.scale.setScalar(Math.max(0.001, open)); mat.uniforms.uT.value = t; root.visible = open > 0.002; };
  return { root, disc, mat, set };
};
export type Props = {
  all: THREE.Group; pod: THREE.Group; portal: Portal; portal2: Portal; leafy: THREE.Group; magnifier: THREE.Group; labMag: THREE.Group; bench: THREE.Group;
  denticle: Denticle; tiny: Denticle; fossil: Denticle; slab: { root: THREE.Group; left: THREE.Group; right: THREE.Group; glow: THREE.Mesh }; plinth: THREE.Group;
  earth: { root: THREE.Group; ancient: THREE.Mesh; modern: THREE.Mesh; modernMat: THREE.MeshPhysicalMaterial }; past: THREE.Group; sparkles: THREE.Group; bubbles: THREE.InstancedMesh;
};
const buildProps = (r: () => number, dot: THREE.Texture): Props => {
  const all = new THREE.Group();
  // observation pod: glass bubble, teal collar, a little lamp
  const pod = new THREE.Group(); all.add(pod);
  const glass = mesh(sphere(0.78, 64, 40), new THREE.MeshPhysicalMaterial({ color: "#c6f6ff", roughness: 0.05, transparent: true, opacity: 0.17, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false, side: THREE.DoubleSide })); glass.position.y = 0.5; pod.add(glass);
  const collar = mesh(new THREE.TorusGeometry(0.62, 0.09, 20, 96), glossy("#17b8ab", 0.25)); collar.rotation.x = Math.PI / 2; pod.add(collar);
  const pbase = mesh(sphere(0.6, 48, 24), glossy("#e9eef7", 0.3)); pbase.scale.set(1, 0.32, 1); pbase.position.y = -0.06; pod.add(pbase);
  const lamp = mesh(sphere(0.08, 16, 12), emissiveGlow("#ffe680", 1.5)); lamp.position.set(0, 0.05, 0.62); pod.add(lamp); lamp.add(mesh(sphere(0.25, 16, 12), halo("#ffe680", 0.35)));
  const portal = makePortal(), portal2 = makePortal(); all.add(portal.root, portal2.root);
  const leafy = leafyTree(r); all.add(leafy);
  // hand magnifier
  const magnifier = new THREE.Group(); all.add(magnifier);
  const mring = mesh(new THREE.TorusGeometry(0.2, 0.025, 16, 64), metal("#e0b04a", 0.2)); mring.position.y = 0.42; magnifier.add(mring);
  const lens = mesh(new THREE.CircleGeometry(0.2, 48), new THREE.MeshPhysicalMaterial({ color: "#dff8ff", roughness: 0.02, transparent: true, opacity: 0.22, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false })); lens.position.y = 0.42; magnifier.add(lens);
  const handle = mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.24, 16), glossy("#0f8f86", 0.3)); handle.position.y = 0.11; magnifier.add(handle);
  // the lab: a bench with a glowing stage, a big magnifier on an arm
  const bench = new THREE.Group(); all.add(bench);
  const top = mesh(new RoundedBoxGeometry(2.4, 0.12, 1.1, 4, 0.05), glossy("#e8eef8", 0.3)); top.position.y = 0.72; bench.add(top);
  for (const x of [-1.05, 1.05]) for (const z of [-0.4, 0.4]) { const leg = mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.72, 12), metal("#9aa6c0", 0.3)); leg.position.set(x, 0.36, z); bench.add(leg); }
  const stage = mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.06, 40), emissiveGlow("#8fe6ff", 0.8)); stage.position.set(0.25, 0.81, 0); bench.add(stage);
  shadowAll(bench);
  const labMag = new THREE.Group(); all.add(labMag);
  const lmPost = mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.9, 14), metal("#c9d2e6", 0.25)); lmPost.position.y = 0.45; labMag.add(lmPost);
  const lmArm = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.55, 12), metal("#c9d2e6", 0.25)); lmArm.rotation.z = Math.PI / 2 - 0.3; lmArm.position.set(0.24, 0.98, 0); labMag.add(lmArm);
  const lmRing = mesh(new THREE.TorusGeometry(0.28, 0.035, 16, 72), glossy("#17b8ab", 0.25)); lmRing.position.set(0.52, 1.0, 0); lmRing.rotation.x = Math.PI / 2; labMag.add(lmRing);
  const lmLens = mesh(new THREE.CircleGeometry(0.28, 48), new THREE.MeshPhysicalMaterial({ color: "#dff8ff", roughness: 0.02, transparent: true, opacity: 0.25, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false, emissive: new THREE.Color("#7fdfff"), emissiveIntensity: 0.2 })); lmLens.position.copy(lmRing.position); lmLens.rotation.x = -Math.PI / 2; labMag.add(lmLens);
  const lmGlow = mesh(new THREE.TorusGeometry(0.28, 0.1, 10, 48), halo("#7fe7ff", 0.3)); lmGlow.position.copy(lmRing.position); lmGlow.rotation.x = Math.PI / 2; labMag.add(lmGlow);
  const denticle = makeDenticle(false), tiny = makeDenticle(false), fossil = makeDenticle(true); all.add(denticle.root, tiny.root, fossil.root);
  // the layered rock slab: strata of sandstone, shale and limestone, split down the middle; it opens like a book
  const slabRoot = new THREE.Group(), left = new THREE.Group(), right = new THREE.Group(); slabRoot.add(left, right); all.add(slabRoot);
  const strata = ["#c9a46e", "#8f7a66", "#d8c39a", "#a46a48", "#bfb7a8", "#7f6a58", "#d4b07a"];
  strata.forEach((c, i) => { for (const [grp, s] of [[left, -1], [right, 1]] as [THREE.Group, number][]) { const b = mesh(new RoundedBoxGeometry(0.62, 0.16, 0.5, 2, 0.02), satin(c, 0.85)); b.position.set(s * 0.31 + (r() - 0.5) * 0.03, 0.08 + i * 0.155, 0); grp.add(b); } });
  left.position.x = 0; right.position.x = 0;
  const glow = mesh(new THREE.PlaneGeometry(0.5, 1.0), halo("#ffd27a", 0.0)); glow.position.set(0, 0.55, 0.26); slabRoot.add(glow);
  shadowAll(slabRoot);
  const plinth = new THREE.Group(); all.add(plinth);
  const pl = mesh(new RoundedBoxGeometry(1.7, 0.8, 1.0, 4, 0.06), glossy("#f4ede2", 0.35)); pl.position.y = 0.4; plinth.add(pl);
  const plTrim = mesh(new RoundedBoxGeometry(1.76, 0.06, 1.06, 3, 0.02), metal("#d9b25a", 0.25)); plTrim.position.y = 0.78; plinth.add(plTrim);
  shadowAll(plinth);
  // a symbolic Earth: the ancient continents underneath, the modern ones fading in on a skin above
  const earthRoot = new THREE.Group(); all.add(earthRoot);
  const ancient = mesh(sphere(1, 96, 64), new THREE.MeshPhysicalMaterial({ map: earthTexture(true), roughness: 0.6, clearcoat: 0.4 })); earthRoot.add(ancient);
  const modernMat = new THREE.MeshPhysicalMaterial({ map: earthTexture(false), roughness: 0.6, clearcoat: 0.4, transparent: true, opacity: 0 });
  const modern = mesh(sphere(1.003, 96, 64), modernMat); earthRoot.add(modern);
  earthRoot.add(mesh(sphere(1.07, 64, 40), atmosphere("#8fe6ff", 2.4, 1.6)));
  // the view through the final portal: a fossil scale and two primitive trees
  const past = new THREE.Group(); all.add(past);
  { const d = makeDenticle(true); d.root.scale.setScalar(0.4); d.root.position.set(0, 0.2, 0); past.add(d.root); for (const [i, x] of [-0.7, 0.75].entries()) { const t = makeProtoTree(900 + i, 1.4 + i * 0.3); t.position.set(x, -0.6, -0.3); past.add(t); } }
  // sparkles (camera-facing twinkles)
  const sparkles = new THREE.Group(); all.add(sparkles);
  const tw = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, rr = i % 2 ? 0.03 : 0.16; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) tw.lineTo(x, y); else tw.moveTo(x, y); }
  const twG = new THREE.ShapeGeometry(tw), twM = new THREE.MeshBasicMaterial({ color: "#fff7d6", transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
  for (let i = 0; i < 24; i++) { const s = mesh(twG, twM); s.add(mesh(new THREE.PlaneGeometry(0.4, 0.4), new THREE.MeshBasicMaterial({ map: dot, color: "#bff6ff", transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }))); sparkles.add(s); }
  const bubbles = new THREE.InstancedMesh(sphere(0.04, 16, 12), new THREE.MeshPhysicalMaterial({ color: "#e8fbff", roughness: 0.05, transparent: true, opacity: 0.45, clearcoat: 1, emissive: new THREE.Color("#bff2ff"), emissiveIntensity: 0.2 }), 60);
  bubbles.userData.seeds = Array.from({ length: 60 }, () => [r(), r(), r(), r()]); all.add(bubbles);
  return { all, pod, portal, portal2, leafy, magnifier, labMag, bench, denticle, tiny, fossil, slab: { root: slabRoot, left, right, glow }, plinth, earth: { root: earthRoot, ancient, modern, modernMat }, past, sparkles, bubbles };
};

// ---------------------------------------------------------------- sets
const lumpy = (r: number, seed: number, amt = 0.12) => {
  const g = new THREE.IcosahedronGeometry(r, 4), p = g.getAttribute("position"), rr = rand(seed), bumps = Array.from({ length: 9 }, () => new THREE.Vector3(rr() - 0.5, rr() - 0.5, rr() - 0.5).normalize()), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = v.clone().normalize(); let k = 0; for (const b of bumps) k += Math.max(0, n.dot(b)) ** 6; v.multiplyScalar(1 + amt * k); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
};
const colouredPlane = (size: number, seg: number, height: (x: number, z: number) => number, colour: (x: number, z: number, y: number, c: THREE.Color) => void, mat: Partial<THREE.MeshStandardMaterialParameters> = {}) => {
  const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2);
  const p = g.getAttribute("position"), col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = height(x, z); p.setY(i, y); colour(x, z, y, c); col.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const m = mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, ...mat })); m.receiveShadow = true; return m;
};
export type Seabed = { root: THREE.Group; floor: THREE.Mesh; crinoids: Crinoid[]; trilobites: Trilobite[]; rocks: THREE.Group };
const buildSeabed = (r: () => number, caustics: THREE.Texture): Seabed => {
  const root = new THREE.Group();
  const a = new THREE.Color("#e9d3a2"), b = new THREE.Color("#c4a576");
  const floor = colouredPlane(80, 160, (x, z) => 0.04 * Math.sin(x * 3.1 + Math.sin(z * 0.7) * 2) + 0.15 * Math.sin(x * 0.3) * Math.cos(z * 0.25) * Math.min(1, Math.hypot(x, z) / 4),
    (x, z, _y, c) => c.copy(a).lerp(b, 0.5 + 0.5 * Math.sin(x * 0.8 + z * 0.6)), { emissiveMap: caustics, emissive: new THREE.Color("#bff4ff"), emissiveIntensity: 0.3 });
  root.add(floor);
  const rocks = new THREE.Group(); root.add(rocks); const rockM = satin("#8a7f9e", 0.85);
  const clearZ = (x: number, z: number) => (z > -1.4 && Math.abs(x) < 4.5 ? -2.2 - Math.abs(z) * 0.6 : z);
  for (let i = 0; i < 24; i++) { const an = r() * TAU, d = 2.2 + r() * 12, rk = mesh(lumpy(0.3 + r() * 0.7, 100 + i, 0.25), rockM); rk.position.set(Math.cos(an) * d, 0, clearZ(Math.cos(an) * d, Math.sin(an) * d - 3)); rk.scale.y = 0.6; rk.rotation.y = r() * 6; rk.castShadow = rk.receiveShadow = true; rocks.add(rk); }
  // sponges: simple vases
  for (let i = 0; i < 10; i++) { const an = r() * TAU, d = 3 + r() * 9, sp = mesh(new THREE.CylinderGeometry(0.14, 0.07, 0.4 + r() * 0.3, 14, 1, true), satin(["#e9b36a", "#d98a6a", "#c7b0e0"][i % 3], 0.8)); (sp.material as THREE.Material).side = THREE.DoubleSide; sp.position.set(Math.cos(an) * d, 0.2, clearZ(Math.cos(an) * d, Math.sin(an) * d - 3)); rocks.add(sp); }
  const cols = ["#ff7eb6", "#b58cff", "#ffb347", "#ff8a6a", "#ffd23f"], crinoids: Crinoid[] = [];
  for (let i = 0; i < 16; i++) { const c = makeCrinoid(200 + i, cols[i % cols.length], 0.8 + r() * 0.8), an = r() * TAU, d = i < 5 ? 1.2 + r() * 1.5 : 2.5 + r() * 8; c.root.position.set(Math.cos(an) * d, 0, clearZ(Math.cos(an) * d, Math.sin(an) * d - 2)); c.root.rotation.y = r() * 6; root.add(c.root); crinoids.push(c); }
  const trilobites: Trilobite[] = [];
  for (let i = 0; i < 14; i++) { const t = makeTrilobite(300 + i, ["#c9814a", "#b8693e", "#d49a5a"][i % 3]), an = r() * TAU, d = 0.8 + r() * 6; t.root.position.set(Math.cos(an) * d, 0.03, clearZ(Math.cos(an) * d, Math.sin(an) * d - 1.5)); t.root.rotation.y = r() * 6; t.root.scale.setScalar(0.5 + r() * 0.5); root.add(t.root); trilobites.push(t); }
  return { root, floor, crinoids, trilobites, rocks };
};
export type Coast = { root: THREE.Group; sea: THREE.Mesh; seaGeo: THREE.PlaneGeometry; seaBase: Float32Array };
const buildCoast = (r: () => number): Coast => {
  const root = new THREE.Group(), n = noise3(91);
  // land rises on the left (x < 0): bare rock and sand; a few low green mats near the shore
  const h = (x: number, z: number) => { const shore = -x * 0.35 + 0.6 * Math.sin(z * 0.25) - 0.2; return Math.max(-0.6, shore + (n(x * 0.25 + 9, 0, z * 0.25, 4) - 0.5) * 2.4 * Math.max(0, Math.min(1, shore + 0.6))); };
  const rock = new THREE.Color("#9c8a74"), sand = new THREE.Color("#d9c29a"), dk = new THREE.Color("#6f6355");
  const land = colouredPlane(120, 200, h, (x, z, y, c) => { c.copy(sand).lerp(rock, Math.min(1, Math.max(0, y * 0.6))).lerp(dk, Math.max(0, n(x * 0.8, 3, z * 0.8, 3) - 0.55) * 1.4); });
  land.position.set(0, 0, 0); root.add(land);
  const mat = new THREE.InstancedMesh(lumpy(0.3, 5, 0.3), satin("#6f9a4a", 0.9), 80), m = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < 80; i++) { const z = (r() - 0.5) * 50, x = -0.6 + 1.6 * Math.sin(z * 0.25) / 0.35 * 0.35 - r() * 3.2 - 0.8, y = h(x, z); m.compose(new THREE.Vector3(x, y + 0.02, z), q, new THREE.Vector3(0.6 + r(), 0.12, 0.6 + r())); mat.setMatrixAt(i, m); }
  mat.receiveShadow = true; root.add(mat);
  for (let i = 0; i < 18; i++) { const rk = mesh(lumpy(0.4 + r() * 0.8, 400 + i, 0.3), satin("#8a7b68", 0.9)); const z = (r() - 0.5) * 40, x = -2 - r() * 10; rk.position.set(x, h(x, z), z); rk.scale.y = 0.6; rk.castShadow = rk.receiveShadow = true; root.add(rk); }
  const seaGeo = new THREE.PlaneGeometry(160, 160, 90, 90); seaGeo.rotateX(-Math.PI / 2);
  const sea = mesh(seaGeo, new THREE.MeshPhysicalMaterial({ color: "#1f7fbf", roughness: 0.12, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: 0.92 })); sea.position.y = -0.05; root.add(sea);
  const seaBase = new Float32Array(seaGeo.getAttribute("position").array as Float32Array);
  return { root, sea, seaGeo, seaBase };
};
export type Forest = { root: THREE.Group; trees: THREE.Group[] };
const buildForest = (r: () => number): Forest => {
  const root = new THREE.Group();
  const a = new THREE.Color("#7c6a44"), b = new THREE.Color("#5f7a3a");
  root.add(colouredPlane(80, 120, (x, z) => 0.05 * Math.sin(x * 1.3) * Math.cos(z * 0.9), (x, z, _y, c) => c.copy(a).lerp(b, 0.5 + 0.5 * Math.sin(x * 0.7 + z * 0.4))));
  const trees: THREE.Group[] = [];
  for (let i = 0; i < 26; i++) { let x = (r() - 0.5) * 18, z = -1 - r() * 22; if (Math.abs(x) < 1.1 && z > -6) x += x < 0 ? -1.4 : 1.4; const t = makeProtoTree(500 + i, 2.6 + r() * 2.4); t.position.set(x, 0, z); t.rotation.y = r() * 6; root.add(t); trees.push(t); }
  // low leafless stems (psilophyte-like) and moss mats
  const stem = new THREE.CylinderGeometry(0.008, 0.012, 0.3, 4); stem.translate(0, 0.15, 0);
  const NS = 1600, stems = new THREE.InstancedMesh(stem, new THREE.MeshStandardMaterial({ roughness: 0.8 }), NS), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  for (let i = 0; i < NS; i++) { const x = (r() - 0.5) * 20, z = 2 - r() * 24; e.set((r() - 0.5) * 0.5, r() * 6, (r() - 0.5) * 0.5); q.setFromEuler(e); const s = 0.6 + r() * 1.4; m.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(s, s, s)); stems.setMatrixAt(i, m); stems.setColorAt(i, c.set("#7fa03a").lerp(new THREE.Color("#b8c25a"), r())); }
  root.add(stems);
  const mossG = lumpy(0.25, 8, 0.3), moss = new THREE.InstancedMesh(mossG, satin("#5f8a3a", 0.9), 120);
  for (let i = 0; i < 120; i++) { const x = (r() - 0.5) * 20, z = -1.5 - r() * 22; m.compose(new THREE.Vector3(x, 0, z), q.identity(), new THREE.Vector3(0.6 + r(), 0.25, 0.6 + r())); moss.setMatrixAt(i, m); }
  moss.receiveShadow = true; root.add(moss);
  return { root, trees };
};
export type Timeline = { root: THREE.Group; path: THREE.Mesh; scales: THREE.Group[]; trees: THREE.Group[]; pads: THREE.Mesh[] };
const buildTimeline = (r: () => number): Timeline => {
  const root = new THREE.Group();
  // left: the sea (x < 0); right: the land (x > 0); a glowing path runs along z = 0 from one to the other
  const sea = mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshPhysicalMaterial({ color: "#2a8fd0", roughness: 0.15, clearcoat: 1, emissive: new THREE.Color("#1a5f9a"), emissiveIntensity: 0.25 })); sea.rotation.x = -Math.PI / 2; sea.position.set(-20, -0.02, 0); root.add(sea);
  const a = new THREE.Color("#8a7a52"), b = new THREE.Color("#6f8a42");
  const land = colouredPlane(40, 60, (x, z) => 0.03 * Math.sin(x + z), (x, z, _y, c) => c.copy(a).lerp(b, 0.5 + 0.5 * Math.sin(x * 0.6 + z * 0.5))); land.position.x = 20; root.add(land);
  const shore = mesh(new THREE.PlaneGeometry(1.2, 40), satin("#e2cfa0", 0.9)); shore.rotation.x = -Math.PI / 2; shore.position.set(0.2, 0.0, 0); root.add(shore);
  const curve = new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => new THREE.Vector3(-7 + i * (14 / 12), 0.05, 0.25 * Math.sin(i * 0.9))));
  const path = mesh(new THREE.TubeGeometry(curve, 200, 0.05, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color("#7ff4ff").multiplyScalar(1.4), toneMapped: false })); root.add(path);
  root.add(mesh(new THREE.TubeGeometry(curve, 200, 0.16, 10), halo("#7ff4ff", 0.22)));
  const pads: THREE.Mesh[] = [], scales: THREE.Group[] = [], trees: THREE.Group[] = [];
  for (const x of [-5, -3.2]) { const p = mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.12, 32), emissiveGlow("#62f4ff", 0.9)); p.position.set(x, 0.06, 0.6); root.add(p); pads.push(p); const d = makeDenticle(false); d.root.position.set(x, 0.2, 0.6); d.root.scale.setScalar(0.5); root.add(d.root); scales.push(d.root); }
  for (const [i, x] of [2.2, 3.4, 4.6, 5.9].entries()) { const t = makeProtoTree(700 + i, 1.8 + r() * 0.8); t.position.set(x, 0, -0.9 - (i % 2) * 0.5); root.add(t); trees.push(t); }
  return { root, path, scales, trees, pads };
};

// ---------------------------------------------------------------- the world
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rimA: THREE.DirectionalLight; rimB: THREE.DirectionalLight; fill: THREE.HemisphereLight; fog: THREE.Fog;
  caustics: THREE.Texture; snow: THREE.Points; stars: THREE.Points; studio: THREE.Group; mike: Mike;
  seabed: Seabed; coast: Coast; forest: Forest; timeline: Timeline; sharks: Record<SharkKind, Shark>; extra: Shark[]; ghosts: Shark[]; props: Props };
export const buildWorld = (env: Env, renderer: THREE.WebGLRenderer): World => {
  void env;
  const scene = new THREE.Scene(), fog = new THREE.Fog(new THREE.Color("#1580b8"), 5, 26); scene.fog = fog;
  { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.45; pm.dispose(); }
  const key = new THREE.DirectionalLight("#fff3d6", 2.4); key.position.set(2, 9, 4); scene.add(key, key.target);
  softShadows(key, { size: 6, mapSize: 2048 });
  const rimA = new THREE.DirectionalLight("#5ff2ff", 2.4); rimA.position.set(-5, 3, -5); scene.add(rimA, rimA.target);
  const rimB = new THREE.DirectionalLight("#ff9ad6", 1.3); rimB.position.set(5, 2, -5); scene.add(rimB, rimB.target);
  const fill = new THREE.HemisphereLight("#9fe6ff", "#24406e", 1.0); scene.add(fill);
  const r = rand(23), dot = dotTexture(), caustics = causticTexture();
  // the studio of shot 1: a round stage on a soft floor
  const studio = new THREE.Group(); scene.add(studio);
  const sfloor = mesh(new THREE.CircleGeometry(30, 64), new THREE.MeshStandardMaterial({ color: "#2c3f7a", roughness: 0.9 })); sfloor.rotation.x = -Math.PI / 2; sfloor.receiveShadow = true; studio.add(sfloor);
  const sstage = mesh(new THREE.CylinderGeometry(2.2, 2.3, 0.12, 64), glossy("#3c58a8", 0.35)); sstage.position.y = 0.0; sstage.receiveShadow = true; studio.add(sstage);
  const srim = mesh(new THREE.TorusGeometry(2.25, 0.03, 10, 128), emissiveGlow("#62f4ff", 1.2)); srim.rotation.x = Math.PI / 2; srim.position.y = 0.06; studio.add(srim);
  const seabed = buildSeabed(r, caustics); scene.add(seabed.root);
  const coast = buildCoast(r); scene.add(coast.root);
  const forest = buildForest(r); scene.add(forest.root);
  const timeline = buildTimeline(r); scene.add(timeline.root);
  // marine snow and stars
  const NS = 1600, sp = new Float32Array(NS * 3); for (let i = 0; i < NS; i++) sp.set([(r() - 0.5) * 16, r() * 7, (r() - 0.5) * 16 - 2], i * 3);
  const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(sp, 3));
  const snow = new THREE.Points(sg, new THREE.PointsMaterial({ size: 3.2, sizeAttenuation: false, map: dot, color: "#e6fbff", transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); scene.add(snow);
  const NT = 900, tp = new Float32Array(NT * 3); for (let i = 0; i < NT; i++) { const a = r() * TAU, b = Math.acos(2 * r() - 1), d = 30 + r() * 20; tp.set([Math.sin(b) * Math.cos(a) * d, Math.cos(b) * d, Math.sin(b) * Math.sin(a) * d], i * 3); }
  const tg = new THREE.BufferGeometry(); tg.setAttribute("position", new THREE.BufferAttribute(tp, 3));
  const stars = new THREE.Points(tg, new THREE.PointsMaterial({ size: 3, sizeAttenuation: false, map: dot, color: "#ffffff", transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })); scene.add(stars);
  const mike = buildMike(); scene.add(mike.rig.root);
  mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  const kinds: SharkKind[] = ["white", "reef", "hammer", "whale", "spiny", "clado", "stetha", "jawless"];
  const sharks = Object.fromEntries(kinds.map((k, i) => { const s = makeShark(k, i + 1); scene.add(s.root); return [k, s]; })) as Record<SharkKind, Shark>;
  const extra = [makeShark("white", 11), makeShark("reef", 12), makeShark("hammer", 13), makeShark("white", 14)]; extra.forEach((s) => scene.add(s.root));
  const ghosts = Array.from({ length: 5 }, (_, i) => { const s = makeShark("jawless", 20 + i); scene.add(s.root); return s; });
  const props = buildProps(r, dot); scene.add(props.all);
  return { scene, key, rimA, rimB, fill, fog, caustics, snow, stars, studio, mike, seabed, coast, forest, timeline, sharks, extra, ghosts, props };
};

export type Name = "mike" | "studio" | "seabed" | "coast" | "forest" | "timeline" | "snow" | "stars" | "pod" | "portal" | "portal2" | "leafy" | "magnifier" | "labMag" | "bench" | "denticle" | "tiny" | "fossil" | "slab" | "plinth" | "earth" | "past" | "sparkles" | "bubbles";
export const showOnly = (w: World, names: Name[], sharks: string[] = []) => {
  const on = new Set<string>(names);
  const objs: Record<Name, THREE.Object3D> = { mike: w.mike.rig.root, studio: w.studio, seabed: w.seabed.root, coast: w.coast.root, forest: w.forest.root, timeline: w.timeline.root, snow: w.snow, stars: w.stars,
    pod: w.props.pod, portal: w.props.portal.root, portal2: w.props.portal2.root, leafy: w.props.leafy, magnifier: w.props.magnifier, labMag: w.props.labMag, bench: w.props.bench, denticle: w.props.denticle.root, tiny: w.props.tiny.root, fossil: w.props.fossil.root,
    slab: w.props.slab.root, plinth: w.props.plinth, earth: w.props.earth.root, past: w.props.past, sparkles: w.props.sparkles, bubbles: w.props.bubbles };
  for (const [k, o] of Object.entries(objs)) o.visible = on.has(k);
  const sOn = new Set(sharks);
  for (const [k, s] of Object.entries(w.sharks)) s.root.visible = sOn.has(k);
  w.extra.forEach((s, i) => (s.root.visible = sOn.has(`extra${i}`)));
  w.ghosts.forEach((s, i) => (s.root.visible = sOn.has(`ghost${i}`)));
};
