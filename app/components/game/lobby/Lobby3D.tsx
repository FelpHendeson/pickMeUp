"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { CSS2DObject, CSS2DRenderer } from "three/examples/jsm/renderers/CSS2DRenderer.js";
import type { LobbyHeroCard } from "@/src/game";
import type { RoomId, RoomView } from "./LobbyScene";

/* ------------------------------------------------------------------ */
/* Planta da guilda (unidades do mundo, plano XZ; Y é altura)          */
/* ------------------------------------------------------------------ */

type RoomLayout = { x: number; z: number; w: number; d: number; floor: number; wall: number | null; accent: number };

const LAYOUT: Record<RoomId, RoomLayout> = {
  portal: { x: 0, z: -5.2, w: 6.4, d: 3.2, floor: 0x2a2140, wall: 0x3d3260, accent: 0xa98bf0 },
  barracks: { x: -5.6, z: -1.2, w: 4.2, d: 4.2, floor: 0x5a4030, wall: 0x6b5a4c, accent: 0xe3b866 },
  infirmary: { x: 5.6, z: -1.2, w: 4.2, d: 4.2, floor: 0x4c5a52, wall: 0x6b7c72, accent: 0x6fcf8e },
  hall: { x: 0, z: 0.4, w: 5.4, d: 4.6, floor: 0x6a4e34, wall: 0x7a6650, accent: 0xf0b84f },
  training: { x: -5.6, z: 3.8, w: 4.2, d: 4.2, floor: 0x8a7350, wall: null, accent: 0xef7b55 },
  arsenal: { x: 5.6, z: 3.8, w: 4.2, d: 4.2, floor: 0x45474f, wall: 0x5b5e68, accent: 0x8fb3d9 },
  gate: { x: 0, z: 5.6, w: 4.6, d: 2.2, floor: 0x3a3542, wall: null, accent: 0xef5d6a },
};

const CLASS_COLOR: Record<string, number> = {
  warrior: 0xc8583a,
  guardian: 0x5f86b3,
  archer: 0x5e9e48,
  mage: 0x7b5cc9,
  priest: 0xd8c084,
  rogue: 0xa8478e,
};
const HAIR = [0x2b1d16, 0xe9d6a3, 0x8a3b22, 0x1c2233, 0xc9c9d6, 0x5b3a26, 0xd77f3c];
const SKIN = [0xf1c9a5, 0xd9a57e, 0xb07a52, 0xf6dcc4];

function hash(text: string): number {
  let value = 0;
  for (let index = 0; index < text.length; index += 1) value = (value * 31 + text.charCodeAt(index)) >>> 0;
  return value;
}

/* ------------------------------------------------------------------ */
/* Construção da cena                                                  */
/* ------------------------------------------------------------------ */

function mat(color: number, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.05, ...extra });
}

