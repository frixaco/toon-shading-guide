// The 3D playground: one custom shader that computes, in the browser, what the guide's node tree
// computes in Blender at each sub-step. Every number (cameras, lamps, ramp stops, colours) comes from
// the same Python that built the .blend files, via generated/scene.json.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import S from './generated/scene.json';

/** How far down the node tree the view evaluates, in course order. */
export const STAGES = [
  'flat', // 0.2  Emission with a picked colour
  'world', // 1.1  white Diffuse -> Shader to RGB, Blender's default grey world only
  'sun', // 1.2  + a white sun (world still on, not yet x pi)
  'black', // 1.3  world lights nothing: the sun alone, still 1/pi
  'measure', // 1.4  x pi: 1 = faces the sun
  'hard', // 2.2  Constant ramp, black/white
  'two', // 2.3  Constant ramp, shadow/lit colours
  'soft', // 2.4  Ease ramp, two stops
  'band', // 2.5  Ease ramp, three stops
  'merged', // 3.1  a second white sun adds into the Key's ramp
  'key', // 3.3  lamps in pure red/green: the ramp reads the Key alone
  'edge', // 3.5  + the Edge layer
  'layers', // 3.6  + the Side layer
  'outline', // 4    + the outline shell
  'rim', // 5    + the skin rim
] as const;
export type Stage = (typeof STAGES)[number];
/** Slider groups a section can offer. */
export type Knob = 'key' | 'stops' | 'colors' | 'edgeSun' | 'edge' | 'line' | 'rim';
export interface ViewState {
  at: Stage;
  label: string;
  ref?: string; // Blender reference render for Compare
  cam?: 'guide' | 'cam2' | 'shot';
  turned?: boolean; // step 6: the Key on the model's other side
  shell?: boolean; // 4.1: the outline shell before Backface Culling, drawn on both sides
  rgb?: boolean; // show the three measurements as a colour (Vector Math wired straight to Emission)
  knobs?: Knob[];
}

const SMALL_GPU = matchMedia('(pointer: coarse)').matches;
const SM = SMALL_GPU ? 2048 : 4096;
const v3 = (a: number[]) => new THREE.Vector3(a[0], a[1], a[2]);
/** hex as typed into Blender's Hex field -> the linear RGB Blender stores */
export const lin = (hex: string) => {
  const h = hex.replace('#', '');
  const c = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return new THREE.Vector3(...c.map((x) => (x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4))));
};
/** Blender sun rotation (X, Z in degrees, Y = 0) -> unit vector toward the sun, three.js axes */
const sunDir = (x: number, z: number) => {
  const a = THREE.MathUtils.degToRad(x), b = THREE.MathUtils.degToRad(z);
  return new THREE.Vector3(Math.sin(b) * Math.sin(a), Math.cos(a), Math.cos(b) * Math.sin(a));
};
const WORLD = S.worldDefault; // Blender's default world: a grey sky of 0.05 in every direction
const DEFAULT_BG = '#3F3F3F'; // that grey on screen (linear 0.05 through the sRGB curve)

const frag = /* glsl */ `
${STAGES.map((s, i) => `#define AT_${s.toUpperCase()} ${i}`).join('\n')}
#define PI 3.14159265
uniform int uAt; uniform bool uRgb; uniform int uLamps; uniform bool uChannels;
uniform vec3 uL0; uniform vec3 uL1; uniform vec3 uL2;
uniform sampler2D uSM0; uniform sampler2D uSM1; uniform sampler2D uSM2;
uniform mat4 uSMat0; uniform mat4 uSMat1; uniform mat4 uSMat2;
uniform float uWorld;
uniform vec3 uLit; uniform vec3 uShadow; uniform vec3 uBand; uniform vec3 uKey;
uniform vec3 uEdgeCol; uniform vec3 uEdge; uniform vec3 uSideCol; uniform vec3 uSide;
uniform vec3 uRimCol; uniform vec3 uRim;
varying vec3 vN; varying vec3 vW;
#ifdef USE_COLOR_ALPHA
varying vec4 vWash;
varying float vNeck;
#endif

