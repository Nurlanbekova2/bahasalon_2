import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export type ShowroomLook = { paint: string; wheels: string; lights: boolean };
export type Showroom = { setLook: (look: ShowroomLook) => void; dispose: () => void };

/** Студийный свет: тёмная комната с длинными софтбоксами, они дают блики на кузове. */
function createStudio(renderer: THREE.WebGLRenderer): THREE.Texture {
  const studio = new THREE.Scene();
  studio.background = new THREE.Color(0x0c0e12);
  const panel = (w: number, h: number, power: number, at: [number, number, number], tint = 0xffffff) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(tint).multiplyScalar(power), side: THREE.DoubleSide }),
    );
    mesh.position.set(...at);
    mesh.lookAt(0, 0, 0);
    studio.add(mesh);
  };
  panel(3, 12, 9, [0, 7, 0]);
  panel(12, 1.6, 7, [0, 3.2, 8]);
  panel(12, 1.6, 5, [0, 3.2, -8]);
  panel(12, 2.2, 6, [8, 2.6, 0], 0xfff1dc);
  panel(12, 2.2, 5, [-8, 2.6, 0], 0xdfe9ff);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(12, 32), new THREE.MeshBasicMaterial({ color: 0x1a1c21 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1;
  studio.add(floor);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const texture = pmrem.fromScene(studio, 0.02).texture;
  pmrem.dispose();
  studio.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.geometry.dispose();
      o.material.dispose();
    }
  });
  return texture;
}

function radialTexture(stops: [number, string][]): THREE.Texture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  stops.forEach(([at, color]) => gradient.addColorStop(at, color));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

/** Номерной знак «01 KG 777». Развёртка на модели занимает всю текстуру. */
function plateTexture(): THREE.Texture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#f6f6f3";
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = "#14171d";
  ctx.fillRect(122, 10, 4, 108);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "700 62px Arial, sans-serif";
  ctx.fillText("01", 64, 48);
  ctx.font = "700 32px Arial, sans-serif";
  ctx.fillText("KG", 64, 98);
  ctx.font = "700 112px Arial, sans-serif";
  ctx.fillText("777", 318, 70);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** Материалы модели без металла и лака, поэтому свойства задаём здесь по именам. */
const FINISH: Record<string, THREE.MeshStandardMaterialParameters> = {
  Rim: { metalness: 0.85, roughness: 0.28 },
  RimEdge: { metalness: 0.85, roughness: 0.2 },
  Chrome: { color: 0xc9ccd1, metalness: 1, roughness: 0.14 },
  Trim: { color: 0x0c0d10, roughness: 0.5 },
  Tyre: { color: 0x0a0b0d, roughness: 0.92 },
};
const TAIL_LIGHTS = ["Material__1410", "Material__1460", "Material__1567"];
/** Длина Land Cruiser 200 в метрах. */
const CAR_LENGTH = 4.95;

export async function createShowroom(
  container: HTMLElement,
  initial: ShowroomLook,
  isCancelled: () => boolean,
): Promise<Showroom | null> {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const gltf = await loader.loadAsync("/models/land-cruiser.glb");
  if (isCancelled()) return null;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const canvas = renderer.domElement;
  canvas.className = "block size-full cursor-grab active:cursor-grabbing";
  canvas.setAttribute("aria-hidden", "true");

  const scene = new THREE.Scene();
  const environment = createStudio(renderer);
  scene.environment = environment;

  const car = gltf.scene;
  const raw = new THREE.Box3().setFromObject(car);
  car.scale.multiplyScalar(CAR_LENGTH / (raw.max.z - raw.min.z));
  const box = new THREE.Box3().setFromObject(car);
  const center = box.getCenter(new THREE.Vector3());
  car.position.set(-center.x, -box.min.y, -center.z);
  scene.add(car);

  const plate = plateTexture();
  const paint = new THREE.MeshPhysicalMaterial({ metalness: 0.25, roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.04 });
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x0a0d12, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.86, envMapIntensity: 1.2,
  });
  const materials = new Map<string, THREE.MeshStandardMaterial>();
  car.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    const material = object.material as THREE.MeshStandardMaterial;
    if (material.name === "Paint") object.material = paint;
    else if (material.name === "Glass") object.material = glass;
    else materials.set(material.name, material);
  });
  for (const [name, finish] of Object.entries(FINISH)) materials.get(name)?.setValues(finish);
  const plateMaterial = materials.get("Plate");
  if (plateMaterial) {
    plateMaterial.map?.dispose();
    plateMaterial.map = plate;
  }
  const rims = [materials.get("Rim"), materials.get("RimEdge")];
  const headlight = materials.get("HeadGlass");
  headlight?.emissive.set(0xdfeaff);
  const tailLights = TAIL_LIGHTS.map((name) => materials.get(name));
  tailLights.forEach((light) => light?.emissive.set(0xff1208));

  const shadowTexture = radialTexture([[0, "rgba(0,0,0,0.85)"], [0.55, "rgba(0,0,0,0.55)"], [1, "rgba(0,0,0,0)"]]);
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3, 6),
    new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, opacity: 0.75, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.002;
  scene.add(shadow);

  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 60);
  const controls = new OrbitControls(camera, canvas);
  // Вертикальный жест оставляем странице, горизонтальный вращает авто.
  canvas.style.touchAction = "pan-y";
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.enableDamping = true;
  controls.minPolarAngle = Math.PI * 0.36;
  controls.maxPolarAngle = Math.PI * 0.485;
  controls.target.set(0, 0.84, 0);
  controls.autoRotate = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  controls.autoRotateSpeed = 0.7;
  controls.addEventListener("start", () => {
    controls.autoRotate = false;
  });
  const direction = new THREE.Vector3(0.78, 0.2, 0.72).normalize();

  let placed = false;
  const resize = () => {
    const { clientWidth: width, clientHeight: height } = container;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    // В кадр по ширине должна входить длина кузова при любом повороте.
    const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const distance = Math.max(2.65 / (half * camera.aspect), 1.3 / half) + 1;
    const from = placed ? camera.position.clone().sub(controls.target).normalize() : direction;
    camera.position.copy(controls.target).addScaledVector(from, distance);
    placed = true;
  };
  resize();
  controls.update();
  container.append(canvas);

  const setLook = (look: ShowroomLook) => {
    paint.color.set(look.paint);
    rims.forEach((rim) => rim?.color.set(look.wheels));
    if (headlight) headlight.emissiveIntensity = look.lights ? 1.6 : 0;
    tailLights.forEach((light) => {
      if (light) light.emissiveIntensity = look.lights ? 0.9 : 0;
    });
  };
  setLook(initial);

  const render = () => {
    controls.update();
    renderer.render(scene, camera);
  };
  render();

  const resizeObserver = new ResizeObserver(() => {
    resize();
    render();
  });
  resizeObserver.observe(container);
  // Вне экрана кадры не рисуем.
  const visibility = new IntersectionObserver(([entry]) => renderer.setAnimationLoop(entry.isIntersecting ? render : null));
  visibility.observe(container);

  return {
    setLook,
    dispose() {
      visibility.disconnect();
      resizeObserver.disconnect();
      renderer.setAnimationLoop(null);
      controls.dispose();
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          (object.material as THREE.Material).dispose();
        }
      });
      [environment, shadowTexture, plate].forEach((texture) => texture.dispose());
      renderer.dispose();
      canvas.remove();
    },
  };
}