function box(w: number, h: number, d: number, color: number, extra?: Partial<THREE.MeshStandardMaterialParameters>) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, extra));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function cylinder(rTop: number, rBottom: number, h: number, color: number, segments = 12, extra?: Partial<THREE.MeshStandardMaterialParameters>) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBottom, h, segments), mat(color, extra));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function buildRoom(id: RoomId, layout: RoomLayout): THREE.Group {
  const group = new THREE.Group();
  group.position.set(layout.x, 0, layout.z);

  const floor = box(layout.w, 0.2, layout.d, layout.floor);
  floor.position.y = 0.1;
  floor.userData = { roomId: id };
  group.add(floor);

  if (layout.wall !== null) {
    const h = 0.7;
    const t = 0.18;
    const wallMat = layout.wall;
    const back = box(layout.w, h, t, wallMat);
    back.position.set(0, 0.2 + h / 2, -layout.d / 2 + t / 2);
    const left = box(t, h, layout.d, wallMat);
    left.position.set(-layout.w / 2 + t / 2, 0.2 + h / 2, 0);
    const right = box(t, h, layout.d, wallMat);
    right.position.set(layout.w / 2 - t / 2, 0.2 + h / 2, 0);
    // Parede frontal com vão de porta
    const gap = 1.1;
    const side = (layout.w - gap) / 2;
    const frontL = box(side, h, t, wallMat);
    frontL.position.set(-layout.w / 2 + side / 2, 0.2 + h / 2, layout.d / 2 - t / 2);
    const frontR = box(side, h, t, wallMat);
    frontR.position.set(layout.w / 2 - side / 2, 0.2 + h / 2, layout.d / 2 - t / 2);
    [back, left, right, frontL, frontR].forEach((wall) => {
      wall.userData = { roomId: id };
      group.add(wall);
    });
  }

  const accent = layout.accent;
  const add = (mesh: THREE.Object3D, x: number, y: number, z: number) => {
    mesh.position.set(x, y, z);
    mesh.traverse((child) => {
      child.userData = { roomId: id };
    });
    group.add(mesh);
    return mesh;
  };

  switch (id) {
    case "portal": {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.08, 10, 48), mat(accent, { emissive: accent, emissiveIntensity: 1.4 }));
      ring.rotation.x = -Math.PI / 2;
      add(ring, 0, 0.26, 0.2).userData.spin = true;
      const inner = new THREE.Mesh(new THREE.CircleGeometry(0.95, 40), mat(0x6b4fd8, { emissive: 0x4a32b8, emissiveIntensity: 0.9, transparent: true, opacity: 0.55 }));
      inner.rotation.x = -Math.PI / 2;
      add(inner, 0, 0.22, 0.2);
      // Altar do Ouro (esquerda) e Altar de Cristais (direita)
      [
        [-2.4, 0xe3b866],
        [2.4, accent],
      ].forEach(([x, color]) => {
        add(cylinder(0.18, 0.22, 1.4, 0x4a3d6b), x, 0.9, -0.6);
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.25), mat(color, { emissive: color, emissiveIntensity: 1 }));
        add(gem, x, 1.8, -0.6).userData.float = true;
      });
      break;
    }
    case "barracks":
      [-1.2, 0, 1.2].forEach((x) => {
        add(box(0.8, 0.25, 1.5, 0x4a3429), x, 0.33, -0.9);
        add(box(0.7, 0.08, 1.3, 0xe9e1d0), x, 0.5, -0.9);
        add(box(0.5, 0.12, 0.3, 0xffffff), x, 0.58, -1.4);
      });
      add(box(1.2, 0.6, 0.5, 0x5a4030), -1.2, 0.5, 1.3);
      break;
    case "infirmary":
      [-1, 1].forEach((x) => {
        add(box(0.9, 0.3, 1.6, 0xd8d4c8), x, 0.35, -0.8);
        add(box(0.8, 0.08, 1.4, 0xcfe7d6), x, 0.54, -0.8);
      });
      {
        const crossMat = { emissive: accent, emissiveIntensity: 0.6 };
        const crossV = box(0.25, 0.9, 0.08, accent, crossMat);
        const crossH = box(0.75, 0.25, 0.08, accent, crossMat);
        add(crossV, 0, 1.05, -1.95);
        add(crossH, 0, 1.05, -1.95);
      }
      add(cylinder(0.25, 0.3, 0.6, 0x7fa08c), 1.4, 0.5, 1.2);
      break;
    case "hall": {
      add(box(1.8, 1.1, 0.12, 0x5a4030), 0, 0.9, -2.1);
      [
        [-0.5, 1.1],
        [0.2, 0.8],
        [0.55, 1.15],
      ].forEach(([x, y]) => add(box(0.35, 0.3, 0.02, 0xe9d6a3), x, y, -2.03));
      add(box(2.4, 0.5, 1, 0x6b4a2e), 0, 0.45, 0.4);
      [-1.6, 1.6].forEach((x) => add(cylinder(0.25, 0.25, 0.45, 0x4a3420), x, 0.43, 0.4));
      const lamp = new THREE.PointLight(0xffb866, 6, 6, 1.6);
      lamp.position.set(0, 1.8, 0.2);
      group.add(lamp);
      break;
    }
    case "training": {
      [-1.1, 1.1].forEach((x) => {
        add(cylinder(0.08, 0.08, 1.2, 0x7a5a35), x, 0.8, -1.2);
        add(box(0.7, 0.1, 0.1, 0x7a5a35), x, 1.15, -1.2);
        add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), mat(0xb89462)), x, 1.5, -1.2);
        const target = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.04, 6, 16), mat(accent));
        add(target, x, 0.9, -1.1);
      });
      // Cerca baixa do pátio
      for (let i = -2; i <= 2; i += 1) {
        add(cylinder(0.05, 0.05, 0.5, 0x6b5030, 6), i, 0.45, -2.05);
        add(cylinder(0.05, 0.05, 0.5, 0x6b5030, 6), -2.05, 0.45, i);
      }
      break;
    }
    case "arsenal": {
      add(box(2, 0.12, 0.25, 0x3a2a22), 0.6, 1.1, -1.9);
      [-0.1, 0.35, 0.8, 1.25].forEach((x) => add(box(0.06, 0.9, 0.06, 0xcfd3dc, { metalness: 0.7, roughness: 0.3 }), x, 0.65, -1.85));
      const anvil = new THREE.Group();
      anvil.add(box(0.7, 0.25, 0.35, 0x3d3f46, { metalness: 0.6 }));
      const base = box(0.3, 0.35, 0.25, 0x2c2e34);
      base.position.y = -0.3;
      anvil.add(base);
      add(anvil, -1, 0.65, 0.6);
      const forge = box(0.9, 0.6, 0.9, 0x5a4636);
      add(forge, -1.2, 0.5, -1.2);
      const ember = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.06, 0.6), mat(0xef7b55, { emissive: 0xef5a2a, emissiveIntensity: 1.6 }));
      add(ember, -1.2, 0.84, -1.2);
      const glow = new THREE.PointLight(0xff6a2a, 3, 3, 2);
      glow.position.set(-1.2, 1.2, -1.2);
      group.add(glow);
      break;
    }
    case "gate": {
      const stone = 0x2e2a36;
      add(box(0.5, 2.2, 0.6, stone), -1.6, 1.2, 0);
      add(box(0.5, 2.2, 0.6, stone), 1.6, 1.2, 0);
      add(box(3.8, 0.5, 0.7, stone), 0, 2.4, 0);
      const veil = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 2), mat(0xef5d6a, { emissive: 0xb02a3a, emissiveIntensity: 0.8, transparent: true, opacity: 0.35, side: THREE.DoubleSide }));
      add(veil, 0, 1.2, 0);
      break;
    }
  }
  return group;
}

