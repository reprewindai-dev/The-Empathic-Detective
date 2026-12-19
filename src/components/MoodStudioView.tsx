import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import { MOOD_PRESETS } from '../data/masterPlanData';
import type { MoodPreset } from '../types/studio';

type CameraPresetId = 'overview' | 'dossier' | 'recorder';

interface CameraPreset {
  id: CameraPresetId;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'overview',
    label: 'Editorial Overview',
    position: [2.95, 2.15, 3.45],
    target: [0.05, 0.36, 0],
  },
  {
    id: 'dossier',
    label: 'Dossier & Lens',
    position: [-0.95, 1.45, 2.05],
    target: [-0.45, 0.12, 0.25],
  },
  {
    id: 'recorder',
    label: 'Field Recorder & Lamp',
    position: [2.15, 1.5, 1.65],
    target: [0.85, 0.42, -0.2],
  },
];

// Procedural CanvasTextures (zero external URLs, zero 404s)
function createWalnutTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#3A281E';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 160; i += 1) {
    const y = (i / 160) * 512;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(22, 13, 8, 0.45)' : 'rgba(84, 56, 39, 0.25)';
    ctx.lineWidth = 1.5 + (i % 4);
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 512; x += 32) {
      const wave = Math.sin(x * 0.015 + i * 0.22) * 5;
      ctx.lineTo(x, y + wave);
    }
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function createNotebookPageTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#EAE2D1';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle archival ruled lines
  ctx.strokeStyle = 'rgba(87, 83, 78, 0.22)';
  ctx.lineWidth = 1;
  for (let y = 56; y < 480; y += 26) {
    ctx.beginPath();
    ctx.moveTo(36, y);
    ctx.lineTo(476, y);
    ctx.stroke();
  }

  // Simulated handwritten note blocks & structural diagram
  ctx.strokeStyle = 'rgba(41, 37, 36, 0.58)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 6; row += 1) {
    const y = 78 + row * 26;
    ctx.beginPath();
    ctx.moveTo(48, y);
    for (let x = 48; x < 380 + (row % 3) * 30; x += 18) {
      ctx.lineTo(x, y + Math.sin(x * 0.2 + row) * 2.5);
    }
    ctx.stroke();
  }

  // Four-movement arc sketch at bottom of page
  ctx.strokeStyle = 'rgba(140, 59, 43, 0.72)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(64, 390);
  ctx.bezierCurveTo(160, 290, 320, 270, 440, 355);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
  grad.addColorStop(0, 'rgba(0,0,0,0.68)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.28)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(canvas);
}

