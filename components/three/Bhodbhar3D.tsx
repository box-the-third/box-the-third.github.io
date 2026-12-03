"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/**
 * Temu Bhodbhar in 3D: a chibi viking in a tiny navy suit, shiny black shoes
 * and a gold watch, built from Three.js primitives (no model files).
 * Props drive the animation: walking (leg/arm swing + bounce), facing (-1 left,
 * 0 front, 1 right) and talking (little nods).
 */
export type Bhodbhar3DProps = {
  width: number;
  height: number;
  walking: boolean;
  facing: number;
  talking: boolean;
  /** Dead hang: arms up gripping an edge, body limp and swaying. */
  hang?: boolean;
  /** Mid-jump: arms thrown up, legs tucked. */
  air?: boolean;
  /** Head turn while hanging: -1 looks screen-left, 1 screen-right. */
  gaze?: number;
  /** Head pitch: -1 looks up, 1 looks down. */
  look?: number;
  /** Sprint instead of walk: faster cadence, pumping arms, forward lean, airborne bounce. */
  run?: boolean;
  /** Hold the right fist out toward the viewer for a fist bump. */
  bump?: boolean;
  /**
   * Weightless: he hangs in the air and the page's scroll pulls on him like gravity.
   * Scroll down and he drops, limbs and tie trailing up; scroll up and he is hauled skyward,
   * arms pinned, legs trailing. Let go and he overshoots and bobs back.
   */
  float?: boolean;
  /** Increment to play the bump impact (fist recoils, body rocks back). */
  hit?: number;
  /** While bumping: the fist's position in canvas pixels, so a hit target can sit on it. */
  onFist?: (x: number, y: number) => void;
  onFail?: () => void;
};

const FOV = 28;
// Floating, he tumbles and throws his arms out, so draw past the layout box on every side or the
// horns get cut off. The box itself (and so the click target) stays the same size.
const bleed = (float: boolean) => (float ? 1.4 : 1);
const fovFor = (float: boolean) =>
  THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * bleed(float)));

const std = (color: string, rough = 0.6, metal = 0, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });

function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  return m;
}

function buildHorn(mat: THREE.Material) {
  const g = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.3, 0.02, 0),
    new THREE.Vector3(0.58, 0.28, 0),
    new THREE.Vector3(0.66, 0.72, 0),
  ]);
  g.add(mesh(new THREE.TubeGeometry(curve, 24, 0.085, 12, false), mat));
  const tan = curve.getTangent(1).normalize();
  const tip = mesh(new THREE.ConeGeometry(0.085, 0.3, 14), mat);
  tip.position.copy(curve.getPoint(1)).addScaledVector(tan, 0.13);
  tip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan);
  g.add(tip);
  return g;
}