function buildHero(card: LobbyHeroCard): THREE.Group {
  const seed = hash(card.heroId);
  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.28, 4, 10), mat(CLASS_COLOR[card.classKey] ?? 0x8d8473));
  body.position.y = 0.42;
  body.castShadow = true;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 12), mat(SKIN[(seed >>> 3) % SKIN.length]));
  head.position.y = 0.86;
  head.castShadow = true;
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.215, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2.1), mat(HAIR[seed % HAIR.length]));
  hair.position.y = 0.88;
  hair.rotation.x = -0.25;
  group.add(body, head, hair);
  if (card.classKey === "warrior" || card.classKey === "rogue") {
    const blade = box(0.04, card.classKey === "warrior" ? 0.5 : 0.3, 0.06, 0xd7d7e0, { metalness: 0.8, roughness: 0.25 });
    blade.position.set(0.25, 0.55, 0.05);
    group.add(blade);
  } else if (card.classKey === "guardian") {
    const shield = box(0.06, 0.36, 0.3, 0x9fb6d3);
    shield.position.set(-0.24, 0.45, 0.05);
    group.add(shield);
  } else if (card.classKey === "mage" || card.classKey === "priest") {
    const staff = cylinder(0.025, 0.025, 0.8, 0x8b6a3e, 6);
    staff.position.set(0.25, 0.5, 0);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), mat(card.classKey === "mage" ? 0x9fe8de : 0xf6d999, { emissive: card.classKey === "mage" ? 0x3fbfb0 : 0xd8b060, emissiveIntensity: 1.2 }));
    orb.position.set(0.25, 0.95, 0);
    group.add(staff, orb);
  } else if (card.classKey === "archer") {
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.02, 4, 12, Math.PI), mat(0xb58a4b));
    bow.rotation.z = -Math.PI / 2;
    bow.position.set(0.22, 0.5, 0);
    group.add(bow);
  }
  group.scale.setScalar(1.35);
  group.traverse((child) => {
    child.userData = { heroId: card.heroId };
  });
  return group;
}

/* ------------------------------------------------------------------ */
/* Componente                                                          */
/* ------------------------------------------------------------------ */

