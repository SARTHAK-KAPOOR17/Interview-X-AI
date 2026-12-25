import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

export type InterviewerActivity = "idle" | "listening" | "thinking" | "speaking";

interface Joint { bone: THREE.Object3D; rest: THREE.Quaternion; parent: THREE.Quaternion; parentInverse: THREE.Quaternion }

const FRAME_MS = 1000 / 30;
const random = (min: number, max: number) => min + Math.random() * (max - min);
/** Smooth, non-repeating drift in roughly [-1, 1]. */
const drift = (t: number, seed: number) => (Math.sin(t * 0.53 + seed) + Math.sin(t * 0.87 + seed * 2.3) * 0.6 + Math.sin(t * 1.61 + seed * 4.1) * 0.3) / 1.9;

/** An out-of-focus office: drawn tiny, then scaled up so it reads as blurred. */
function createOfficeBackdrop() {
  const small = document.createElement("canvas");
  small.width = 32;
  small.height = 40;
  const draw = small.getContext("2d")!;
  const fill = (color: string, x: number, y: number, width: number, height: number) => { draw.fillStyle = color; draw.fillRect(x, y, width, height); };
  fill("#8b929b", 0, 0, 32, 40);
  fill("#c9d6e2", 0, 3, 9, 22);
  fill("#dfe8ef", 1, 5, 6, 17);
  fill("#75695e", 22, 4, 10, 25);
  for (const [y, colors] of [[6, ["#a5553f", "#d8cbb4", "#3f5a73", "#b88b4a"]], [13, ["#3d4f5e", "#c4b59c", "#6f7f5c", "#8c4a3c"]], [20, ["#cbb994", "#4a6078", "#9d6b48", "#ddd3c2"]]] as const) {
    colors.forEach((color, index) => fill(color, 23 + index * 2, y, 2, 5));
  }
  fill("#4f6b4d", 9, 17, 4, 9);
  fill("#565d66", 0, 29, 32, 11);

  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 320;
  const context = canvas.getContext("2d")!;
  context.imageSmoothingQuality = "high";
  // Overlapping offset copies hide the grid that a single enlargement leaves.
  for (let copy = 0; copy < 40; copy += 1) {
    const angle = copy * 2.4;
    const radius = Math.sqrt(copy) * 3.6;
    context.globalAlpha = 1 / (copy + 1);
    context.drawImage(small, Math.cos(angle) * radius - 16, Math.sin(angle) * radius - 16, 288, 352);
  }
  context.globalAlpha = 0.4;
  context.fillStyle = "#59626e";
  context.fillRect(0, 0, canvas.width, canvas.height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Renders the seated 3D interviewer and animates her like someone on a video call. */
export class InterviewerEngine {
  /** Runs once per rendered frame, before the face is updated. */
  onFrame: ((deltaMs: number) => void) | null = null;
  /** Loudness of the interviewer's voice in [0, 1], used for natural emphasis. */
  getSpeechLevel: () => number = () => 0;

  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(19, 1, 10, 1000);
  private readonly resizeObserver: ResizeObserver;
  private readonly meshes: THREE.Mesh[] = [];
  private readonly joints = new Map<string, Joint>();
  private readonly visemes: Record<string, number> = {};
  private readonly euler = new THREE.Euler();
  private readonly quaternion = new THREE.Quaternion();
  private readonly headPosition = new THREE.Vector3(0, 160, 0);
  private animationFrame = 0;
  private disposed = false;
  private lastFrame = 0;
  private time = random(0, 100);
  private activity: InterviewerActivity = "idle";
  private candidateSpeaking = false;
  private level = 0;
  private emphasis = 0;
  private thinking = 0;
  private listening = 0;
  private smile = 0;
  private blinkAt = 1.5;
  private blinkAge = 1;
  private nodAt = Infinity;
  private nodAge = 10;
  private gazeAt = 0;
  private gaze = { x: 0, y: 0, targetX: 0, targetY: 0 };

  constructor(private readonly container: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.domElement.style.cssText = "display:block;width:100%;height:100%;background:#15110f";
    container.appendChild(this.renderer.domElement);

    const generator = new THREE.PMREMGenerator(this.renderer);
    const room = new RoomEnvironment();
    this.scene.environment = generator.fromScene(room, 0.04).texture;
    this.scene.environmentIntensity = 0.45;
    this.scene.background = createOfficeBackdrop();
    room.dispose();
    generator.dispose();

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
  }

  async load(url: string) {
    const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url);
    if (this.disposed) return;
    const model = gltf.scene;
    model.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh) return;
      // Bounds do not follow the skeleton, so culling could hide the face.
      mesh.frustumCulled = false;
      mesh.castShadow = mesh.receiveShadow = true;
      const material = mesh.material as THREE.MeshStandardMaterial;
      if (material.map) material.map.anisotropy = 8;
      if (material.alphaTest) {
        material.alphaToCoverage = true;
        material.roughness = 0.85;
      }
      // The inside of the mouth is only modelled from behind.
      else material.side = THREE.DoubleSide;
      if (mesh.morphTargetDictionary) this.meshes.push(mesh);
    });
    this.scene.add(model);
    model.updateMatrixWorld(true);

    for (const name of ["Head", "Neck", "Spine2", "L_UpperArm", "R_UpperArm"]) {
      const bone = model.getObjectByName(`Bip01_${name}`);
      if (!bone?.parent) throw new Error(`Interviewer model has no ${name} bone.`);
      const parent = bone.parent.getWorldQuaternion(new THREE.Quaternion());
      this.joints.set(name, { bone, rest: bone.quaternion.clone(), parent, parentInverse: parent.clone().invert() });
    }
    // The model is authored with raised arms; lower them to a seated posture.
    this.rotate("L_UpperArm", 0.12, 0, -0.72);
    this.rotate("R_UpperArm", 0.12, 0, 0.72);
    this.joints.get("Head")!.bone.getWorldPosition(this.headPosition);
    this.addLights();
    this.resize();
    await this.renderer.compileAsync(this.scene, this.camera);
    if (this.disposed) return;
    this.animationFrame = requestAnimationFrame(this.tick);
  }

  setViseme(name: string, value: number) { this.visemes[name] = value; }

  resetVisemes() { for (const name of Object.keys(this.visemes)) this.visemes[name] = 0; }

  setActivity(activity: InterviewerActivity) {
    if (activity === this.activity) return;
    this.activity = activity;
    this.gazeAt = 0;
  }

  setCandidateSpeaking(speaking: boolean) {
    if (speaking === this.candidateSpeaking) return;
    this.candidateSpeaking = speaking;
    this.nodAt = speaking ? this.time + random(2.5, 4.5) : Infinity;
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    cancelAnimationFrame(this.animationFrame);
    this.resizeObserver.disconnect();
    this.scene.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.geometry.dispose();
      const material = mesh.material as THREE.MeshStandardMaterial;
      for (const texture of [material.map, material.normalMap, material.roughnessMap]) texture?.dispose();
      material.dispose();
    });
    this.scene.environment?.dispose();
    (this.scene.background as THREE.Texture).dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  private addLights() {
    const { x, y, z } = this.headPosition;
    const add = (color: number, intensity: number, dx: number, dy: number, dz: number) => {
      const light = new THREE.DirectionalLight(color, intensity);
      light.position.set(x + dx, y + dy, z + dz);
      light.target.position.set(x, y, z);
      this.scene.add(light, light.target);
      return light;
    };
    const castShadow = (light: THREE.DirectionalLight, size: number) => {
      light.castShadow = true;
      light.shadow.mapSize.set(size, size);
      light.shadow.radius = 5;
      light.shadow.normalBias = 0.4;
      Object.assign(light.shadow.camera, { left: -45, right: 45, top: 40, bottom: -60, near: 20, far: 320 });
    };
    castShadow(add(0xfff1e3, 2.3, 70, 75, 130), 2048);
    add(0xdce8ff, 0.7, -110, 20, 90);
    // Without a shadow this back light would shine through into the mouth.
    castShadow(add(0xcfe0ff, 1, -70, 60, -110), 1024);
  }

  private resize() {
    const { clientWidth: width, clientHeight: height } = this.container;
    if (!width || !height) return;
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    // Head and shoulders, keeping the shoulders in view on narrow tiles.
    const distance = Math.max(158, 128 / Math.max(this.camera.aspect, 0.5));
    const { x, y, z } = this.headPosition;
    this.camera.position.set(x, y + 5, z + distance);
    this.camera.lookAt(x, y - 0.5, z);
    this.camera.updateProjectionMatrix();
  }

  /** Rotates a joint from its rest pose around the model's own axes. */
  private rotate(name: string, x: number, y: number, z: number) {
    const joint = this.joints.get(name)!;
    this.quaternion.setFromEuler(this.euler.set(x, y, z));
    joint.bone.quaternion.copy(joint.parentInverse).multiply(this.quaternion).multiply(joint.parent).multiply(joint.rest);
  }

  private morph(name: string, value: number) {
    for (const mesh of this.meshes) {
      const index = mesh.morphTargetDictionary![name];
      if (index !== undefined) mesh.morphTargetInfluences![index] = THREE.MathUtils.clamp(value, 0, 1);
    }
  }

  private tick = (now: number) => {
    this.animationFrame = requestAnimationFrame(this.tick);
    const elapsed = now - this.lastFrame;
    if (elapsed < FRAME_MS - 2) return;
    this.lastFrame = now;
    // After a hidden tab, resume smoothly rather than jumping ahead.
    const deltaMs = Math.min(elapsed, 100);
    this.onFrame?.(deltaMs);
    this.animate(deltaMs / 1000);
    this.renderer.render(this.scene, this.camera);
  };

  private animate(dt: number) {
    const t = (this.time += dt);
    const approach = (from: number, to: number, speed: number) => from + (to - from) * (1 - Math.exp(-dt * speed));
    const speaking = this.activity === "speaking";
    this.level = approach(this.level, speaking ? this.getSpeechLevel() : 0, 14);
    this.emphasis = approach(this.emphasis, this.level, 3);
    this.thinking = approach(this.thinking, this.activity === "thinking" ? 1 : 0, 3);
    this.listening = approach(this.listening, this.candidateSpeaking ? 1 : 0, 2);
    this.smile = approach(this.smile, this.thinking > 0.5 ? 0.04 : speaking ? 0.28 : 0.38, 1.5);

    // Nod now and then while the candidate is answering.
    if (t > this.nodAt) { this.nodAge = 0; this.nodAt = t + random(4.5, 9); }
    this.nodAge += dt;
    const nod = this.nodAge < 1.3 ? Math.sin((this.nodAge / 1.3) * Math.PI * 4 - Math.PI / 2) * 0.5 + 0.5 : 0;
    const nodPitch = nod * 0.075 * (1 - Math.min(this.nodAge / 1.3, 1) * 0.6);

    const movement = speaking ? 1.5 + this.emphasis * 2 : 1;
    const pitch = drift(t, 1) * 0.014 * movement + this.level * 0.05 * Math.sin(t * 2.7) + nodPitch - this.thinking * 0.035 + this.listening * 0.02;
    const yaw = drift(t * 0.8, 5) * 0.03 * movement + this.thinking * 0.1;
    const roll = drift(t * 0.7, 9) * 0.016 * movement + this.listening * 0.035 + this.thinking * 0.025;
    const breath = Math.sin(t * 1.55);
    this.rotate("Spine2", breath * 0.006 + this.listening * 0.02, drift(t * 0.4, 3) * 0.012, 0);
    this.rotate("Neck", pitch * 0.4 - breath * 0.004, yaw * 0.4, roll * 0.4);
    this.rotate("Head", pitch * 0.6, yaw * 0.6, roll * 0.6);

    // Eyes hold contact with small natural shifts, and drift away while thinking.
    if (t > this.gazeAt) {
      const away = this.activity === "thinking";
      const glance = !away && Math.random() < (speaking ? 0.16 : 0.06);
      this.gaze.targetX = away ? random(0.12, 0.3) : glance ? random(-0.22, 0.22) : random(-0.025, 0.025);
      this.gaze.targetY = away ? random(0.05, 0.16) : glance ? random(-0.14, 0.05) : random(-0.02, 0.02);
      this.gazeAt = t + (glance ? random(0.35, 0.8) : random(0.9, 2.8));
      if (glance && Math.random() < 0.4) this.blinkAt = Math.min(this.blinkAt, t);
    }
    this.gaze.x = approach(this.gaze.x, this.gaze.targetX, 28);
    this.gaze.y = approach(this.gaze.y, this.gaze.targetY, 28);
    // Counter the head's own motion so the gaze stays on the candidate.
    const lookX = (this.gaze.x - yaw * (1 - this.thinking)) / 0.5;
    const lookY = (this.gaze.y + pitch * (1 - this.thinking)) / 0.4;
    this.morph("eyeLookOutLeft", lookX);
    this.morph("eyeLookInRight", lookX);
    this.morph("eyeLookInLeft", -lookX);
    this.morph("eyeLookOutRight", -lookX);
    for (const side of ["Left", "Right"]) {
      this.morph(`eyeLookUp${side}`, lookY);
      this.morph(`eyeLookDown${side}`, -lookY);
    }

    if (t > this.blinkAt) { this.blinkAge = 0; this.blinkAt = t + (Math.random() < 0.12 ? 0.35 : random(2, 5.5)); }
    this.blinkAge += dt;
    const blink = this.blinkAge < 0.08 ? this.blinkAge / 0.08 : Math.max(0, 1 - (this.blinkAge - 0.08) / 0.15);
    const brow = this.emphasis * 0.35 + Math.max(0, drift(t * 0.9, 13)) * (speaking ? 0.16 : 0.05);
    for (const side of ["Left", "Right"]) {
      this.morph(`eyeBlink${side}`, blink);
      this.morph(`mouthSmile${side}`, this.smile);
      this.morph(`eyeSquint${side}`, this.smile * 0.5 + this.thinking * 0.15);
      this.morph(`browOuterUp${side}`, brow * 0.5);
      this.morph(`browDown${side}`, this.thinking * 0.18);
    }
    this.morph("browInnerUp", brow + this.listening * 0.1);
    for (const [name, value] of Object.entries(this.visemes)) this.morph(name, value);
  }
}