function buildModel() {
  const skin = std("#f2ad8e", 0.7);
  const blond = std("#e2e88c", 0.75);
  const blondLight = std("#f0f4ac", 0.75);
  const navy = std("#1f2a44", 0.65);
  const navyLight = std("#2c3b5e", 0.65);
  const white = std("#ffffff", 0.6);
  const teal = std("#27d9b8", 0.4, 0, { emissive: new THREE.Color("#0b8a74"), emissiveIntensity: 0.5 });
  const gold = std("#f4c542", 0.18, 1);
  const hornMat = std("#5c5648", 0.55);
  const shoeMat = std("#0a0a0c", 0.1, 0.55);
  const ink = std("#1a1608", 0.7);

  const root = new THREE.Group();

  // --- ground shadow
  const shadow = mesh(
    new THREE.CircleGeometry(0.7, 32),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false }),
    0,
    0.01,
    0.05
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(1, 0.55, 1);
  root.add(shadow);

  // --- legs (pivot at hips) with shiny shoes
  const makeLeg = (x: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0.74, 0);
    g.add(mesh(new THREE.CapsuleGeometry(0.15, 0.3, 6, 14), navy, 0, -0.27, 0));
    const shoe = mesh(new THREE.SphereGeometry(0.2, 24, 16), shoeMat, 0, -0.63, 0.1);
    shoe.scale.set(0.95, 0.55, 1.55);
    g.add(shoe);
    return g;
  };
  const legL = makeLeg(-0.2);
  const legR = makeLeg(0.2);
  root.add(legL, legR);

  // --- torso: suit jacket, shirt, tie
  const torso = new THREE.Group();
  torso.position.set(0, 1.05, 0);
  const jacket = mesh(new THREE.CapsuleGeometry(0.4, 0.4, 8, 18), navy);
  jacket.scale.set(1, 1, 0.78);
  torso.add(jacket);
  const shirt = mesh(new THREE.BoxGeometry(0.2, 0.55, 0.02), white, 0, 0.1, 0.315);
  torso.add(shirt);
  // hinged at the knot so it can fly up in free fall
  const tie = new THREE.Group();
  tie.position.set(0, 0.23, 0.33);
  tie.add(mesh(new THREE.BoxGeometry(0.085, 0.42, 0.02), teal, 0, -0.21, 0));
  const knot = mesh(new THREE.BoxGeometry(0.11, 0.09, 0.025), teal, 0, 0.27, 0.33);
  torso.add(tie, knot);
  const lapelL = mesh(new THREE.BoxGeometry(0.11, 0.5, 0.025), navyLight, -0.17, 0.1, 0.32);
  lapelL.rotation.z = 0.28;
  const lapelR = mesh(new THREE.BoxGeometry(0.11, 0.5, 0.025), navyLight, 0.17, 0.1, 0.32);
  lapelR.rotation.z = -0.28;
  torso.add(lapelL, lapelR);
  torso.add(mesh(new THREE.BoxGeometry(0.14, 0.09, 0.02), white, 0.22, 0.14, 0.325));
  torso.add(mesh(new THREE.SphereGeometry(0.035, 12, 10), gold, 0, -0.18, 0.33));
  root.add(torso);

  // --- arms (pivot at shoulders). Watch on the character's right wrist (viewer's left).
  const makeArm = (side: 1 | -1) => {
    const g = new THREE.Group();
    g.position.set(side * 0.54, 1.3, 0);
    g.add(mesh(new THREE.CapsuleGeometry(0.125, 0.4, 6, 14), navy, 0, -0.3, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.06, 16), white, 0, -0.56, 0));
    const hand = mesh(new THREE.SphereGeometry(0.135, 16, 14), skin, 0, -0.68, 0);
    hand.name = "hand";
    g.add(hand);
    // knuckles: a little ridge so the hand reads as a fist when it's pointed at you
    for (const kx of [-0.06, 0, 0.06]) hand.add(mesh(new THREE.SphereGeometry(0.048, 10, 8), skin, kx, -0.11, 0.05));
    if (side === -1) {
      const band = mesh(new THREE.TorusGeometry(0.128, 0.03, 10, 24), gold, 0, -0.5, 0);
      band.rotation.x = Math.PI / 2;
      const bezel = mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.05, 20), gold, -0.135, -0.5, 0);
      bezel.rotation.z = Math.PI / 2;
      const face = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.056, 20), std("#fffbe6", 0.3), -0.138, -0.5, 0);
      face.rotation.z = Math.PI / 2;
      g.add(band, bezel, face);
    }
    return g;
  };
  const armL = makeArm(-1);
  const armR = makeArm(1);
  root.add(armL, armR);

  // --- head
  const head = new THREE.Group();
  head.position.set(0, 1.95, 0);
  const skull = mesh(new THREE.SphereGeometry(0.6, 36, 28), skin);
  skull.scale.set(1, 0.95, 0.96);
  head.add(skull);

  // hair cap + fringe
  const hair = mesh(new THREE.SphereGeometry(0.645, 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.55), blond, 0, 0.03, -0.02);
  hair.rotation.x = -0.18;
  head.add(hair);
  const fringe = mesh(new THREE.SphereGeometry(0.3, 20, 14), blondLight, -0.14, 0.5, 0.36);
  fringe.scale.set(1.5, 0.5, 0.9);
  fringe.rotation.z = 0.28;
  head.add(fringe);

  // ears
  head.add(mesh(new THREE.SphereGeometry(0.12, 14, 12), skin, -0.6, -0.04, 0));
  head.add(mesh(new THREE.SphereGeometry(0.12, 14, 12), skin, 0.6, -0.04, 0));

  // headband + gem
  const band = mesh(new THREE.TorusGeometry(0.55, 0.075, 14, 48), gold, 0, 0.3, 0);
  band.rotation.x = Math.PI / 2;
  head.add(band);
  const gem = mesh(new THREE.OctahedronGeometry(0.11), teal, 0, 0.31, 0.57);
  gem.scale.set(0.85, 1.25, 0.6);
  head.add(gem);

  // eyes (blink group), angry brows
  const eyes = new THREE.Group();
  for (const x of [-0.22, 0.22]) {
    const w = mesh(new THREE.SphereGeometry(0.135, 20, 16), white, x, 0.0, 0.5);
    w.scale.set(1, 1.1, 0.55);
    const p = mesh(new THREE.SphereGeometry(0.068, 16, 12), ink, x + (x < 0 ? 0.012 : -0.012), 0.0, 0.575);
    const s = mesh(new THREE.SphereGeometry(0.022, 8, 8), white, x + 0.03, 0.035, 0.635);
    eyes.add(w, p, s);
  }
  head.add(eyes);
  const browL = mesh(new THREE.BoxGeometry(0.28, 0.065, 0.06), std("#7a6a22", 0.8), -0.22, 0.15, 0.53);
  browL.rotation.z = -0.36;
  const browR = mesh(new THREE.BoxGeometry(0.28, 0.065, 0.06), std("#7a6a22", 0.8), 0.22, 0.15, 0.53);
  browR.rotation.z = 0.36;
  head.add(browL, browR);
  const braids: THREE.Group[] = [];

  // nose, moustache, beard, braids
  head.add(mesh(new THREE.SphereGeometry(0.095, 16, 12), std("#e98c78", 0.6), 0, -0.14, 0.58));
  for (const s of [-1, 1]) {
    const m = mesh(new THREE.SphereGeometry(0.2, 20, 14), blond, s * 0.2, -0.27, 0.5);
    m.scale.set(1.5, 0.55, 0.8);
    m.rotation.z = s * -0.3;
    const curl = mesh(new THREE.SphereGeometry(0.09, 12, 10), blond, s * 0.44, -0.2, 0.43);
    head.add(m, curl);
    // hinged where it leaves the beard, for the same reason
    const braidG = new THREE.Group();
    braidG.position.set(s * 0.56, -0.3, 0.05);
    const braid = mesh(new THREE.SphereGeometry(0.12, 14, 12), blond, 0, -0.2, 0);
    braid.scale.set(1, 1.5, 1);
    const tieBand = mesh(new THREE.TorusGeometry(0.1, 0.03, 8, 16), teal, 0, -0.1, 0);
    tieBand.rotation.x = Math.PI / 2;
    braidG.add(braid, tieBand);
    braids.push(braidG);
    head.add(braidG);
  }
  const beard = mesh(new THREE.SphereGeometry(0.36, 24, 18), blond, 0, -0.5, 0.26);
  beard.scale.set(1, 0.9, 0.8);
  head.add(beard);
  const mouth = mesh(new THREE.SphereGeometry(0.06, 12, 8), std("#e98c78", 0.6), 0, -0.4, 0.58);
  head.add(mouth);

  // horns
  const hornL = buildHorn(hornMat);
  hornL.position.set(-0.5, 0.42, 0);
  hornL.scale.x = -1;
  hornL.rotation.z = 0.15;
  const hornR = buildHorn(hornMat);
  hornR.position.set(0.5, 0.42, 0);
  hornR.rotation.z = -0.15;
  head.add(hornL, hornR);

  root.add(head);
  root.rotation.order = "YXZ"; // lean (x) happens after turning (y), so "forward" is always the travel direction
  const fist = armL.getObjectByName("hand") as THREE.Object3D; // the character's right hand (viewer's left)
  return { root, head, torso, legL, legR, armL, armR, eyes, fist, tie, braids, browL, browR, mouth, shadow };
}