vec3 toSRGB(vec3 c) {
  c = clamp(c, 0.0, 1.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}
float pcf(sampler2D sm, mat4 M, vec3 p) {     // 1 = the sun sees this point, 0 = something is in the way
  vec4 c = M * vec4(p, 1.0);
  vec3 q = c.xyz / c.w * 0.5 + 0.5;
  if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0 || q.z > 1.0) return 1.0;
  float s = 0.0; vec2 t = vec2(1.0 / ${SM}.0);
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++)
    s += step(q.z - 0.0004, textureLod(sm, q.xy + vec2(x, y) * t, 0.0).r);
  return s / 9.0;
}
float ease(float a, float b, float v) {       // Color Ramp, Ease, from stop a to stop b
  if (b <= a) return step(a, v);
  float t = clamp((v - a) / (b - a), 0.0, 1.0);
  return t * t * (3.0 - 2.0 * t);
}
vec3 keyRamp(float v) {                        // the Key's Color Ramp at this sub-step
  if (uAt == AT_HARD) return vec3(step(uKey.y, v));
  if (uAt == AT_TWO) return v >= uKey.y ? uLit : uShadow;
  if (uAt == AT_SOFT) return mix(uShadow, uLit, ease(uKey.x, uKey.z, v));
  return v < uKey.y ? mix(uShadow, uBand, ease(uKey.x, uKey.y, v)) : mix(uBand, uLit, ease(uKey.y, uKey.z, v));
}
vec3 layer(vec3 below, vec3 col, vec3 at, float v) { // a layer ramp (Alpha 0 -> at.z) stacked by Mix Color
  return mix(below, col, at.z * ease(at.x, at.y, v));
}