type Walker = {
  card: LobbyHeroCard;
  group: THREE.Group;
  label: CSS2DObject;
  room: RoomId;
  target: THREE.Vector3;
  waitUntil: number;
  speed: number;
  phase: number;
};

/** Distâncias são frações da distância que enquadra a guilda inteira na tela atual. */
const VIEWS = {
  top: { polar: 0.12, distance: 1 },
  iso: { polar: 0.85, distance: 0.92 },
  side: { polar: 1.38, distance: 0.72 },
} as const;

const PLOT_WIDTH = 17.5;

/** Distância da câmera para a largura da guilda caber na tela (retrato ou paisagem). */
function fitDistance(camera: THREE.PerspectiveCamera): number {
  const vFov = THREE.MathUtils.degToRad(camera.fov);
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect);
  const byWidth = PLOT_WIDTH / 2 / Math.tan(hFov / 2);
  const byHeight = 15 / 2 / Math.tan(vFov / 2);
  return Math.max(byWidth, byHeight) * 1.05;
}

export type Lobby3DProps = {
  rooms: Record<RoomId, RoomView>;
  viceMasterId?: string | null;
  onOpenRoom: (id: RoomId) => void;
  onHero: (heroId: string) => void;
  /** Prédio selecionado: recebe o menu flutuante e a câmera desliza até ele. */
  selectedRoom?: RoomId | null;
  /** Toque no vazio (fora de prédio/herói). */
  onDeselect?: () => void;
  /** Menu flutuante ancorado acima do prédio selecionado. */
  menu?: ReactNode;
  /** Esconde a dica de gestos (o hub tem o próprio HUD). */
  compact?: boolean;
};

function roomLabelText(room: RoomView) {
  return `[${room.title}${room.level ? ` Lv.${room.level}` : ""}]`;
}

function moodTag(card: LobbyHeroCard): string {
  if (card.location === "infirmary") return " ✚";
  if (card.injured || card.lowHp) return " !";
  if (card.activity === "training") return " ⚔";
  if (card.activity === "resting") return " z";
  return "";
}

function randomPointIn(room: RoomId): THREE.Vector3 {
  const layout = LAYOUT[room];
  const margin = 0.55;
  return new THREE.Vector3(
    layout.x + (Math.random() - 0.5) * (layout.w - margin * 2),
    0.2,
    layout.z + (Math.random() - 0.5) * (layout.d - margin * 2),
  );
}