export function MoodStudioView() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);

  const [activeMoodId, setActiveMoodId] = useState<string>(MOOD_PRESETS[0].id);
  const [activeCameraId, setActiveCameraId] = useState<CameraPresetId>('overview');
  const [dockOpen, setDockOpen] = useState(true);
  const [lampOn, setLampOn] = useState(true);

  const activeMood: MoodPreset =
    MOOD_PRESETS.find((m) => m.id === activeMoodId) ?? MOOD_PRESETS[0];

  // Mutable bridge refs so React state updates never tear down WebGLRenderer
  const sceneControlRef = useRef<{
    applyMood: (preset: MoodPreset, isLampOn: boolean) => void;
    applyCamera: (preset: CameraPreset) => void;
  } | null>(null);

  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    // Detect software WebGL from GPU renderer string (never user agent)
    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || 1280;
    const height = container.clientHeight || 720;

    const scene = new THREE.Scene();
    const initialMood = MOOD_PRESETS[0];
    scene.background = new THREE.Color(initialMood.fogColor);
    scene.fog = new THREE.FogExp2(initialMood.fogColor, 0.085);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 60);
    camera.position.set(...CAMERA_PRESETS[0].position);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(renderer.domElement);

    // Mandatory studio environment reflection map on every device
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS[0].target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 1.5;
    controls.maxDistance = 8.5;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.minPolarAngle = 0.2;
    controls.update();

    // Textures & Shared Materials
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const walnutTex = createWalnutTexture();
    walnutTex.anisotropy = maxAniso;
    const pageTex = createNotebookPageTexture();
    pageTex.anisotropy = maxAniso;
    const contactTex = createContactShadowTexture();

    const deskWoodMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: walnutTex,
      roughness: 0.62,
      metalness: 0.06,
    });

    const leatherMat = new THREE.MeshStandardMaterial({
      color: 0x26211e,
      roughness: 0.82,
      metalness: 0.04,
    });

    const agedBrassMat = new THREE.MeshStandardMaterial({
      color: 0xc59a58,
      roughness: 0.24,
      metalness: 0.9,
    });

    const lampShadeMat = new THREE.MeshPhysicalMaterial({
      color: 0x1b4d3e,
      roughness: 0.18,
      metalness: 0.08,
      clearcoat: 0.85,
      emissive: new THREE.Color('#27543F'),
      emissiveIntensity: 0.28,
    });

    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xfff0d4,
      emissive: new THREE.Color(initialMood.lampGlow),
      emissiveIntensity: 2.2,
      roughness: 0.15,
    });

    const paperMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: pageTex,
      roughness: 0.9,
      metalness: 0.0,
    });

    const folderManilaMat = new THREE.MeshStandardMaterial({
      color: 0xd6c6ab,
      roughness: 0.86,
      metalness: 0.0,
    });

    const folderSlateMat = new THREE.MeshStandardMaterial({
      color: 0x3b4856,
      roughness: 0.8,
      metalness: 0.05,
    });

    const recorderChassisMat = new THREE.MeshStandardMaterial({
      color: 0x2a2d32,
      roughness: 0.55,
      metalness: 0.35,
    });

    const brushedAluminumMat = new THREE.MeshStandardMaterial({
      color: 0xc9cdd2,
      roughness: 0.28,
      metalness: 0.88,
    });

    const glassLensMat = new THREE.MeshPhysicalMaterial({
      color: 0xe6f0f5,
      roughness: 0.08,
      metalness: 0.05,
      clearcoat: 1.0,
      transparent: true,
      opacity: isSoftwareGl ? 0.42 : 0.65,
      depthWrite: false,
    });

    const contactShadowMat = new THREE.MeshBasicMaterial({
      map: contactTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.48,
    });

    const addContactShadow = (x: number, z: number, sx: number, sz: number) => {
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz), contactShadowMat);
      plane.rotation.x = -Math.PI / 2;
      plane.position.set(x, 0.015, z);
      scene.add(plane);
    };

    // 1. Studio Floor & Walnut Investigation Desk (top surface cleanly at y = 0)
    const deskGroup = new THREE.Group();
    const deskTop = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.14, 3.2), deskWoodMat);
    deskTop.position.set(0, -0.07, 0);
    deskTop.receiveShadow = true;
    deskGroup.add(deskTop);

    // Desk apron trim
    const deskApron = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.36, 2.9), deskWoodMat);
    deskApron.position.set(0, -0.32, 0);
    deskGroup.add(deskApron);

    // Leather blotter pad (offset +0.022 above desk surface to prevent Z-fighting)
    const blotter = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.022, 1.75), leatherMat);
    blotter.position.set(-0.25, 0.011, 0.12);
    blotter.receiveShadow = true;
    deskGroup.add(blotter);

    // Subtle brass corner accents on blotter
    const cornerGeo = new THREE.BoxGeometry(0.14, 0.026, 0.14);
    [
      [-1.56, -0.69],
      [1.06, -0.69],
      [-1.56, 0.93],
      [1.06, 0.93],
    ].forEach(([cx, cz]) => {
      const corner = new THREE.Mesh(cornerGeo, agedBrassMat);
      corner.position.set(cx, 0.013, cz);
      deskGroup.add(corner);
    });
    scene.add(deskGroup);

    // 2. Composite 7-Part Articulated Antique Brass Banker's Lamp (pivoted at bottom-center y = 0)
    const lampGroup = new THREE.Group();
    lampGroup.position.set(0.55, 0, -0.78);

    // Part 1: Turned stepped brass base via LatheGeometry
    const basePoints = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.32, 0.0),
      new THREE.Vector2(0.32, 0.045),
      new THREE.Vector2(0.24, 0.075),
      new THREE.Vector2(0.14, 0.12),
      new THREE.Vector2(0.06, 0.16),
      new THREE.Vector2(0.04, 0.2),
    ];
    const lampBase = new THREE.Mesh(new THREE.LatheGeometry(basePoints, 28), agedBrassMat);
    lampBase.castShadow = true;
    lampBase.receiveShadow = true;
    lampGroup.add(lampBase);

    // Part 2: Fluted vertical stem
    const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 0.88, 20), agedBrassMat);
    lampStem.position.set(0, 0.6, 0);
    lampStem.castShadow = true;
    lampGroup.add(lampStem);

    // Part 3: Articulated hinge collar
    const hingeCollar = new THREE.Mesh(new THREE.SphereGeometry(0.065, 18, 14), agedBrassMat);
    hingeCollar.position.set(0, 1.06, 0);
    lampGroup.add(hingeCollar);

    // Part 4: Curved upper arm via TubeGeometry
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.06, 0),
      new THREE.Vector3(-0.08, 1.24, 0.14),
      new THREE.Vector3(-0.18, 1.18, 0.36),
    ]);
    const lampArm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 18, 0.022, 12, false), agedBrassMat);
    lampArm.castShadow = true;
    lampGroup.add(lampArm);

    // Part 5 & 6: Iconic emerald-glass curved banker's shade with symmetrical brass end-caps
    const shadeGroup = new THREE.Group();
    shadeGroup.position.set(-0.2, 1.12, 0.38);
    shadeGroup.rotation.y = 0.25;

    const shadeGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.72, 24, 1, true, -Math.PI * 0.15, Math.PI * 1.3);
    const lampShade = new THREE.Mesh(shadeGeo, lampShadeMat);
    lampShade.rotation.z = Math.PI / 2;
    lampShade.castShadow = true;
    shadeGroup.add(lampShade);

    const endCapGeo = new THREE.CircleGeometry(0.22, 20, -Math.PI * 0.15, Math.PI * 1.3);
    const capLeft = new THREE.Mesh(endCapGeo, agedBrassMat);
    capLeft.position.set(-0.36, 0, 0);
    capLeft.rotation.y = -Math.PI / 2;
    shadeGroup.add(capLeft);

    const capRight = new THREE.Mesh(endCapGeo, agedBrassMat);
    capRight.position.set(0.36, 0, 0);
    capRight.rotation.y = Math.PI / 2;
    shadeGroup.add(capRight);

    lampGroup.add(shadeGroup);

    // Part 7: Glowing tungsten filament bulb & pull chain
    const bulbMesh = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), bulbMat);
    bulbMesh.position.set(-0.2, 1.06, 0.38);
    lampGroup.add(bulbMesh);

    const pullChain = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.32, 8), agedBrassMat);
    pullChain.position.set(-0.06, 0.88, 0.32);
    lampGroup.add(pullChain);

    scene.add(lampGroup);
    addContactShadow(0.55, -0.78, 0.95, 0.95);

    // 3. Composite 5-Part Stacked Case Dossiers & Open Field Notebook
    const dossierGroup = new THREE.Group();
    dossierGroup.position.set(-0.62, 0.022, 0.22);

    const bottomFolder = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.036, 1.24), folderSlateMat);
    bottomFolder.position.set(-0.48, 0.018, -0.18);
    bottomFolder.rotation.y = 0.14;
    bottomFolder.castShadow = true;
    bottomFolder.receiveShadow = true;
    dossierGroup.add(bottomFolder);

    const midFolder = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.028, 1.18), folderManilaMat);
    midFolder.position.set(-0.44, 0.05, -0.15);
    midFolder.rotation.y = 0.04;
    midFolder.castShadow = true;
    dossierGroup.add(midFolder);

    // Open archival linen notebook on right half of blotter
    const leftPage = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.022, 0.84), paperMat);
    leftPage.position.set(0.28, 0.018, 0.14);
    leftPage.rotation.z = -0.035;
    leftPage.rotation.y = -0.08;
    leftPage.castShadow = true;
    leftPage.receiveShadow = true;
    dossierGroup.add(leftPage);

    const rightPage = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.022, 0.84), paperMat);
    rightPage.position.set(0.84, 0.018, 0.18);
    rightPage.rotation.z = 0.035;
    rightPage.rotation.y = -0.08;
    rightPage.castShadow = true;
    rightPage.receiveShadow = true;
    dossierGroup.add(rightPage);

    // Brass fountain pen resting across open page
    const penBody = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.014, 0.44, 14), recorderChassisMat);
    penBody.rotation.z = Math.PI / 2;
    penBody.rotation.y = 0.42;
    penBody.position.set(0.68, 0.044, 0.24);
    dossierGroup.add(penBody);

    const penNib = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.06, 12), agedBrassMat);
    penNib.rotation.z = -Math.PI / 2;
    penNib.rotation.y = 0.42;
    penNib.position.set(0.9, 0.044, 0.14);
    dossierGroup.add(penNib);

    scene.add(dossierGroup);

    // 4. Composite 4-Part Brass & Optical Glass Magnifying Loupe
    const loupeGroup = new THREE.Group();
    loupeGroup.position.set(-1.02, 0.085, 0.25);
    loupeGroup.rotation.y = 0.62;

    const bezelRing = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.022, 16, 36), agedBrassMat);
    bezelRing.rotation.x = Math.PI / 2;
    bezelRing.castShadow = true;
    loupeGroup.add(bezelRing);

    const opticalLens = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.014, 32), glassLensMat);
    opticalLens.renderOrder = 3;
    loupeGroup.add(opticalLens);

    const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.09, 14), agedBrassMat);
    ferrule.rotation.z = Math.PI / 2;
    ferrule.position.set(0.24, 0, 0);
    loupeGroup.add(ferrule);

    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.032, 0.34, 16), deskWoodMat);
    handle.rotation.z = Math.PI / 2;
    handle.position.set(0.45, 0, 0);
    handle.castShadow = true;
    loupeGroup.add(handle);

    scene.add(loupeGroup);

    // 5. Composite 8-Part Vintage Field Reel-to-Reel Audio Recorder
    const recorderGroup = new THREE.Group();
    recorderGroup.position.set(1.52, 0, 0.14);
    recorderGroup.rotation.y = -0.36;

    const recBody = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.24, 0.86), recorderChassisMat);
    recBody.position.set(0, 0.12, 0);
    recBody.castShadow = true;
    recBody.receiveShadow = true;
    recorderGroup.add(recBody);

    const topPlate = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.024, 0.78), brushedAluminumMat);
    topPlate.position.set(0, 0.252, 0);
    recorderGroup.add(topPlate);

    // Left & Right Aluminum Tape Reels (composite hub + rim)
    const createReel = (xPos: number) => {
      const reel = new THREE.Group();
      reel.position.set(xPos, 0.285, -0.06);
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.018, 28), brushedAluminumMat);
      disc.castShadow = true;
      reel.add(disc);
      const tapeSpool = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.024, 24), leatherMat);
      reel.add(tapeSpool);
      const spindle = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.044, 16), agedBrassMat);
      reel.add(spindle);
      return reel;
    };

    const leftReel = createReel(-0.26);
    const rightReel = createReel(0.26);
    recorderGroup.add(leftReel, rightReel);

    // Magnetic tape ribbon path across brass read head via TubeGeometry
    const tapeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.36, 0.278, -0.02),
      new THREE.Vector3(-0.3, 0.278, 0.14),
      new THREE.Vector3(0, 0.278, 0.17),
      new THREE.Vector3(0.3, 0.278, 0.14),
      new THREE.Vector3(0.36, 0.278, -0.02),
    ]);
    const tapeRibbon = new THREE.Mesh(
      new THREE.TubeGeometry(tapeCurve, 24, 0.008, 8, false),
      leatherMat
    );
    recorderGroup.add(tapeRibbon);

    const readHead = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.07), agedBrassMat);
    readHead.position.set(0, 0.278, 0.16);
    recorderGroup.add(readHead);

    // Front brass transport switches (3 switches)
    const switchGeo = new THREE.BoxGeometry(0.09, 0.036, 0.08);
    [-0.24, -0.08, 0.08].forEach((sx) => {
      const sw = new THREE.Mesh(switchGeo, agedBrassMat);
      sw.position.set(sx, 0.275, 0.27);
      recorderGroup.add(sw);
    });

    // Illuminated VU meter window
    const vuWindow = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.026, 0.12),
      new THREE.MeshStandardMaterial({
        color: 0xf4dca8,
        emissive: new THREE.Color('#E3A857'),
        emissiveIntensity: 0.75,
        roughness: 0.2,
      })
    );
    vuWindow.position.set(0.32, 0.268, 0.26);
    recorderGroup.add(vuWindow);

    scene.add(recorderGroup);
    addContactShadow(1.52, 0.14, 1.38, 1.12);

    // 3-Point Warm/Cool Studio Lighting Rig (1 shadow caster max)
    const hemiLight = new THREE.HemisphereLight(
      new THREE.Color(initialMood.fillColor),
      new THREE.Color(initialMood.groundColor),
      initialMood.fillIntensity
    );
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(
      new THREE.Color(initialMood.keyColor),
      initialMood.keyIntensity
    );
    keyLight.position.set(2.4, 4.2, 2.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 14;
    keyLight.shadow.camera.left = -3.8;
    keyLight.shadow.camera.right = 3.8;
    keyLight.shadow.camera.top = 3.2;
    keyLight.shadow.camera.bottom = -3.2;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    // Banker's lamp warm local pool
    const lampPointLight = new THREE.PointLight(
      new THREE.Color(initialMood.lampGlow),
      3.4,
      6.5,
      1.8
    );
    lampPointLight.position.set(0.35, 1.0, -0.35);
    scene.add(lampPointLight);

    // Subtle cool rim light
    const rimLight = new THREE.DirectionalLight(0x8aa8cc, 0.55);
    rimLight.position.set(-3.5, 2.6, -3.2);
    scene.add(rimLight);

    // Pre-warm shaders on GPU devices only
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Smooth camera & mood transition targets (zero GC inside render loop)
    let transitionActive = false;
    const camTargetPos = new THREE.Vector3(...CAMERA_PRESETS[0].position);
    const camTargetLook = new THREE.Vector3(...CAMERA_PRESETS[0].target);
    let lastTime = performance.now();

    // On-demand render scheduler with software-WebGL afterDraw fence sync
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        const now = performance.now();
        const dt = Math.min((now - lastTime) / 1000, 0.1);
        lastTime = now;

        if (transitionActive) {
          const factor = isSoftwareGl ? 1 : 1 - Math.exp(-7 * dt);
          camera.position.lerp(camTargetPos, factor);
          controls.target.lerp(camTargetLook, factor);
          if (
            camera.position.distanceTo(camTargetPos) < 0.01 &&
            controls.target.distanceTo(camTargetLook) < 0.01
          ) {
            camera.position.copy(camTargetPos);
            controls.target.copy(camTargetLook);
            transitionActive = false;
          } else {
            renderDirty = true;
          }
        }

        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty && !disposed) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    controls.addEventListener('start', () => {
      transitionActive = false;
    });
    controls.addEventListener('change', () => {
      requestRender();
    });

    sceneControlRef.current = {
      applyMood: (preset: MoodPreset, isLampOn: boolean) => {
        scene.background = new THREE.Color(preset.fogColor);
        scene.fog = new THREE.FogExp2(preset.fogColor, 0.085);
        keyLight.color.set(preset.keyColor);
        keyLight.intensity = preset.keyIntensity;
        hemiLight.color.set(preset.fillColor);
        hemiLight.groundColor.set(preset.groundColor);
        hemiLight.intensity = preset.fillIntensity;
        lampPointLight.color.set(preset.lampGlow);
        lampPointLight.intensity = isLampOn ? 3.4 : 0.0;
        bulbMat.emissive.set(preset.lampGlow);
        bulbMat.emissiveIntensity = isLampOn ? 2.2 : 0.05;
        lampShadeMat.emissiveIntensity = isLampOn ? 0.3 : 0.04;
        requestRender();
      },
      applyCamera: (preset: CameraPreset) => {
        camTargetPos.set(...preset.position);
        camTargetLook.set(...preset.target);
        transitionActive = true;
        lastTime = performance.now();
        requestRender();
      },
    };

    const handleResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || 640;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', handleResize);

    // Initial draw
    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      envRT.dispose();
      walnutTex.dispose();
      pageTex.dispose();
      contactTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneControlRef.current = null;
    };
  }, []);

  const handleSelectMood = (preset: MoodPreset) => {
    setActiveMoodId(preset.id);
    sceneControlRef.current?.applyMood(preset, lampOn);
  };

  const handleToggleLamp = () => {
    const next = !lampOn;
    setLampOn(next);
    sceneControlRef.current?.applyMood(activeMood, next);
  };

  const handleSelectCamera = (preset: CameraPreset) => {
    setActiveCameraId(preset.id);
    sceneControlRef.current?.applyCamera(preset);
  };

  return (
    <section
      aria-label="3D Cinematic Mood Studio"
      className="relative h-[calc(100vh-73px)] min-h-[580px] w-full overflow-hidden bg-[#181B20]"
    >
      {/* Isolated WebGL canvas container (never re-rendered by React HUD) */}
      <div
        ref={canvasMountRef}
        data-testid="mood-studio-canvas-container"
        data-active-mood={activeMood.id}
        data-lamp-on={String(lampOn)}
        className="absolute inset-0 h-full w-full"
      />

      {/* Minimal Top-Left Curatorial Spec Overlay (solid rgba surface, no backdrop-filter over WebGL) */}
      <div className="pointer-events-none absolute top-5 left-5 max-w-sm rounded-lg border border-white/12 bg-[#171614]/88 px-4 py-3 text-[#F7F4EE]">
        <p className="text-[11px] tracking-[0.12em] text-[#D6B892] uppercase">
          Visual Brand Mood Studio · {activeMood.subtitle}
        </p>
        <h1 className="mt-0.5 font-serif text-xl font-semibold text-[#F7F4EE]">
          {activeMood.name}
        </h1>
        <p className="mt-1 text-xs leading-relaxed text-[#D6D3D1]">
          {activeMood.gradeNotes}
        </p>
        <div className="mt-2.5 flex items-center gap-2">
          {activeMood.paletteSwatches.map((hex) => (
            <span
              key={hex}
              title={hex}
              className="h-3.5 w-7 rounded-xs border border-white/20"
              style={{ backgroundColor: hex }}
            />
          ))}
          <span className="ml-1 font-mono text-[11px] text-[#A8A29E]">Drag to orbit</span>
        </div>
      </div>

      {/* Unified Collapsible Bottom Control Dock (Zero Viewport Occlusion, solid rgba surface) */}
      <div className="absolute bottom-5 left-1/2 z-20 flex w-[min(920px,94vw)] -translate-x-1/2 flex-col items-center">
        <button
          type="button"
          onClick={() => setDockOpen((prev) => !prev)}
          aria-expanded={dockOpen}
          className="mb-2 inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-[#171614]/92 px-3.5 py-1.5 text-xs font-medium text-[#F7F4EE] hover:bg-[#262320]"
        >
          {dockOpen ? (
            <>
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Hide Controls</span>
            </>
          ) : (
            <>
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Show Controls</span>
            </>
          )}
        </button>

        {dockOpen && (
          <div className="w-full rounded-lg border border-white/14 bg-[#171614]/94 px-4 py-3 text-[#F7F4EE]">
            <div className="flex flex-wrap items-center justify-between gap-4">
              {/* Mood Grade Presets */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-[11px] font-medium text-[#A8A29E]">Color Grade:</span>
                {MOOD_PRESETS.map((preset) => {
                  const selected = preset.id === activeMood.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectMood(preset)}
                      aria-pressed={selected}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                        selected
                          ? 'bg-[#8C3B2B] text-[#FBF9F5]'
                          : 'bg-white/8 text-[#E7E5E4] hover:bg-white/16'
                      }`}
                    >
                      {preset.name}
                    </button>
                  );
                })}
              </div>

              {/* Camera Framing & Lamp Controls */}
              <div className="flex flex-wrap items-center gap-1.5">
                {CAMERA_PRESETS.map((cam) => {
                  const selected = cam.id === activeCameraId;
                  return (
                    <button
                      key={cam.id}
                      type="button"
                      onClick={() => handleSelectCamera(cam)}
                      aria-pressed={selected}
                      className={`rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                        selected
                          ? 'bg-[#F7F4EE] text-[#1C1917]'
                          : 'bg-white/8 text-[#D6D3D1] hover:bg-white/16'
                      }`}
                    >
                      {cam.label}
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={handleToggleLamp}
                  aria-pressed={lampOn}
                  className="rounded-md border border-white/18 bg-white/6 px-2.5 py-1.5 text-xs font-medium text-[#F7F4EE] whitespace-nowrap shrink-0 hover:bg-white/14"
                >
                  Desk Lamp: {lampOn ? 'On' : 'Off'}
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectCamera(CAMERA_PRESETS[0])}
                  aria-label="Reset camera view"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/18 bg-white/6 text-[#E7E5E4] hover:bg-white/14"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