void main() {
  vec3 N = normalize(vN);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vW);
  vec3 P = vW + N * 0.004;                     // a small push off the surface so it does not shadow itself
  if (uAt == AT_FLAT) { gl_FragColor = vec4(toSRGB(uLit), 1.0); return; }
  if (uAt == AT_WORLD) { gl_FragColor = vec4(toSRGB(vec3(uWorld)), 1.0); return; }
  // the measurement: how directly each sun hits this point, 0 in its cast shadow
  float m0 = max(dot(N, uL0), 0.0) * pcf(uSM0, uSMat0, P);
  float m1 = uLamps > 1 ? max(dot(N, uL1), 0.0) * pcf(uSM1, uSMat1, P) : 0.0;
  float m2 = uLamps > 2 ? max(dot(N, uL2), 0.0) * pcf(uSM2, uSMat2, P) : 0.0;
  vec3 col;
  if (uAt == AT_SUN) col = vec3(uWorld + m0 / PI);
  else if (uAt == AT_BLACK) col = vec3(m0 / PI);
  else if (uAt == AT_MEASURE) col = vec3(m0);
  else if (uRgb) col = uChannels ? vec3(m0, m1, m2) : vec3(m0 + m1 + m2);
  else {
    col = keyRamp(uAt == AT_MERGED ? m0 + m1 : m0);
    if (uAt >= AT_EDGE) col = layer(col, uEdgeCol, uEdge, m1);
    if (uAt >= AT_LAYERS) col = layer(col, uSideCol, uSide, m2);
    if (uAt >= AT_RIM) col = layer(col, uRimCol, uRim, 1.0 - abs(dot(N, V))); // Layer Weight, Facing
    #ifdef USE_COLOR_ALPHA
    col = vNeck > 0.5 ? uShadow : mix(col, vWash.rgb, vWash.a);
    #endif
  }
  gl_FragColor = vec4(toSRGB(col), 1.0);
}`;
const vert = /* glsl */ `
uniform float uLine;
varying vec3 vN; varying vec3 vW;
#ifdef USE_COLOR_ALPHA
varying vec4 vWash;
attribute float _neck;
varying float vNeck;
attribute float _inset;
#endif
void main() {
  float inset = uLine;
  #ifdef USE_COLOR_ALPHA
  inset *= _inset;
  vWash = color;
  vNeck = _neck;
  #endif
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  // Solidify, Offset -1: once the outline exists, the drawn surface moves in by the line width (shading stays put)
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position - normalize(normal) * inset, 1.0);
}`;
// The outline shell: the surface where it was before Solidify moved it in. BackSide = Backface Culling, Camera.
const hullVert = /* glsl */ `
void main() { gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }`;
const hullFrag = /* glsl */ `
uniform vec3 uCol;
void main() {
  vec3 c = clamp(uCol, 0.0, 1.0);
  gl_FragColor = vec4(mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)), 1.0);
}`;

/** One slider: its label, range, and where its value lives. */
interface Slide { label: string; min: number; max: number; step: number; get: () => number; set: (v: number) => void; fmt?: (v: number) => string }

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', html = '') {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html) e.innerHTML = html;
  return e;
}
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
const acosDeg = (v: number) => THREE.MathUtils.radToDeg(Math.acos(Math.min(1, Math.max(0, v))));

function palette(m: typeof S.mats.Skin) {
  const layer = (l: typeof m.edge) => new THREE.Vector3(l.at[0], l.at[1], l.cover);
  return {
    uLit: { value: lin(m.lit) }, uShadow: { value: lin(m.shadow) }, uBand: { value: lin(m.band) },
    uKey: { value: v3(m.key) }, uEdgeCol: { value: lin(m.edge.color) }, uEdge: { value: layer(m.edge) },
    uSideCol: { value: lin(m.side.color) }, uSide: { value: layer(m.side) },
    uRimCol: { value: lin(m.rim.color) }, uRim: { value: layer(m.rim) },
  };
}

export class Viewer {
  private renderer: THREE.WebGLRenderer;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private scene = new THREE.Scene();
  private U: Record<string, THREE.IUniform> = {};
  private shadows: { rt: THREE.WebGLRenderTarget; cam: THREE.OrthographicCamera }[] = [];
  private hull?: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private showcase?: { group: THREE.Object3D; lesson: THREE.Mesh; finished: THREE.Mesh };
  private arrows: THREE.Mesh[][] = [];
  private sphere = new THREE.Sphere();
  private dirty = true;
  private camKey = '';
  private state: ViewState = { at: 'flat', label: '' };
  /** the values the sliders change; Compare resets them to scene.json's */
  private p = this.defaults();
  private compare = false;
  private wipe = 50;
  private ui: Record<string, HTMLElement> = {};
  private stage: HTMLElement;
  private shadowKeys = ['', '', ''];

  private defaults() {
    return {
      key: [S.lamps[0].rot[0], S.lamps[0].rot[2]], edge: [S.lamps[1].rot[0], S.lamps[1].rot[2]],
      skin: clone(S.mats.Skin), line: S.outline.thickness,
    };
  }

  constructor(root: HTMLElement) {
    root.innerHTML = '';
    this.stage = el('div', 'stage');
    const label = el('div', 'stage-label');
    const ref = el('img', 'ref hidden') as HTMLImageElement;
    const wipeLine = el('div', 'wipe-line hidden');
    const loading = el('div', 'loading', 'Loading model…');
    const hint = el('div', 'stage-hint', SMALL_GPU ? 'drag: orbit · pinch: zoom, pan' : 'drag: orbit · right-drag: pan · wheel: zoom');
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.stage.append(this.renderer.domElement, ref, wipeLine, label, hint, loading);
    const controls = el('div', 'vc');
    controls.innerHTML = `
      <div class="row">
        <button data-k="resetView">Reset view</button>
        <button class="hidden" data-k="portrait">Portrait</button>
        <label class="tog" data-k="compareRow"><input type="checkbox" data-k="compare"> Compare<span class="long"> with Blender render</span></label>
        <button class="more" data-k="more" aria-expanded="false">Sliders</button>
      </div>
      <div class="row hidden" data-k="wipeRow"><span>Blender ◀</span><input type="range" min="0" max="100" value="50" data-k="wipe"><span>▶ this viewer</span></div>
      <div data-k="knobs"></div>`;
    root.append(this.stage, controls);
    for (const e of root.querySelectorAll<HTMLElement>('[data-k]')) this.ui[e.dataset.k!] = e;
    Object.assign(this.ui, { label, ref, wipeLine, loading, vc: controls });

    this.camera = new THREE.PerspectiveCamera(30, S.camera.width / S.camera.height, 0.05, 200);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.screenSpacePanning = true;
    // Pinch and wheel events update the camera before the next animation frame.
    this.controls.addEventListener('change', () => { this.dirty = true; });

    this.U = {
      uAt: { value: 0 }, uRgb: { value: false }, uLamps: { value: 1 }, uChannels: { value: false },
      uL0: { value: new THREE.Vector3() }, uL1: { value: new THREE.Vector3() }, uL2: { value: new THREE.Vector3() },
      uWorld: { value: WORLD }, uLine: { value: S.outline.thickness }, uCol: { value: new THREE.Vector3() },
    };
    for (let i = 0; i < 3; i++) {
      const rt = new THREE.WebGLRenderTarget(SM, SM, { format: THREE.RedFormat });
      rt.depthTexture = new THREE.DepthTexture(SM, SM);
      rt.depthTexture.type = THREE.UnsignedIntType;
      this.shadows.push({ rt, cam: new THREE.OrthographicCamera() });
      this.U[`uSM${i}`] = { value: rt.depthTexture };
      this.U[`uSMat${i}`] = { value: new THREE.Matrix4() };
      // an arrow from the model toward each sun: a thin rod and a ball
      const m = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.28), m);
      rod.geometry.translate(0, 0.14, 0);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.022, 16, 12), m);
      ball.geometry.translate(0, 0.3, 0); // short enough to stay inside the thighs-up frame
      this.arrows.push([rod, ball]);
      this.scene.add(rod, ball);
    }
    this.load();
    this.bindUI();
    new ResizeObserver(() => this.resize()).observe(this.stage);
    const loop = () => {
      this.controls.update();
      if (this.dirty) this.render();
      requestAnimationFrame(loop);
    };
    loop();
  }

  private async load() {
    // Use a new cache key for browsers that already loaded the practice mannequin.
    const gltf = await new GLTFLoader().loadAsync('assets/character.glb?v=popreq');
    const body = gltf.scene.getObjectByName('Body') as THREE.Mesh;
    const shader = { vertexShader: vert, fragmentShader: frag, side: THREE.DoubleSide } as const;
    body.material = new THREE.ShaderMaterial({ ...shader, uniforms: this.U });
    this.hull = new THREE.Mesh(body.geometry, new THREE.ShaderMaterial({
      vertexShader: hullVert, fragmentShader: hullFrag, side: THREE.BackSide, uniforms: { uCol: this.U.uCol },
    }));
    body.add(this.hull);
    new THREE.Box3().setFromObject(body).getBoundingSphere(this.sphere);
    this.scene.add(body);
    const group = gltf.scene.getObjectByName('Showcase');
    if (group) {
      const finished = gltf.scene.getObjectByName('ShowcaseBody') as THREE.Mesh;
      finished.material = new THREE.ShaderMaterial({ ...shader, uniforms: this.U, vertexColors: true });
      group.visible = false;
      group.traverse((part) => {
        if (!(part instanceof THREE.Mesh)) return;
        const { color, userData } = part.material;
        // Share the suns and shadow maps. The hair has its own ramps and already has thickness.
        part.material = userData.toon
          ? new THREE.ShaderMaterial({ ...shader, uniforms: { ...this.U, ...palette(userData.toon), uLine: { value: 0 } } })
          : new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, vertexColors: !!userData.tinted });
      });
      group.add(finished);
      this.scene.add(group);
      this.showcase = { group, lesson: body, finished };
    }
    this.ui.loading.remove();
    this.shadowKeys = ['', '', ''];
    this.sync();
  }

  /** depth seen from a sun, to test "can the sun see this point?"; only the model casts shadows */
  private updateShadow(i: number, L: THREE.Vector3) {
    const key = L.toArray().map((x) => x.toFixed(5)).join();
    if (key === this.shadowKeys[i] || !this.hull) return;
    this.shadowKeys[i] = key;
    const { rt, cam } = this.shadows[i];
    const r = this.sphere.radius * 1.02;
    Object.assign(cam, { left: -r, right: r, top: r, bottom: -r, near: 0.01, far: 2 * r + 1 });
    cam.position.copy(this.sphere.center).addScaledVector(L, r + 0.5);
    cam.up.set(0, Math.abs(L.y) > 0.99 ? 0 : 1, Math.abs(L.y) > 0.99 ? 1 : 0);
    cam.lookAt(this.sphere.center);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    const hidden = [this.hull, ...this.arrows.flat()].filter((o) => o.visible);
    hidden.forEach((o) => (o.visible = false));
    this.scene.overrideMaterial = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
    this.renderer.setRenderTarget(rt);
    this.renderer.clear();
    this.renderer.render(this.scene, cam);
    this.renderer.setRenderTarget(null);
    this.scene.overrideMaterial = null;
    hidden.forEach((o) => (o.visible = true));
    (this.U[`uSMat${i}`].value as THREE.Matrix4).multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  }

  private render() {
    this.dirty = false;
    this.renderer.render(this.scene, this.camera);
  }

  private resize() {
    const { clientWidth: w, clientHeight: h } = this.stage;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.dirty = true;
  }

  private camCfg() {
    return this.camKey === 'shot' ? S.shot : this.camKey === 'cam2' ? S.camera2 : S.camera;
  }

  private resetView(c = this.camCfg()) {
    this.ui.label.textContent = this.state.label;
    this.camera.fov = c.fovY;
    this.camera.position.copy(v3(c.pos));
    this.controls.target.copy(v3(c.target));
    this.camera.updateProjectionMatrix();
    this.controls.update();
    this.dirty = true;
  }

  private bindUI() {
    const inp = (k: string) => this.ui[k] as HTMLInputElement;
    this.ui.resetView.onclick = () => this.resetView();
    this.ui.portrait.onclick = () => {
      this.resetView(this.showcase?.group.userData.portrait);
      this.ui.label.textContent = 'Portrait · finished shader';
    };
    this.ui.more.onclick = () => { // phones: the slider rows fold away to leave room for the text
      const open = this.ui.vc.classList.toggle('open');
      this.ui.more.textContent = open ? 'Hide sliders' : 'Sliders';
      this.ui.more.setAttribute('aria-expanded', String(open));
    };
    inp('compare').onchange = () => {
      this.compare = inp('compare').checked;
      if (this.compare) {
        this.p = this.defaults();
        this.resetView();
        this.buildKnobs();
      }
      this.sync();
    };
    inp('wipe').oninput = () => { this.wipe = +inp('wipe').value; this.sync(); };
  }

  setState(s: ViewState) {
    this.state = s;
    this.ui.label.textContent = s.label;
    const cam = s.cam ?? 'guide';
    if (cam !== this.camKey) {
      this.camKey = cam;
      const c = this.camCfg();
      for (const e of [this.stage, this.stage.parentElement]) e?.style.setProperty('--ar', String(c.width / c.height));
      this.resetView();
    }
    if (!s.ref) this.compare = false;
    this.buildKnobs();
    this.sync();
  }

  /** the slider rows this section offers */
  private buildKnobs() {
    const s = this.state, p = this.p, host = this.ui.knobs;
    const { skin } = p;
    const pos = (v: number) => `${v.toFixed(2)} (${acosDeg(v).toFixed(0)}°)`;
    const rows: (Slide | { color: string; get: () => string; set: (h: string) => void })[] = [];
    const at = STAGES.indexOf(s.at);
    for (const k of s.knobs ?? []) {
      if (k === 'key') rows.push(
        { label: 'Key rotation X', min: 0, max: 180, step: 1, get: () => p.key[0], set: (v: number) => (p.key[0] = v), fmt: (v: number) => `${v}°` },
        { label: 'Key rotation Z', min: -180, max: 180, step: 1, get: () => p.key[1], set: (v: number) => (p.key[1] = v), fmt: (v: number) => `${v}°` });
      if (k === 'stops') {
        const st = (i: 0 | 1 | 2, label: string) => ({
          label, min: 0, max: 1, step: 0.01, fmt: pos, get: () => skin.key[i],
          set: (v: number) => {
            skin.key[i] = v;
            for (let j = 0; j < i; j++) skin.key[j] = Math.min(skin.key[j], v);
            for (let j = i + 1; j < skin.key.length; j++) skin.key[j] = Math.max(skin.key[j], v);
          },
        });
        if (s.at === 'hard' || s.at === 'two') rows.push(st(1, 'Lit stop'));
        else if (s.at === 'soft') rows.push(st(0, 'Shadow stop'), st(2, 'Lit stop'));
        else rows.push(st(0, 'Shadow stop'), st(1, 'Band stop'), st(2, 'Lit stop'));
      }
      if (k === 'colors') {
        rows.push({ color: 'Skin shadow', get: () => skin.shadow, set: (h: string) => (skin.shadow = h) });
        if (at >= STAGES.indexOf('band')) rows.push({ color: 'Skin band', get: () => skin.band, set: (h: string) => (skin.band = h) });
        rows.push({ color: 'Skin lit', get: () => skin.lit, set: (h: string) => (skin.lit = h) });
      }
      if (k === 'edgeSun') rows.push(
        { label: 'Edge rotation X', min: 0, max: 180, step: 1, get: () => p.edge[0], set: (v: number) => (p.edge[0] = v), fmt: (v: number) => `${v}°` },
        { label: 'Edge rotation Z', min: -180, max: 180, step: 1, get: () => p.edge[1], set: (v: number) => (p.edge[1] = v), fmt: (v: number) => `${v}°` });
      if (k === 'edge') rows.push(
        { label: 'Edge starts', min: 0, max: 1, step: 0.01, fmt: pos, get: () => skin.edge.at[0], set: (v: number) => (skin.edge.at[0] = Math.min(v, skin.edge.at[1])) },
        { label: 'Edge full', min: 0, max: 1, step: 0.01, fmt: pos, get: () => skin.edge.at[1], set: (v: number) => (skin.edge.at[1] = Math.max(v, skin.edge.at[0])) },
        { color: 'Skin edge', get: () => skin.edge.color, set: (h: string) => (skin.edge.color = h) });
      if (k === 'line') rows.push({ label: 'Thickness', min: 0, max: 0.006, step: 0.0005, get: () => p.line, set: (v: number) => (p.line = v), fmt: (v: number) => `${(v * 1000).toFixed(1)} mm` });
      if (k === 'rim') {
        const { rim } = skin;
        const fromCam = (v: number) => `${v.toFixed(2)} (${acosDeg(1 - v).toFixed(0)}°)`; // Facing = 1 - cos(angle to the camera)
        rows.push(
          { label: 'Rim starts', min: 0, max: 1, step: 0.01, fmt: fromCam, get: () => rim.at[0], set: (v: number) => (rim.at[0] = Math.min(v, rim.at[1])) },
          { label: 'Rim full', min: 0, max: 1, step: 0.01, fmt: fromCam, get: () => rim.at[1], set: (v: number) => (rim.at[1] = Math.max(v, rim.at[0])) },
          { label: 'Rim alpha', min: 0, max: 1, step: 0.01, get: () => rim.cover, set: (v: number) => (rim.cover = v) });
      }
    }
    host.innerHTML = '';
    const refresh: (() => void)[] = [];
    for (const r of rows) {
      const row = el('div', 'row');
      if ('color' in r) {
        row.innerHTML = `<span class="lbl">${r.color}</span><input type="color"><output></output>`;
        const i = row.querySelector('input')!, o = row.querySelector('output')!;
        const show = () => { i.value = r.get().toLowerCase(); o.textContent = r.get().replace('#', '').toUpperCase(); };
        i.oninput = () => { r.set(i.value.toUpperCase()); refresh.forEach((f) => f()); this.sync(); };
        refresh.push(show);
      } else {
        row.innerHTML = `<span class="lbl">${r.label}</span><input type="range" aria-label="${r.label}" min="${r.min}" max="${r.max}" step="${r.step}"><output></output>`;
        const i = row.querySelector('input')!, o = row.querySelector('output')!;
        const show = () => { i.value = String(r.get()); o.textContent = (r.fmt ?? ((v: number) => v.toFixed(2)))(r.get()); };
        i.oninput = () => { r.set(+i.value); refresh.forEach((f) => f()); this.sync(); };
        refresh.push(show);
      }
      host.append(row);
    }
    refresh.forEach((f) => f());
    this.ui.more.classList.toggle('hidden', !rows.length);
    host.classList.toggle('hidden', this.compare);
  }

  /** push the state and slider values into the shader, the helpers and the controls */
  private sync() {
    const s = this.state, p = this.p, at = STAGES.indexOf(s.at);
    const lamps = at < STAGES.indexOf('sun') ? 0 : at < STAGES.indexOf('merged') ? 1 : at < STAGES.indexOf('layers') ? 2 : 3;
    const channels = at >= STAGES.indexOf('key');
    const look = s.cam === 'shot' ? this.showcase?.group.userData.look : undefined;
    const key = look?.key ?? p.key;
    const dirs = [
      s.turned ? v3(S.turnedKey.dir) : sunDir(key[0], key[1]),
      look ? v3(S.lamps[1].dir) : sunDir(p.edge[0], p.edge[1]),
      v3(S.lamps[2].dir),
    ];
    this.U.uAt.value = at;
    this.U.uRgb.value = !!s.rgb;
    this.U.uLamps.value = lamps;
    this.U.uChannels.value = channels;
    if (this.showcase && this.hull && this.showcase.group.visible !== !!look) {
      const { group, lesson, finished } = this.showcase;
      group.visible = !!look;
      lesson.visible = !look;
      const body = look ? finished : lesson;
      this.hull.geometry = body.geometry;
      body.add(this.hull);
      this.shadowKeys.fill('');
    }
    dirs.forEach((d, i) => {
      (this.U[`uL${i}`].value as THREE.Vector3).copy(d);
      if (i < lamps) this.updateShadow(i, d);
    });
    this.U.uLine.value = look ? S.outline.thickness : at >= STAGES.indexOf('outline') ? p.line : 0;
    (this.U.uCol.value as THREE.Vector3).copy(lin(look?.outline ?? S.outline.color));
    Object.assign(this.U, palette(look?.skin ?? p.skin));
    if (this.hull) {
      this.hull.visible = at >= STAGES.indexOf('outline');
      const side = s.shell ? THREE.DoubleSide : THREE.BackSide;
      const material = this.hull.material;
      if (material.side !== side) { material.side = side; material.needsUpdate = true; }
    }
    // arrows toward each sun: white until the lamps get their own channels, then red, green, blue
    const centre = this.sphere.center.clone().add(new THREE.Vector3(0, 0.15, 0));
    this.arrows.forEach((parts, i) => parts.forEach((o) => {
      o.visible = i < lamps && !this.compare && this.camKey !== 'shot'; // in the close-up they would cover the chest
      o.position.copy(centre);
      o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dirs[i]);
      ((o as THREE.Mesh).material as THREE.MeshBasicMaterial).color.set(channels ? [0xff4040, 0x40ff60, 0x4080ff][i] : 0xffffff);
    }));
    this.stage.style.background = at <= STAGES.indexOf('sun') ? DEFAULT_BG : S.background;
    const show = (k: string, on: boolean) => this.ui[k].classList.toggle('hidden', !on);
    show('portrait', !!look && !this.compare);
    show('compareRow', !!s.ref);
    show('wipeRow', this.compare);
    (this.ui.compare as HTMLInputElement).checked = this.compare;
    this.ui.knobs.classList.toggle('hidden', this.compare);
    this.controls.enabled = !this.compare;
    const ref = this.ui.ref as HTMLImageElement;
    ref.classList.toggle('hidden', !this.compare);
    this.ui.wipeLine.classList.toggle('hidden', !this.compare);
    if (this.compare && s.ref) {
      const src = `${s.cam === 'shot' ? 'goal' : 'ref'}/${s.ref}.png?v=popreq`;
      if (!ref.src.endsWith(src)) ref.src = src;
      ref.style.clipPath = `inset(0 ${100 - this.wipe}% 0 0)`;
      this.ui.wipeLine.style.left = `${this.wipe}%`;
    }
    this.dirty = true;
  }
}