export default function Lobby3D({ rooms, viceMasterId, onOpenRoom, onHero, selectedRoom = null, onDeselect, menu, compact }: Lobby3DProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const selectedRef = useRef<RoomId | null>(selectedRoom);
  selectedRef.current = selectedRoom;
  const engine = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    walkers: Map<string, Walker>;
    roomLabels: Map<RoomId, HTMLElement>;
    flyTo: (polar: number, distance: number, azimuthDelta?: number) => void;
    fit: () => number;
  } | null>(null);
  const callbacks = useRef({ onOpenRoom, onHero, onDeselect });
  callbacks.current = { onOpenRoom, onHero, onDeselect };
  const [failed, setFailed] = useState(false);

  // Inicializa a cena uma única vez.
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
    } catch {
      setFailed(true);
      return;
    }
    const reduceMotion = document.body.classList.contains("pref-reduce-motion") || window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    host.appendChild(renderer.domElement);

    const labels = new CSS2DRenderer();
    labels.domElement.className = "lobby3d-labels";
    host.appendChild(labels.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x14101c);
    scene.fog = new THREE.Fog(0x14101c, 26, 46);

    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 120);
    camera.position.set(0, 18, 12);

    // Luz: lua azulada + calor das tochas
    scene.add(new THREE.HemisphereLight(0xb8c6ff, 0x3a2a1c, 1.5));
    const sun = new THREE.DirectionalLight(0xfff1d6, 2.2);
    sun.position.set(8, 16, 6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -14;
    sun.shadow.camera.right = 14;
    sun.shadow.camera.top = 14;
    sun.shadow.camera.bottom = -14;
    scene.add(sun);

    // Terreno
    const ground = new THREE.Mesh(new THREE.CircleGeometry(24, 48), mat(0x23301f));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);
    const plaza = box(17.5, 0.08, 14.5, 0x4a4238);
    plaza.position.set(0, 0.04, 0.2);
    scene.add(plaza);
    // Caminho até o portão
    const path = box(1.6, 0.1, 4, 0x5e5446);
    path.position.set(0, 0.05, 8.6);
    scene.add(path);

    // Torre da Masmorra ao fundo
    const tower = new THREE.Group();
    const tMat = 0x2a2238;
    [
      [2.4, 3.0, 6, 0],
      [1.8, 2.3, 5, 6],
      [1.2, 1.7, 4.5, 11],
      [0.6, 1.1, 4, 15.5],
    ].forEach(([top, bottom, h, y]) => {
      const part = cylinder(top, bottom, h, tMat, 8);
      part.position.y = y + h / 2;
      tower.add(part);
    });
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.6, 3, 8), mat(0x6b4fd8, { emissive: 0x6b4fd8, emissiveIntensity: 1.5 }));
    spire.position.y = 21;
    tower.add(spire);
    tower.position.set(0, 0, -17);
    scene.add(tower);

    // Árvores em volta
    for (let i = 0; i < 26; i += 1) {
      const angle = (i / 26) * Math.PI * 2 + (i % 3) * 0.1;
      const radius = 12 + (i % 4) * 1.6;
      const tree = new THREE.Group();
      const trunk = cylinder(0.12, 0.16, 0.8, 0x4a3420, 6);
      trunk.position.y = 0.4;
      const crown = new THREE.Mesh(new THREE.ConeGeometry(0.7 + (i % 3) * 0.15, 1.8, 7), mat(i % 2 ? 0x2f5a35 : 0x284c30));
      crown.position.y = 1.5;
      crown.castShadow = true;
      tree.add(trunk, crown);
      tree.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
      if (Math.abs(tree.position.x) < 2.5 && tree.position.z > 6) continue;
      if (Math.abs(tree.position.x) < 4 && tree.position.z < -12) continue;
      scene.add(tree);
    }

    // Salas
    const pickables: THREE.Object3D[] = [];
    const roomLabels = new Map<RoomId, HTMLElement>();
    (Object.keys(LAYOUT) as RoomId[]).forEach((id) => {
      const group = buildRoom(id, LAYOUT[id]);
      scene.add(group);
      group.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) pickables.push(child);
      });
      const element = document.createElement("button");
      element.type = "button";
      element.className = "lobby3d-plaque";
      element.addEventListener("click", (event) => {
        event.stopPropagation();
        callbacks.current.onOpenRoom(id);
      });
      const label = new CSS2DObject(element);
      label.position.set(LAYOUT[id].x, id === "gate" ? 3.1 : 1.3, LAYOUT[id].z - LAYOUT[id].d / 2 + 0.2);
      scene.add(label);
      roomLabels.set(id, element);
    });

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0, 0.4);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 7;
    controls.maxDistance = 60;
    controls.minPolarAngle = 0.05;
    controls.maxPolarAngle = 1.45;
    controls.screenSpacePanning = false;
    controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
    controls.rotateSpeed = 0.7;


    let flight: { from: THREE.Spherical; to: THREE.Spherical; start: number } | null = null;
    const flyTo = (polar: number, distance: number, azimuthDelta = 0) => {
      const offset = camera.position.clone().sub(controls.target);
      const from = new THREE.Spherical().setFromVector3(offset);
      const to = new THREE.Spherical(distance, polar, from.theta + azimuthDelta);
      flight = { from, to, start: performance.now() };
    };

    const walkers = new Map<string, Walker>();
    const fit = () => fitDistance(camera);
    engine.current = { scene, camera, controls, walkers, roomLabels, flyTo, fit };

    // Toque curto = selecionar; arrastar = girar/zoom.
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let down: { x: number; y: number; t: number } | null = null;
    const onDown = (event: PointerEvent) => {
      down = { x: event.clientX, y: event.clientY, t: performance.now() };
    };
    const onUp = (event: PointerEvent) => {
      if (!down) return;
      const moved = Math.hypot(event.clientX - down.x, event.clientY - down.y);
      const quick = performance.now() - down.t < 400;
      down = null;
      if (moved > 8 || !quick) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      const heroMeshes: THREE.Object3D[] = [];
      walkers.forEach((walker) => walker.group.traverse((child) => (child as THREE.Mesh).isMesh && heroMeshes.push(child)));
      const heroHit = raycaster.intersectObjects(heroMeshes, false)[0];
      if (heroHit?.object.userData.heroId) {
        callbacks.current.onHero(heroHit.object.userData.heroId);
        return;
      }
      const roomHit = raycaster.intersectObjects(pickables, false)[0];
      if (roomHit?.object.userData.roomId) callbacks.current.onOpenRoom(roomHit.object.userData.roomId);
      else callbacks.current.onDeselect?.();
    };
    renderer.domElement.addEventListener("pointerdown", onDown);
    renderer.domElement.addEventListener("pointerup", onUp);

    const resize = () => {
      const width = host.clientWidth;
      const height = host.clientHeight;
      renderer.setSize(width, height);
      labels.setSize(width, height);
      camera.aspect = width / Math.max(1, height);
      camera.updateProjectionMatrix();
    };
    resize();
    // Começa em vista 3D inclinada, enquadrando a guilda inteira.
    camera.position.setFromSpherical(new THREE.Spherical(fit() * VIEWS.iso.distance, VIEWS.iso.polar, 0)).add(controls.target);
    controls.maxDistance = fit() * 1.6;
    controls.update();
    const observer = new ResizeObserver(resize);
    observer.observe(host);

    const clock = new THREE.Clock();
    let frame = 0;
    let visible = true;
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(host);

    const tick = () => {
      frame = requestAnimationFrame(tick);
      if (!visible || document.hidden) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;

      if (flight) {
        const k = Math.min(1, (performance.now() - flight.start) / 550);
        const e = 1 - Math.pow(1 - k, 3);
        const s = new THREE.Spherical(
          THREE.MathUtils.lerp(flight.from.radius, flight.to.radius, e),
          THREE.MathUtils.lerp(flight.from.phi, flight.to.phi, e),
          THREE.MathUtils.lerp(flight.from.theta, flight.to.theta, e),
        );
        camera.position.setFromSpherical(s).add(controls.target);
        if (k >= 1) flight = null;
      }

      scene.traverse((child) => {
        if (child.userData.spin) child.rotation.z = t * 0.6;
        if (child.userData.float) child.position.y = 1.8 + Math.sin(t * 2 + child.position.x) * 0.12;
      });

      walkers.forEach((walker) => {
        const { group } = walker;
        const mood = walker.card;
        const still = reduceMotion || mood.location === "infirmary" || mood.activity === "resting";
        if (!still) {
          const now = performance.now();
          const toTarget = walker.target.clone().sub(group.position);
          toTarget.y = 0;
          const distance = toTarget.length();
          if (distance < 0.05) {
            if (now > walker.waitUntil) {
              walker.target = randomPointIn(walker.room);
              walker.waitUntil = now + 1200 + Math.random() * 3000;
            }
            group.children[0].position.y = 0.42;
          } else {
            const step = Math.min(distance, walker.speed * dt);
            group.position.add(toTarget.normalize().multiplyScalar(step));
            group.rotation.y = Math.atan2(toTarget.x, toTarget.z);
            const bob = Math.abs(Math.sin((t + walker.phase) * 9)) * 0.06;
            group.position.y = 0.2 + bob;
          }
          if (mood.activity === "training") group.position.y = 0.2 + Math.abs(Math.sin((t + walker.phase) * 5)) * 0.12;
        }
      });

      // Foco suave no prédio selecionado (o alvo da órbita desliza até ele).
      const selected = selectedRef.current;
      if (selected) {
        const layout = LAYOUT[selected];
        const goal = new THREE.Vector3(layout.x, 0, layout.z);
        const delta = goal.sub(controls.target).multiplyScalar(Math.min(1, dt * 6));
        controls.target.add(delta);
        camera.position.add(delta);
      }
      roomLabels.forEach((element, id) => element.classList.toggle("is-selected", id === selected));

      controls.update();
      renderer.render(scene, camera);
      labels.render(scene, camera);

      const menuEl = menuRef.current;
      if (menuEl && selected) {
        const layout = LAYOUT[selected];
        const anchor = new THREE.Vector3(layout.x, selected === "gate" ? 3.4 : 2.2, layout.z).project(camera);
        const width = host.clientWidth;
        const height = host.clientHeight;
        const x = Math.max(110, Math.min(width - 110, (anchor.x * 0.5 + 0.5) * width));
        const y = Math.max(70, Math.min(height - 150, (-anchor.y * 0.5 + 0.5) * height));
        menuEl.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
      }
    };
    tick();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      io.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onDown);
      renderer.domElement.removeEventListener("pointerup", onUp);
      controls.dispose();
      scene.traverse((child) => {
        const mesh = child as THREE.Mesh;
        if (mesh.isMesh) {
          mesh.geometry.dispose();
          (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach((material) => material.dispose());
        }
      });
      renderer.dispose();
      host.innerHTML = "";
      engine.current = null;
    };
  }, []);

  // Sincroniza placas e heróis com o estado do jogo.
  useEffect(() => {
    const current = engine.current;
    if (!current) return;
    const { scene, walkers, roomLabels } = current;

    (Object.keys(rooms) as RoomId[]).forEach((id) => {
      const element = roomLabels.get(id);
      if (!element) return;
      const room = rooms[id];
      element.innerHTML = "";
      element.append(roomLabelText(room));
      if (room.alert) {
        const badge = document.createElement("b");
        badge.textContent = room.alert;
        element.append(badge);
      }
    });

    const present = new Set<string>();
    (Object.keys(rooms) as RoomId[]).forEach((roomId) => {
      rooms[roomId].heroes
        .filter((card) => !card.onExpedition)
        .forEach((card) => {
          present.add(card.heroId);
          const existing = walkers.get(card.heroId);
          if (existing) {
            existing.card = card;
            if (existing.room !== roomId) {
              existing.room = roomId;
              existing.target = randomPointIn(roomId);
            }
            existing.label.element.textContent = `${card.heroId === viceMasterId ? "♛ " : ""}${card.heroName.split(" ")[0]}${moodTag(card)}`;
            return;
          }
          const group = buildHero(card);
          const start = randomPointIn(roomId);
          group.position.copy(start);
          scene.add(group);
          const element = document.createElement("span");
          element.className = "lobby3d-name";
          element.textContent = `${card.heroId === viceMasterId ? "♛ " : ""}${card.heroName.split(" ")[0]}${moodTag(card)}`;
          const label = new CSS2DObject(element);
          label.position.set(0, 1.05, 0);
          group.add(label);
          walkers.set(card.heroId, {
            card,
            group,
            label,
            room: roomId,
            target: randomPointIn(roomId),
            waitUntil: performance.now() + Math.random() * 2000,
            speed: card.injured || card.lowHp ? 0.35 : 0.7 + (hash(card.heroId) % 5) * 0.06,
            phase: (hash(card.heroId) % 100) / 10,
          });
        });
    });

    walkers.forEach((walker, id) => {
      if (present.has(id)) return;
      walker.group.remove(walker.label);
      walker.label.element.remove();
      scene.remove(walker.group);
      walkers.delete(id);
    });
  }, [rooms, viceMasterId]);

  if (failed) return null;

  return (
    <div className={`lobby3d${compact ? " lobby3d-hub" : ""}${selectedRoom ? " has-selection" : ""}`}>
      <div className="lobby3d-canvas" ref={hostRef} />
      <div className="lobby3d-controls" role="group" aria-label="Câmera">
        <button onClick={() => engine.current && engine.current.flyTo(VIEWS.top.polar, engine.current.fit() * VIEWS.top.distance)} type="button">
          Topo
        </button>
        <button onClick={() => engine.current && engine.current.flyTo(VIEWS.iso.polar, engine.current.fit() * VIEWS.iso.distance)} type="button">
          3D
        </button>
        <button onClick={() => engine.current && engine.current.flyTo(VIEWS.side.polar, engine.current.fit() * VIEWS.side.distance)} type="button">
          Lateral
        </button>
        <button aria-label="Girar 90 graus" onClick={() => {
          const cam = engine.current;
          if (!cam) return;
          const s = new THREE.Spherical().setFromVector3(cam.camera.position.clone().sub(cam.controls.target));
          cam.flyTo(s.phi, s.radius, Math.PI / 2);
        }} type="button">
          ⟳
        </button>
      </div>
      {selectedRoom && menu ? (
        <div className="bmenu-anchor" ref={menuRef}>
          {menu}
        </div>
      ) : null}
      {compact ? null : <p className="lobby3d-hint">1 dedo gira e inclina · 2 dedos dão zoom e movem · toque numa sala ou herói</p>}
    </div>
  );
}

export function supportsWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}