export default function Bhodbhar3D({
  width, height, walking, facing, talking, hang = false, air = false, gaze = 0, look = 0,
  run = false, bump = false, hit = 0, float = false, onFist, onFail,
}: Bhodbhar3DProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const propsRef = useRef({ walking, facing, talking, hang, air, gaze, look, run, bump, hit, float, onFist, width, height });
  propsRef.current = { walking, facing, talking, hang, air, gaze, look, run, bump, hit, float, onFist, width, height };
  const apiRef = useRef<{ resize: (w: number, h: number) => void } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
    } catch {
      onFail?.();
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    const k = bleed(float);
    renderer.setSize(width * k, height * k, false);
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.55;

    const camera = new THREE.PerspectiveCamera(fovFor(float), width / height, 0.1, 50);
    camera.position.set(0, 1.55, 9.4);
    camera.lookAt(0, 1.5, 0);

    scene.add(new THREE.AmbientLight(0xffffff, 0.9));
    const key = new THREE.DirectionalLight(0xffffff, 2.4);
    key.position.set(3, 5, 6);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x38d6e0, 1.6);
    rim.position.set(-4, 3, -3);
    scene.add(rim);

    const m = buildModel();
    scene.add(m.root);

    apiRef.current = {
      resize: (w, h) => {
        renderer.setSize(w * k, h * k, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      },
    };

    let raf = 0;
    let last = performance.now();
    let acc = 0;
    let t = 0;
    let phase = 0;
    let amp = 0;
    let rotY = 0;
    let hangK = 0;
    let airK = 0;
    let headYaw = 0;
    let headPitch = 0;
    let nextBlink = 2.5;
    let blinkT = -1;
    let runK = 0;
    let bumpK = 0;
    let recoil = 0;
    let lastHit = propsRef.current.hit;
    let fistTick = 0;
    const fistV = new THREE.Vector3();
    // weightless state
    let floatK = 0;
    let lastScroll = window.scrollY;
    let pull = 0; // what the scroll is doing to him: 1 = hard down, -1 = hard up
    let off = 0; // px from his resting height (+ = lower), on a soft spring
    let vel = 0;
    let trail = 0; // how far loose things (arms, legs, tie, braids) stream: 1 = up, -1 = down
    let trailV = 0;
    let roll = 0;
    let rollV = 0;
    let rollDir = 1;
    let lift = ""; // last transform written

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (document.hidden) {
        last = now;
        return;
      }
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const p = propsRef.current;
      // idle ticks at ~30fps to stay light; walking/talking run at full rate
      acc += dt;

      // Gravity: scroll speed becomes a pull, sampled every frame so flicks aren't missed.
      const sy = window.scrollY;
      const dy = sy - lastScroll;
      lastScroll = sy;
      const free = p.float && !p.hang && !p.air && !p.bump;
      const want = free && !p.walking ? Math.tanh(dy / Math.max(dt, 0.008) / 1300) : 0;
      if (Math.abs(want) > 0.25 && Math.abs(pull) < 0.1) rollDir = Math.random() < 0.5 ? -1 : 1;
      pull += (want - pull) * Math.min(1, dt * (Math.abs(want) > Math.abs(pull) ? 11 : 4.5));
      const stirred = Math.abs(pull) > 0.01 || Math.abs(vel) > 2 || Math.abs(off) > 0.6 || Math.abs(trailV) > 0.05;
      if (!stirred && !p.walking && !p.talking && !p.hang && !p.air && !p.bump && recoil < 0.01 && acc < 1 / 30) return;
      const step = acc;
      acc = 0;
      t += step;

      amp += ((p.walking ? 1 : 0) - amp) * Math.min(1, step * 9);
      hangK += ((p.hang ? 1 : 0) - hangK) * Math.min(1, step * 10);
      airK += ((p.air ? 1 : 0) - airK) * Math.min(1, step * 12);
      runK += ((p.run && p.walking ? 1 : 0) - runK) * Math.min(1, step * 8);
      bumpK += ((p.bump ? 1 : 0) - bumpK) * Math.min(1, step * 11);
      if (p.hit !== lastHit) {
        lastHit = p.hit;
        recoil = 1;
      }
      recoil = Math.max(0, recoil - step * 3.2);
      const kick = Math.sin(Math.min(1, recoil) * Math.PI) * recoil; // quick out-and-back pulse
      const up = Math.max(hangK, airK); // arms overhead
      // sprint: faster cadence, wider stride, arms pump hard
      phase += step * (10 + 7 * runK) * (0.3 + amp);

      // Body on a soft spring, limbs on a quicker one that lags behind the body.
      floatK += ((free ? 1 : 0) - floatK) * Math.min(1, step * 5);
      for (let left = step; left > 0; left -= 0.016) {
        const h = Math.min(left, 0.016);
        vel += (pull * (pull > 0 ? 2500 : 4600) - 46 * off - 5.2 * vel) * h; // more sky than floor to move in
        off += vel * h;
        const stream = THREE.MathUtils.clamp(pull * 0.9 + vel / 420, -1.15, 1.15);
        trailV += ((stream - trail) * 120 - 11 * trailV) * h;
        trail += trailV * h;
        rollV += ((Math.sin(t * 0.5) * 0.07 + rollDir * Math.abs(pull) * 0.3 - roll) * 22 - 3.2 * rollV) * h;
        roll += rollV * h;
      }
      const f = floatK;
      const fall = Math.max(0, trail) * f; // dropping: everything streams up
      const rise = Math.max(0, -trail) * f; // hauled up: everything streams down
      const glide = amp * f; // travelling: he flies instead of walking
      const swing = Math.sin(phase) * amp * (1 - up) * (1 - bumpK) * (1 - f);
      // legs: walk/run swing, a slow dangle while hanging, tucked in mid-jump
      const dangle = Math.sin(t * 1.7) * 0.14 * hangK;
      const stride = 0.75 + 0.3 * runK;
      m.legL.rotation.x = swing * stride + dangle - 0.55 * airK;
      m.legR.rotation.x = -swing * stride - dangle * 0.8 - 0.55 * airK;
      // arms: swing (pumping when running), thrown up (grip / cheer), or a fist held out to the viewer
      const pump = 0.65 + 0.45 * runK;
      m.armL.rotation.x = -swing * pump * (1 - bumpK) + (-1.3 + kick * 0.45) * bumpK;
      m.armR.rotation.x = swing * pump;
      m.armL.rotation.z = -2.75 * up * (1 - bumpK) - 0.32 * bumpK - 0.12 * runK * (1 - bumpK);
      m.fist.scale.setScalar(1 + 0.45 * bumpK); // a fist held out toward you looks bigger
      m.armR.rotation.z = 2.75 * up + 0.12 * runK;
      if (f > 0.001) {
        // resting pose: knees soft, arms out, every limb drifting on its own clock
        const kick = Math.sin(t * 13) * fall;
        const flail = Math.sin(t * 15) * 0.32 * fall;
        const calm = f * (1 - 0.7 * Math.min(1, fall + rise));
        m.legL.rotation.x += (-0.22 + Math.sin(t * 0.9) * 0.13) * calm - fall * 0.75 + kick * 0.35 + rise * 0.16 + glide * 0.55;
        m.legR.rotation.x += (-0.1 + Math.sin(t * 0.8 + 1.9) * 0.13) * calm - fall * 0.45 - kick * 0.35 + rise * 0.26 + glide * 0.35;
        const splay = f * (0.1 + 0.34 * fall - 0.08 * rise);
        m.legL.rotation.z = -splay;
        m.legR.rotation.z = splay;
        const armOut = f * (0.5 + Math.sin(t * 1.1) * 0.08) + fall * 2.15 - rise * 0.46;
        m.armL.rotation.z -= (armOut + flail) * (1 - up);
        m.armR.rotation.z += (armOut - flail + Math.sin(t * 0.7) * 0.06 * f) * (1 - up);
        m.armL.rotation.x += (Math.sin(t * 0.75) * 0.16 - 0.18) * calm - glide * 0.5;
        m.armR.rotation.x += (Math.sin(t * 0.85 + 1) * 0.16 - 0.18) * calm - glide * 1.6;
      } else {
        m.legL.rotation.z = 0;
        m.legR.rotation.z = 0;
      }
      m.tie.rotation.x = -(fall * 2.1 + Math.sin(t * 17) * 0.16 * fall + 0.22 * f + Math.sin(t * 1.2) * 0.1 * f);
      m.braids.forEach((b, i) => {
        const s = i ? 1 : -1;
        b.rotation.z = s * (fall * 2 + 0.16 * f + Math.sin(t * 1.3 + i) * 0.1 * f + Math.sin(t * 16 + i) * 0.18 * fall);
      });
      // face: wide-eyed on the way down, gritted on the way up
      m.browL.position.y = m.browR.position.y = 0.15 + 0.1 * fall - 0.02 * rise;
      m.browL.rotation.z = -0.36 + 0.6 * fall;
      m.browR.rotation.z = 0.36 - 0.6 * fall;
      m.mouth.scale.set(1 + 0.5 * fall + 0.5 * rise, 1 + 1.5 * fall - 0.4 * rise, 1);
      (m.shadow.material as THREE.MeshBasicMaterial).opacity = 0.3 * (1 - f); // nothing under him to fall on
      const stretch = Math.min(1, fall * 0.4 + rise) * 0.055; // G-force pulls him long
      m.root.scale.set(1 - stretch * 0.6, 1 + stretch, 1 - stretch * 0.6);

      // bounce (a real flight phase when sprinting) and forward lean
      m.root.position.y = Math.abs(Math.sin(phase)) * (0.1 + 0.12 * runK) * amp * (1 - f) + 0.06 * f;
      m.root.position.z = -kick * 0.25;
      m.root.rotation.x = 0.17 * runK - kick * 0.12 + 0.04 * bumpK + (Math.sin(t * 0.43) * 0.06 - fall * 0.12 + rise * 0.1) * f + glide * 0.5;
      m.root.rotation.z = Math.sin(t * 1.3) * 0.05 * hangK + roll * f * (1 - amp);

      // his height on screen: resting hover, slow bob, plus whatever the scroll has done to him
      const y = f * (off - 22 + Math.sin(t * 1.15) * 4.5);
      const next = Math.abs(y) < 0.05 ? "" : `translate3d(0, ${y.toFixed(2)}px, 0)`;
      if (next !== lift) canvas.style.transform = lift = next;

      // turn toward travel direction; slight turn toward viewer's reading side when talking
      const targetRot = p.walking ? p.facing * 0.95 : p.talking && !p.bump ? 0.12 : Math.sin(t * 0.33) * 0.22 * f;
      rotY += (targetRot - rotY) * Math.min(1, step * 8);
      m.root.rotation.y = rotY;

      // idle life: breathing, head bob, nods while talking, a slow look-around when standing
      const standing = !p.walking && !p.talking && hangK < 0.05 && airK < 0.05;
      const wander = standing ? Math.sin(t * 0.55) * Math.sin(t * 0.21) * 0.45 : 0;
      const nod = p.talking && !p.walking ? Math.sin(t * 9) * 0.05 : 0;
      headYaw += (p.gaze * 0.8 * hangK + wander - headYaw) * Math.min(1, step * 6);
      headPitch += (p.look * 0.4 + nod - kick * 0.18 + 0.28 * fall - 0.42 * rise - headPitch) * Math.min(1, step * 6);
      m.torso.scale.y = 1 + Math.sin(t * 2) * 0.014;
      m.head.position.y = 1.95 + Math.sin(t * 2.2) * 0.018 + (p.talking && !p.walking ? Math.sin(t * 9) * 0.02 : 0);
      m.head.rotation.x = headPitch;
      m.head.rotation.y = headYaw;

      // blink
      if (blinkT < 0 && t > nextBlink) blinkT = 0;
      if (blinkT >= 0) {
        blinkT += step;
        const k = blinkT < 0.07 ? blinkT / 0.07 : blinkT < 0.14 ? 1 - (blinkT - 0.07) / 0.07 : 0;
        m.eyes.scale.y = 1 - 0.9 * k;
        if (blinkT >= 0.14) {
          blinkT = -1;
          nextBlink = t + 2.5 + Math.random() * 3;
        }
      }

      if (blinkT < 0) m.eyes.scale.y = 1 + 0.28 * fall - 0.3 * rise;

      renderer.render(scene, camera);

      // report where the fist is, so the page can put a tap target on it
      if (p.onFist && bumpK > 0.6 && (fistTick += step) > 0.08) {
        fistTick = 0;
        m.fist.getWorldPosition(fistV).project(camera);
        p.onFist(((fistV.x + 1) / 2) * p.width, ((1 - fistV.y) / 2) * p.height);
      }
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      apiRef.current = null;
      scene.traverse((o) => {
        const mm = o as THREE.Mesh;
        if (mm.geometry) mm.geometry.dispose();
        const mat = mm.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else mat?.dispose();
      });
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    apiRef.current?.resize(width, height);
  }, [width, height]);

  const k = bleed(float);
  return (
    <canvas
      ref={canvasRef}
      className="b3d-canvas"
      style={{
        width: width * k,
        height: height * k,
        margin: `${(height * (1 - k)) / 2}px ${(width * (1 - k)) / 2}px`,
        display: "block",
        maxWidth: "none",
      }}
      aria-hidden
    />
  );
}
