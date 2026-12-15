// "Zumik kosmosda" — 3D versiya (three.js). Zumik o'z kemasida (shisha kabina ichida) o'tiradi.
// Barmoq bilan surasiz — kema o'zi otadi. Dushmanlar:
//   • raketa — tez, Zumikka qarab buriladi;
//   • qiruvchi samolyot — sizga qarata qizil o'q otadi;
//   • bombardimonchi — Zumik turgan joyga bomba tashlaydi (yerda qizil doira — qochib qoling!);
//   • ona kema (boss) — har ~50 soniyada, ko'p jon, o'q yelpig'ichi va raketalar.
// Bombardimonchidan bonus tushadi: ikki barobar o'q, qalqon, yurak.
// Hamma modellar shu yerda koddan yasaladi (tashqi fayl yo'q) — internet bo'lmasa ham ishlaydi.
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Heart, Shield, Zap } from 'lucide-react';
import { T } from '../utils/T';

const LIVES = 3;
const MAX_LIVES = 5;
const FIRE = 0.17;
const LASER_V = 48;
const SPAWN_Z = -64;
const BOSS_EVERY = 35;

const { Vector2, Vector3 } = THREE;

/* ------------------------------------------------------------------ */
/*  Yordamchilar: geometriya va materiallar                            */
/* ------------------------------------------------------------------ */
// Aylanma jism (fyuzelyaj): profil [radius, uzunlik]; burni -z (oldinga) qaraydi
function lathe(points, seg = 28) {
  const g = new THREE.LatheGeometry(points.map(([r, y]) => new Vector2(r, y)), seg);
  g.rotateX(-Math.PI / 2);
  return g;
}
// Qanot: tekis shakl [x, oldinga] nuqtalari, qalinligi bilan, gorizontal yotadi
function wing(pts, thick = 0.07) {
  const s = new THREE.Shape();
  s.moveTo(pts[0][0], pts[0][1]);
  pts.slice(1).forEach(([x, y]) => s.lineTo(x, y));
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.03, bevelSegments: 2, curveSegments: 4 });
  g.translate(0, 0, -thick / 2);
  g.rotateX(-Math.PI / 2);
  return g;
}
const mirror = (pts) => pts.map(([x, y]) => [-x, y]);

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.22, 'rgba(255,255,255,0.75)');
  gr.addColorStop(0.55, 'rgba(255,255,255,0.18)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Sayyora yuzasi — tasodifiy bulut/okean chiziqlari
function planetTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  const base = g.createLinearGradient(0, 0, 0, 256);
  base.addColorStop(0, '#1d4fb8');
  base.addColorStop(0.5, '#2a7be0');
  base.addColorStop(1, '#103a8c');
  g.fillStyle = base;
  g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 60; i += 1) {
    g.fillStyle = `rgba(${Math.random() < 0.5 ? '60,170,110' : '230,240,255'},${0.15 + Math.random() * 0.35})`;
    g.beginPath();
    g.ellipse(Math.random() * 512, Math.random() * 256, 20 + Math.random() * 80, 4 + Math.random() * 16, 0, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeMaterials() {
  const std = (color, metalness, roughness, extra = {}) => new THREE.MeshStandardMaterial({ color, metalness, roughness, ...extra });
  const basic = (color, extra = {}) => new THREE.MeshBasicMaterial({ color, ...extra });
  const add = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });
  return {
    hull: std(0xeef3fb, 0.55, 0.26),
    brand: std(0x1667ff, 0.7, 0.24),
    brandDark: std(0x0b3a9e, 0.75, 0.3),
    dark: std(0x1a2030, 0.65, 0.38),
    glass: new THREE.MeshPhysicalMaterial({ color: 0xbfe6ff, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.26, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.6, depthWrite: false }),
    zumik: std(0x29b6ff, 0.35, 0.28, { emissive: 0x0a3a80, emissiveIntensity: 0.25 }),
    visor: std(0x070c1c, 0.3, 0.08),
    eye: basic(0x7ff3ff),
    beacon: basic(0xffd166),
    cyan: basic(0x9ff6ff),
    flameCyan: add(0x4fd8ff, 0.75),
    flameOrange: add(0xff8a2a, 0.8),
    flameRed: add(0xff3355, 0.75),
    eDark: std(0x2a2f3a, 0.75, 0.3),
    eRed: std(0xc8283a, 0.5, 0.33),
    eGlass: std(0x330a12, 0.3, 0.1, { emissive: 0xff2244, emissiveIntensity: 0.55 }),
    olive: std(0x56604a, 0.45, 0.5),
    grey: std(0x6b7280, 0.6, 0.4),
    missile: std(0xe7ebf2, 0.6, 0.3),
    red: std(0xd7263d, 0.4, 0.35),
    boss: std(0x262b36, 0.8, 0.28),
    bossGlass: std(0x400812, 0.2, 0.05, { emissive: 0xff2a4a, emissiveIntensity: 0.9 }),
    light: basic(0xffe08a),
    laser: basic(0xc9fbff),
    bolt: basic(0xff4767),
    bomb: std(0x1d2230, 0.6, 0.35),
    ring: add(0xff3355, 0.85),
    ringFill: add(0xff3355, 0.18),
    shield: new THREE.MeshPhysicalMaterial({ color: 0x6dffb0, transparent: true, opacity: 0.22, roughness: 0, metalness: 0, emissive: 0x1aff8a, emissiveIntensity: 0.35, depthWrite: false, side: THREE.DoubleSide }),
    pDouble: std(0x00d4ff, 0.3, 0.2, { emissive: 0x00a8ff, emissiveIntensity: 0.9 }),
    pShield: std(0x2bff8a, 0.3, 0.2, { emissive: 0x18d870, emissiveIntensity: 0.9 }),
    pHeart: std(0xff4d6d, 0.3, 0.2, { emissive: 0xff2050, emissiveIntensity: 0.9 }),
  };
}

function sprite(tex, color, sx, sy = sx, opacity = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.scale.set(sx, sy, 1);
  return s;
}

/* ------------------------------------------------------------------ */
/*  Modellar                                                           */
/* ------------------------------------------------------------------ */
function buildZumik(M, glow) {
  const z = new THREE.Group();
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 28, 20), M.zumik);
  head.scale.set(1.1, 0.95, 1);
  z.add(head);
  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.16, 28, 18), M.visor);
  visor.scale.set(1, 0.72, 0.55);
  visor.position.set(0, 0, 0.12);
  z.add(visor);
  const eyes = [];
  [-0.062, 0.062].forEach((x) => {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.034, 14, 10), M.eye);
    e.scale.set(1, 1.3, 0.6);
    e.position.set(x, 0.018, 0.205);
    z.add(e);
    eyes.push(e);
  });
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.009, 6, 14, Math.PI), M.eye);
  mouth.position.set(0, -0.045, 0.2);
  mouth.rotation.z = Math.PI;
  z.add(mouth);
  [-1, 1].forEach((s) => {
    const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.05, 16), M.brand);
    ear.rotation.z = Math.PI / 2;
    ear.position.set(s * 0.225, 0, 0);
    z.add(ear);
  });
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.12, 6), M.cyan);
  ant.position.set(0, 0.24, 0);
  z.add(ant);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 8), M.beacon);
  beacon.position.set(0, 0.31, 0);
  z.add(beacon);
  const bGlow = sprite(glow, 0xffd166, 0.22);
  bGlow.position.copy(beacon.position);
  z.add(bGlow);
  // Kameraga (o'yinchiga) qarab, biroz yuqoriga — "salom" deydi
  z.rotation.x = -0.6;
  z.userData = { eyes, mouth, bGlow };
  return z;
}

function buildPlayer(M, glow) {
  const ship = new THREE.Group();
  const body = new THREE.Group();
  ship.add(body);
  body.add(new THREE.Mesh(lathe([[0, -1.5], [0.3, -1.45], [0.42, -1.0], [0.46, -0.2], [0.4, 0.6], [0.24, 1.2], [0.09, 1.55], [0, 1.62]]), M.hull));
  const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.445, 0.035, 8, 32), M.brand);
  stripe.position.z = 0.15;
  body.add(stripe);
  const nose = new THREE.Mesh(lathe([[0.2, 1.22], [0.13, 1.42], [0.05, 1.58], [0, 1.64]]), M.brand);
  body.add(nose);
  const wR = [[0.3, 0.35], [1.9, -0.5], [2.02, -0.88], [0.3, -0.98]];
  body.add(new THREE.Mesh(wing(wR), M.brand));
  body.add(new THREE.Mesh(wing(mirror(wR)), M.brand));
  // qanot uchidagi chiroqlar
  [[2.0, 0xff4d6d], [-2.0, 0x4dff9a]].forEach(([x, c]) => {
    const l = sprite(glow, c, 0.5);
    l.position.set(x, 0.05, 0.75);
    body.add(l);
  });
  // qanot ostidagi qurollar
  [-1.15, 1.15].forEach((x) => {
    const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.9, 10), M.dark);
    gun.rotation.x = Math.PI / 2;
    gun.position.set(x, -0.06, -0.25);
    body.add(gun);
  });
  // dvigatellar + olov
  const flames = [];
  [-0.72, 0.72].forEach((x) => {
    const nac = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 1.3, 18), M.dark);
    nac.rotation.x = Math.PI / 2;
    nac.position.set(x, -0.02, 0.6);
    body.add(nac);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.03, 8, 20), M.brand);
    rim.position.set(x, -0.02, 1.25);
    body.add(rim);
    const cone = new THREE.ConeGeometry(0.17, 1, 14, 1, true);
    cone.rotateX(Math.PI / 2);
    cone.translate(0, 0, 0.5);
    const flame = new THREE.Mesh(cone, M.flameCyan);
    flame.position.set(x, -0.02, 1.25);
    body.add(flame);
    const fg = sprite(glow, 0x55ddff, 1.1);
    fg.position.set(x, -0.02, 1.35);
    body.add(fg);
    flames.push(flame);
  });
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.55, 0.7), M.brand);
  fin.position.set(0, 0.32, 1.05);
  fin.rotation.x = -0.45;
  body.add(fin);
  // kabina: o'rindiq + Zumik + shisha
  const seat = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.dark);
  seat.scale.set(0.95, 0.4, 1.35);
  seat.position.set(0, 0.12, -0.42);
  body.add(seat);
  const zumik = buildZumik(M, glow);
  zumik.position.set(0, 0.42, -0.42);
  zumik.scale.setScalar(1.45);
  body.add(zumik);
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.36, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), M.glass);
  canopy.scale.set(1.2, 1.25, 1.6);
  canopy.position.set(0, 0.2, -0.42);
  canopy.renderOrder = 2;
  body.add(canopy);
  const shield = new THREE.Mesh(new THREE.SphereGeometry(2.1, 32, 20), M.shield);
  shield.scale.set(1, 0.55, 1);
  shield.visible = false;
  ship.add(shield);
  ship.scale.setScalar(1.05);
  ship.userData = { body, flames, zumik, shield };
  return ship;
}

function buildFighter(M, glow) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(lathe([[0, -1.2], [0.28, -1.1], [0.36, -0.4], [0.33, 0.5], [0.16, 1.1], [0, 1.32]]), M.eDark));
  const wR = [[0.25, -0.55], [1.65, 0.15], [1.72, -0.12], [0.25, -1.0]];
  g.add(new THREE.Mesh(wing(wR), M.eRed));
  g.add(new THREE.Mesh(wing(mirror(wR)), M.eRed));
  const tR = [[0.15, -0.85], [0.7, -1.2], [0.7, -1.35], [0.15, -1.3]];
  g.add(new THREE.Mesh(wing(tR, 0.05), M.eRed));
  g.add(new THREE.Mesh(wing(mirror(tR), 0.05), M.eRed));
  const can = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.eGlass);
  can.scale.set(1, 0.9, 1.8);
  can.position.set(0, 0.18, 0.25);
  g.add(can);
  [-0.55, 0.55].forEach((x) => {
    const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.8, 8), M.dark);
    gun.rotation.x = Math.PI / 2;
    gun.position.set(x, -0.05, 0.55);
    g.add(gun);
  });
  const eg = sprite(glow, 0xff4466, 1.2);
  eg.position.set(0, 0, -1.3);
  g.add(eg);
  g.rotation.y = Math.PI; // burni o'yinchiga (+z) qaraydi
  const wrap = new THREE.Group();
  wrap.add(g);
  wrap.scale.setScalar(1.05);
  return wrap;
}

function buildBomber(M, glow) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(lathe([[0, -2.2], [0.45, -2.0], [0.68, -1.0], [0.72, 0.9], [0.52, 1.8], [0.2, 2.15], [0, 2.25]]), M.olive));
  const wR = [[0.5, 0.65], [3.4, 0.2], [3.45, -0.45], [0.5, -0.75]];
  g.add(new THREE.Mesh(wing(wR, 0.12), M.grey));
  g.add(new THREE.Mesh(wing(mirror(wR), 0.12), M.grey));
  const tR = [[0.3, -1.6], [1.3, -1.9], [1.3, -2.15], [0.3, -2.1]];
  g.add(new THREE.Mesh(wing(tR, 0.07), M.grey));
  g.add(new THREE.Mesh(wing(mirror(tR), 0.07), M.grey));
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 0.9), M.olive);
  fin.position.set(0, 0.5, 1.8);
  fin.rotation.x = 0.35;
  g.add(fin);
  [-2.3, -1.3, 1.3, 2.3].forEach((x) => {
    const n = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 1.1, 14), M.dark);
    n.rotation.x = Math.PI / 2;
    n.position.set(x, -0.12, -0.1);
    g.add(n);
    const prop = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.025, 6, 18), M.grey);
    prop.position.set(x, -0.12, -0.68);
    g.add(prop);
    const fg = sprite(glow, 0xff9a3a, 0.8);
    fg.position.set(x, -0.12, 0.55);
    g.add(fg);
  });
  const can = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.eGlass);
  can.scale.set(1, 0.7, 1.6);
  can.position.set(0, 0.42, -1.3);
  g.add(can);
  g.rotation.y = Math.PI;
  const wrap = new THREE.Group();
  wrap.add(g);
  wrap.scale.setScalar(0.95);
  return wrap;
}

function buildMissile(M, glow) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 1.1, 6, 14), M.missile);
  body.rotation.x = Math.PI / 2;
  g.add(body);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.155, 0.4, 14), M.red);
  nose.rotation.x = Math.PI / 2; // uchi +z (o'yinchiga)
  nose.position.z = 0.75;
  g.add(nose);
  for (let i = 0; i < 4; i += 1) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.34, 0.3), M.red);
    f.position.set(Math.cos((i * Math.PI) / 2) * 0.17, Math.sin((i * Math.PI) / 2) * 0.17, -0.55);
    f.rotation.z = (i * Math.PI) / 2;
    g.add(f);
  }
  const cone = new THREE.ConeGeometry(0.13, 1, 10, 1, true);
  cone.rotateX(-Math.PI / 2);
  cone.translate(0, 0, -0.5);
  const flame = new THREE.Mesh(cone, M.flameOrange);
  flame.position.z = -0.7;
  g.add(flame);
  const fg = sprite(glow, 0xffa040, 1.1);
  fg.position.z = -0.8;
  g.add(fg);
  flame.name = 'flame';
  return g;
}

function buildBoss(M, glow) {
  const g = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.LatheGeometry([[0, -0.7], [2.4, -0.55], [4.2, -0.12], [4.35, 0.08], [2.9, 0.5], [1.3, 0.9], [0, 1.0]].map(([r, y]) => new Vector2(r, y)), 48), M.boss);
  g.add(disc);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.35, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), M.bossGlass);
  dome.position.y = 0.8;
  dome.scale.y = 0.75;
  g.add(dome);
  const ring = new THREE.Group();
  for (let i = 0; i < 16; i += 1) {
    const a = (i / 16) * Math.PI * 2;
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), M.light);
    l.position.set(Math.cos(a) * 3.6, 0.2, Math.sin(a) * 3.6);
    ring.add(l);
    if (i % 2 === 0) {
      const s = sprite(glow, 0xffc060, 0.7);
      s.position.copy(l.position);
      ring.add(s);
    }
  }
  g.add(ring);
  [-1.6, 0, 1.6].forEach((x) => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.6, 10), M.dark);
    c.rotation.x = Math.PI / 2;
    c.position.set(x, -0.2, 3.3);
    g.add(c);
  });
  const core = sprite(glow, 0xff2a4a, 3.4, 3.4, 0.6);
  core.position.y = 1.1;
  g.add(core);
  ring.name = 'ring';
  return g;
}

function buildBomb(M) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.5, 6, 14), M.bomb);
  body.rotation.x = Math.PI / 2;
  g.add(body);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.04, 6, 18), M.red);
  g.add(band);
  for (let i = 0; i < 4; i += 1) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.42, 0.32), M.bomb);
    f.position.set(Math.cos((i * Math.PI) / 2 + 0.78) * 0.2, Math.sin((i * Math.PI) / 2 + 0.78) * 0.2, -0.5);
    f.rotation.z = (i * Math.PI) / 2 + 0.78;
    g.add(f);
  }
  return g;
}

function buildPowerup(kind, M, glow) {
  const g = new THREE.Group();
  const mat = kind === 'double' ? M.pDouble : kind === 'shield' ? M.pShield : M.pHeart;
  const color = kind === 'double' ? 0x33ccff : kind === 'shield' ? 0x33ff99 : 0xff4d6d;
  let core;
  if (kind === 'heart') {
    const s = new THREE.Shape();
    s.moveTo(0, -0.45);
    s.bezierCurveTo(-0.9, 0.1, -0.45, 0.75, 0, 0.3);
    s.bezierCurveTo(0.45, 0.75, 0.9, 0.1, 0, -0.45);
    core = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 3 }), mat);
    core.geometry.center();
  } else if (kind === 'shield') {
    core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 0), mat);
  } else {
    core = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), mat);
  }
  g.add(core);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.04, 8, 32), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }));
  ring.rotation.x = Math.PI / 2;
  g.add(ring);
  g.add(sprite(glow, color, 2.2, 2.2, 0.55));
  g.userData.core = core;
  return g;
}

const ENEMY = {
  missile: { r: 0.7, hp: 1, pts: 1 },
  fighter: { r: 1.45, hp: 2, pts: 3 },
  bomber: { r: 2.6, hp: 6, pts: 8 },
  boss: { r: 4.2, hp: 70, pts: 60 },
};

/* ------------------------------------------------------------------ */
/*  O'yin komponenti                                                   */
/* ------------------------------------------------------------------ */
export default function SpaceGame3D({ onEnd, onFail }) {
  const hostRef = useRef(null);
  const [hud, setHud] = useState({ score: 0, lives: LIVES, shield: false, double: 0, boss: null, wave: 1, banner: '' });
  const [hit, setHit] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      onFail?.();
      return undefined;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.className = 'og3d-canvas';
    host.prepend(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x03050f);
    scene.fog = new THREE.Fog(0x03050f, 60, 190);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 400);
    camera.position.set(0, 19, 12.5);
    const camTarget = new Vector3(0, 0, -13);
    camera.lookAt(camTarget);

    scene.add(new THREE.HemisphereLight(0xa8ccff, 0x10121e, 0.7));
    const sun = new THREE.DirectionalLight(0xfff2dd, 2.2);
    sun.position.set(12, 30, 8);
    scene.add(sun);
    const rim = new THREE.DirectionalLight(0x4f8bff, 1.4);
    rim.position.set(-14, 6, -30);
    scene.add(rim);

    const M = makeMaterials();
    const glow = glowTexture();

    // --- Fon: yulduzlar oqimi, sayyora, tumanlik ---
    const STAR_N = 1400;
    const starPos = new Float32Array(STAR_N * 3);
    for (let i = 0; i < STAR_N; i += 1) {
      starPos[i * 3] = (Math.random() - 0.5) * 170;
      starPos[i * 3 + 1] = -8 - Math.random() * 60;
      starPos[i * 3 + 2] = -200 + Math.random() * 240;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xdfeaff, size: 0.35, map: glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    scene.add(stars);
    const planetTex = planetTexture();
    const planet = new THREE.Mesh(new THREE.SphereGeometry(34, 48, 32), new THREE.MeshStandardMaterial({ map: planetTex, roughness: 0.8, metalness: 0 }));
    planet.position.set(-62, -78, -175);
    scene.add(planet);
    const atmo = sprite(glow, 0x3f8cff, 100, 100, 0.5);
    atmo.position.copy(planet.position);
    scene.add(atmo);
    [[-40, -70, -120, 0x6a3cff, 120], [30, -80, -40, 0x1f6bff, 100]].forEach(([x, y, z, c, s]) => {
      const n = sprite(glow, c, s, s * 0.6, 0.22);
      n.position.set(x, y, z);
      scene.add(n);
    });

    // --- O'yinchi ---
    const player = buildPlayer(M, glow);
    scene.add(player);

    // Andozalar: har bir dushman shulardan klonlanadi (geometriya/material umumiy)
    const tpl = {
      fighter: buildFighter(M, glow),
      bomber: buildBomber(M, glow),
      missile: buildMissile(M, glow),
      boss: buildBoss(M, glow),
      bomb: buildBomb(M),
    };
    const laserGeo = new THREE.CapsuleGeometry(0.07, 1.1, 4, 8);
    laserGeo.rotateX(Math.PI / 2);
    const boltGeo = new THREE.SphereGeometry(0.2, 12, 8);
    const ringGeo = new THREE.RingGeometry(1.75, 2.05, 48);
    ringGeo.rotateX(-Math.PI / 2);
    const ringFillGeo = new THREE.CircleGeometry(1.75, 48);
    ringFillGeo.rotateX(-Math.PI / 2);

    const s = {
      t: 0, score: 0, lives: LIVES, over: false, paused: false,
      x: 0, z: 0, tx: 0, tz: 0, vx: 0, limitX: 6, keys: { l: false, r: false, u: false, d: false },
      fire: 0, spawn: 1.2, invul: 0, shield: false, double: 0,
      enemies: [], lasers: [], bolts: [], bombs: [], booms: [], powerups: [],
      nextBoss: BOSS_EVERY, boss: null, shake: 0, mood: 'happy', moodT: 0, wave: 1, bannerT: 0, banner: '',
    };

    const lastHud = { v: '' };
    const pushHud = () => {
      const h = {
        score: s.score, lives: s.lives, shield: s.shield, double: Math.ceil(s.double),
        boss: s.boss ? Math.max(0, s.boss.hp / s.boss.maxHp) : null, wave: s.wave, banner: s.bannerT > 0 ? s.banner : '',
      };
      const k = JSON.stringify(h);
      if (k !== lastHud.v) { lastHud.v = k; setHud(h); }
    };
    const setMood = (m, d = 0.6) => { s.mood = m; s.moodT = d; };
    const showBanner = (text) => { s.banner = text; s.bannerT = 2.2; };

    // --- Effektlar ---
    const explode = (pos, size = 1, color = 0xffa040) => {
      const n = Math.round(26 + size * 18);
      const p = new Float32Array(n * 3);
      const v = new Float32Array(n * 3);
      for (let i = 0; i < n; i += 1) {
        p[i * 3] = pos.x; p[i * 3 + 1] = pos.y; p[i * 3 + 2] = pos.z;
        const a = Math.random() * Math.PI * 2;
        const b = Math.random() * Math.PI - Math.PI / 2;
        const sp = (4 + Math.random() * 9) * size;
        v[i * 3] = Math.cos(a) * Math.cos(b) * sp;
        v[i * 3 + 1] = Math.sin(b) * sp * 0.6 + 2;
        v[i * 3 + 2] = Math.sin(a) * Math.cos(b) * sp;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
      const mat = new THREE.PointsMaterial({ color, size: 0.55 * size + 0.3, map: glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
      const pts = new THREE.Points(geo, mat);
      scene.add(pts);
      const flash = sprite(glow, 0xfff0c0, 1, 1, 1);
      flash.position.copy(pos);
      scene.add(flash);
      const smoke = sprite(glow, color, 1, 1, 0.8);
      smoke.position.copy(pos);
      scene.add(smoke);
      s.booms.push({ pts, v, flash, smoke, t: 0, life: 0.85, size });
      s.shake = Math.max(s.shake, 0.25 * size);
    };

    const removeObj = (o) => { scene.remove(o); };

    // --- Yaratish ---
    const spawnEnemy = (kind, x) => {
      const def = ENEMY[kind];
      const obj = tpl[kind].clone();
      const lim = s.limitX;
      const ex = x ?? (Math.random() * 2 - 1) * (lim - def.r * 0.6);
      obj.position.set(ex, 0, kind === 'boss' ? SPAWN_Z - 10 : SPAWN_Z);
      scene.add(obj);
      const lvl = s.wave;
      const hp = kind === 'boss' ? def.hp + (lvl - 1) * 25 : def.hp + (kind === 'bomber' ? lvl : kind === 'fighter' ? Math.floor(lvl / 3) : 0);
      const e = {
        kind, obj, hp, maxHp: hp, r: def.r, pts: def.pts, flash: 0, t: 0,
        v: kind === 'missile' ? 22 + lvl * 2.2 : kind === 'fighter' ? 7.5 + lvl * 0.7 : kind === 'bomber' ? 4.8 + lvl * 0.35 : 5,
        phase: Math.random() * Math.PI * 2, baseX: ex,
        cd: kind === 'fighter' ? 0.6 + Math.random() * 0.6 : kind === 'bomber' ? 1.2 : kind === 'boss' ? 1.5 : 0,
      };
      e.flameObj = obj.getObjectByName('flame');
      e.ringObj = obj.getObjectByName('ring');
      if (kind === 'boss') { s.boss = e; showBanner(T('Ona kema keldi!')); }
      s.enemies.push(e);
    };

    const fireBolt = (from, dir, speed = 17) => {
      const m = new THREE.Mesh(boltGeo, M.bolt);
      m.position.copy(from);
      const gl = sprite(glow, 0xff3355, 1.3);
      m.add(gl);
      scene.add(m);
      s.bolts.push({ m, v: dir.clone().setY(0).normalize().multiplyScalar(speed) });
    };

    const dropBomb = (from) => {
      const target = new Vector3(s.x + (Math.random() - 0.5) * 1.2, 0, s.z);
      const bomb = tpl.bomb.clone();
      bomb.position.copy(from);
      scene.add(bomb);
      const ring = new THREE.Mesh(ringGeo, M.ring);
      ring.position.copy(target).setY(0.05);
      const fill = new THREE.Mesh(ringFillGeo, M.ringFill);
      fill.position.copy(ring.position);
      scene.add(ring, fill);
      s.bombs.push({ bomb, ring, fill, from: from.clone(), to: target, t: 0, dur: Math.max(0.9, 1.6 - s.wave * 0.1) });
    };

    const spawnPowerup = (pos) => {
      const r = Math.random();
      const kind = s.lives < MAX_LIVES && r < 0.3 ? 'heart' : r < 0.65 ? 'double' : 'shield';
      const o = buildPowerup(kind, M, glow);
      o.position.copy(pos).setY(0.4);
      scene.add(o);
      s.powerups.push({ o, kind });
    };

    const damagePlayer = () => {
      if (s.invul > 0 || s.over) return;
      if (s.shield) {
        s.shield = false;
        s.invul = 0.8;
        explode(player.position.clone(), 0.6, 0x44ff99);
        return;
      }
      s.lives -= 1;
      s.invul = 1.1;
      s.shake = 0.6;
      setMood('sad', 1);
      explode(player.position.clone(), 0.9, 0xff5060);
      setHit(true);
      setTimeout(() => setHit(false), 320);
      navigator.vibrate?.(90);
      if (s.lives <= 0) {
        s.over = true;
        explode(player.position.clone(), 2.2, 0xff8a2a);
        player.visible = false;
        setTimeout(() => onEnd(s.score), 1100);
      }
    };

    // --- O'lcham ---
    const ray = new THREE.Raycaster();
    const ground = new THREE.Plane(new Vector3(0, 1, 0), 0);
    const tmp = new Vector3();
    const ndcToGround = (nx, ny) => {
      ray.setFromCamera(new Vector2(nx, ny), camera);
      return ray.ray.intersectPlane(ground, tmp) ? tmp.clone() : null;
    };
    const resize = () => {
      const w = host.clientWidth || 1;
      const h = host.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // Tor ekranda maydon kengroq ko'rinsin
      camera.fov = w / h < 0.62 ? 58 : 50;
      camera.updateProjectionMatrix();
      const p = new Vector3(0, 0, 0).project(camera);
      const edge = ndcToGround(0.94, p.y);
      s.limitX = edge ? Math.max(2.5, Math.abs(edge.x) - 2.3) : 5;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    // --- Boshqaruv: barmoq qayerda bo'lsa kema o'sha yerga uchadi ---
    const onPointer = (e) => {
      if (e.type === 'pointermove' && !(e.buttons || e.pointerType === 'touch')) return;
      const r = renderer.domElement.getBoundingClientRect();
      const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
      const ny = -((e.clientY - r.top) / r.height) * 2 + 1;
      // barmoq kemani yopmasin: nishon barmoqdan biroz yuqorida
      const g = ndcToGround(nx, ny + 0.12);
      if (g) { s.tx = g.x; s.tz = g.z; }
    };
    const el = renderer.domElement;
    el.addEventListener('pointerdown', onPointer);
    el.addEventListener('pointermove', onPointer);
    const key = (down) => (e) => {
      if (e.key === 'ArrowLeft') s.keys.l = down;
      if (e.key === 'ArrowRight') s.keys.r = down;
      if (e.key === 'ArrowUp') s.keys.u = down;
      if (e.key === 'ArrowDown') s.keys.d = down;
    };
    const kd = key(true);
    const ku = key(false);
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    const onVis = () => { s.paused = document.hidden; };
    document.addEventListener('visibilitychange', onVis);

    /* ------------------------------ Sikl ------------------------------ */
    let raf = 0;
    let last = performance.now();
    const pz = new Vector3();
    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (s.paused) return;
      s.t += dt;

      // To'lqin (qiyinlik) — har 25 soniyada oshadi
      const wave = 1 + Math.floor(s.t / 18);
      if (wave !== s.wave) { s.wave = wave; showBanner(T('{{n}}-to‘lqin', { n: wave })); }
      s.bannerT -= dt;

      // --- O'yinchi harakati ---
      if (!s.over) {
        if (s.keys.l) s.tx -= 14 * dt;
        if (s.keys.r) s.tx += 14 * dt;
        if (s.keys.u) s.tz -= 10 * dt;
        if (s.keys.d) s.tz += 10 * dt;
        s.tx = Math.max(-s.limitX, Math.min(s.limitX, s.tx));
        s.tz = Math.max(-9, Math.min(1.5, s.tz));
        const px = s.x;
        s.x += (s.tx - s.x) * Math.min(1, dt * 9);
        s.z += (s.tz - s.z) * Math.min(1, dt * 7);
        s.vx = (s.x - px) / Math.max(dt, 1e-3);
      }
      player.position.set(s.x, 0.35 + Math.sin(s.t * 2.2) * 0.08, s.z);
      const { body, flames, zumik, shield } = player.userData;
      body.rotation.z += (-Math.max(-0.75, Math.min(0.75, s.vx * 0.06)) - body.rotation.z) * Math.min(1, dt * 8);
      body.rotation.x = Math.sin(s.t * 1.7) * 0.03;
      flames.forEach((f, i) => { f.scale.set(1, 1, 0.75 + Math.sin(s.t * 40 + i * 2) * 0.18 + Math.random() * 0.15); });
      player.visible = s.over ? false : !(s.invul > 0 && Math.floor(s.t * 14) % 2 === 0);
      shield.visible = s.shield;
      if (s.shield) shield.rotation.y += dt * 1.5;
      s.invul = Math.max(0, s.invul - dt);
      s.double = Math.max(0, s.double - dt);

      // Zumik kayfiyati: ko'zlar rangi/shakli
      s.moodT -= dt;
      if (s.moodT <= 0 && s.mood !== 'happy') s.mood = 'happy';
      const zu = zumik.userData;
      const eyeColor = s.mood === 'sad' ? 0xff5a6a : s.mood === 'love' ? 0xff6fb5 : 0x7ff3ff;
      M.eye.color.setHex(eyeColor);
      zu.eyes.forEach((e) => { e.scale.y = s.mood === 'sad' ? 0.45 : s.mood === 'love' ? 1.5 : 1.3 * (Math.sin(s.t * 3) > 0.97 ? 0.15 : 1); });
      zu.mouth.rotation.z = s.mood === 'sad' ? 0 : Math.PI;
      zu.mouth.position.y = s.mood === 'sad' ? -0.075 : -0.045;
      zu.bGlow.material.opacity = 0.5 + Math.sin(s.t * 6) * 0.5;
      zumik.rotation.y = Math.sin(s.t * 1.3) * 0.25;

      // --- Otish ---
      s.fire -= dt;
      if (!s.over && s.fire <= 0) {
        s.fire = FIRE;
        const guns = s.double > 0 ? [[-1.05, -0.06], [1.05, -0.06], [-0.35, -0.08], [0.35, 0.08]] : [[-1.05, 0], [1.05, 0]];
        guns.forEach(([gx, spread]) => {
          const m = new THREE.Mesh(laserGeo, M.laser);
          m.position.set(s.x + gx * 0.92, 0.3, s.z - 1);
          const gl = sprite(glow, 0x3fe6ff, 0.9, 0.9, 0.9);
          m.add(gl);
          scene.add(m);
          s.lasers.push({ m, vx: spread * LASER_V });
        });
      }
      s.lasers = s.lasers.filter((l) => {
        l.m.position.z -= LASER_V * dt;
        l.m.position.x += l.vx * dt;
        if (l.m.position.z < SPAWN_Z - 8 || l.dead) { removeObj(l.m); return false; }
        return true;
      });

      // --- Dushman chiqishi ---
      if (!s.boss) {
        s.spawn -= dt;
        if (s.t >= s.nextBoss) {
          s.nextBoss = s.t + BOSS_EVERY + 20;
          spawnEnemy('boss', 0);
        } else if (s.spawn <= 0) {
          s.spawn = Math.max(0.26, 1.05 - s.t * 0.014) * (0.75 + Math.random() * 0.5);
          const r = Math.random();
          const pBomber = s.t > 8 ? Math.min(0.3, 0.12 + s.t * 0.002) : 0;
          const pFighter = s.t > 1.5 ? Math.min(0.55, 0.32 + s.t * 0.004) : 0;
          if (r < pBomber) spawnEnemy('bomber');
          else if (r < pBomber + pFighter) spawnEnemy('fighter');
          else {
            // raketalar ba'zan to'da bo'lib keladi
            const pack = s.wave >= 2 && Math.random() < 0.45 ? (s.wave >= 4 ? 5 : 3) : 1;
            const cx = (Math.random() * 2 - 1) * (s.limitX - 1.5);
            for (let i = 0; i < pack; i += 1) spawnEnemy('missile', cx + (i - (pack - 1) / 2) * 1.6);
          }
        }
      } else {
        s.spawn -= dt;
        if (s.spawn <= 0) { s.spawn = 1.4; spawnEnemy(Math.random() < 0.4 ? 'fighter' : 'missile'); }
      }

      // --- Dushmanlar ---
      pz.set(s.x, 0, s.z);
      s.enemies = s.enemies.filter((e) => {
        e.t += dt;
        const o = e.obj;
        if (e.kind === 'missile') {
          o.position.z += e.v * dt;
          if (o.position.z < s.z - 3) o.position.x += Math.sign(s.x - o.position.x) * Math.min(Math.abs(s.x - o.position.x), (3.2 + s.wave * 0.5) * dt);
          o.rotation.z += dt * 6;
          const fl = e.flameObj;
          if (fl) fl.scale.z = 0.8 + Math.random() * 0.5;
        } else if (e.kind === 'fighter') {
          o.position.z += e.v * dt;
          o.position.x = Math.max(-s.limitX, Math.min(s.limitX, e.baseX + Math.sin(e.t * 1.4 + e.phase) * 2.6));
          o.rotation.z = -Math.cos(e.t * 1.4 + e.phase) * 0.45;
          e.cd -= dt;
          if (e.cd <= 0 && o.position.z > -52 && o.position.z < s.z - 6) {
            e.cd = Math.max(0.6, 1.6 - s.wave * 0.13) + Math.random() * 0.5;
            const aim = pz.clone().sub(o.position);
            fireBolt(o.position.clone().setY(0.3), aim, 17 + s.wave * 1.1);
            // 3-to'lqindan: ikki yonga ham o'q (qochish qiyinroq)
            if (s.wave >= 3) {
              const a = Math.atan2(aim.x, aim.z);
              [-0.22, 0.22].forEach((d) => fireBolt(o.position.clone().setY(0.3), new Vector3(Math.sin(a + d), 0, Math.cos(a + d)), 17 + s.wave * 1.1));
            }
          }
        } else if (e.kind === 'bomber') {
          o.position.z += e.v * dt;
          o.position.x += Math.sin(e.t * 0.6 + e.phase) * 0.6 * dt;
          o.rotation.z = Math.sin(e.t * 0.6 + e.phase) * 0.08;
          e.cd -= dt;
          if (e.cd <= 0 && o.position.z > -48 && o.position.z < s.z - 10) {
            e.cd = Math.max(0.9, 2.2 - s.wave * 0.18);
            dropBomb(o.position.clone().setY(1));
          }
        } else if (e.kind === 'boss') {
          // -42 gacha keladi, keyin chap-o'ngga yurib o'q yog'diradi
          if (o.position.z < -36) o.position.z += 6 * dt;
          o.position.x = Math.sin(e.t * 0.5) * Math.max(0, s.limitX - 3.5);
          e.ringObj.rotation.y += dt * 1.2;
          o.rotation.z = Math.cos(e.t * 0.5) * 0.08;
          e.cd -= dt;
          if (e.cd <= 0 && o.position.z >= -37) {
            e.cd = Math.max(0.75, 1.7 - s.wave * 0.1);
            const base = pz.clone().sub(o.position);
            const ang = Math.atan2(base.x, base.z);
            const n = 7 + Math.min(6, s.wave);
            for (let i = 0; i < n; i += 1) {
              const a = ang + (i - (n - 1) / 2) * 0.16;
              fireBolt(o.position.clone().setY(0.3).add(new Vector3(0, 0, 3.4)), new Vector3(Math.sin(a), 0, Math.cos(a)), 15 + s.wave * 0.8);
            }
            dropBomb(o.position.clone().setY(1.5));
            if (s.wave >= 3) dropBomb(o.position.clone().setY(1.5));
          }
        }
        // urilganda oqarib "sakraydi"
        e.flash = Math.max(0, e.flash - dt * 6);
        o.scale.setScalar(1 + e.flash * 0.12);

        // lazer tegdimi
        for (const l of s.lasers) {
          if (l.dead) continue;
          const dx = l.m.position.x - o.position.x;
          const dz = l.m.position.z - o.position.z;
          if (dx * dx + dz * dz < e.r * e.r) {
            l.dead = true;
            e.hp -= 1;
            e.flash = 1;
            if (e.hp <= 0) break;
          }
        }
        if (e.hp <= 0) {
          s.score += e.pts;
          const size = e.kind === 'boss' ? 3.2 : e.kind === 'bomber' ? 1.8 : e.kind === 'fighter' ? 1.2 : 0.8;
          explode(o.position.clone(), size, e.kind === 'boss' ? 0xff5a2a : 0xffa040);
          if (e.kind === 'boss') {
            s.boss = null;
            setMood('love', 2);
            showBanner(T('Ona kema yo‘q qilindi! +{{n}}', { n: e.pts }));
            spawnPowerup(o.position.clone());
            spawnPowerup(o.position.clone().add(new Vector3(2, 0, 1)));
          } else if (e.kind === 'bomber') {
            setMood('love');
            if (Math.random() < 0.4) spawnPowerup(o.position.clone());
          } else if (e.kind === 'fighter' && Math.random() < 0.04) {
            spawnPowerup(o.position.clone());
          }
          removeObj(o);
          return false;
        }
        // kemaga urildi
        const dx = o.position.x - s.x;
        const dz = o.position.z - s.z;
        const rr = e.r * 0.75 + 1.1;
        if (!s.over && dx * dx + dz * dz < rr * rr) {
          if (e.kind !== 'boss') {
            explode(o.position.clone(), 1, 0xff7040);
            removeObj(o);
            damagePlayer();
            return false;
          }
          damagePlayer();
        }
        if (o.position.z > 14) { removeObj(o); return false; }
        return true;
      });

      // --- Dushman o'qlari ---
      s.bolts = s.bolts.filter((b) => {
        b.m.position.addScaledVector(b.v, dt);
        const dx = b.m.position.x - s.x;
        const dz = b.m.position.z - s.z;
        if (!s.over && dx * dx + dz * dz < 0.95) { damagePlayer(); removeObj(b.m); return false; }
        if (b.m.position.z > 14 || Math.abs(b.m.position.x) > s.limitX + 10 || b.m.position.z < SPAWN_Z - 10) { removeObj(b.m); return false; }
        return true;
      });

      // --- Bombalar ---
      s.bombs = s.bombs.filter((b) => {
        b.t += dt;
        const u = Math.min(1, b.t / b.dur);
        b.bomb.position.lerpVectors(b.from, b.to, u);
        b.bomb.position.y = b.from.y * (1 - u) + Math.sin(Math.PI * u) * 5;
        b.bomb.rotation.x = -0.4 + u * 1.6;
        const pulse = 0.85 + Math.sin(b.t * 18) * 0.15;
        b.ring.scale.setScalar(pulse * (1.2 - u * 0.2));
        b.fill.material.opacity = 0.12 + u * 0.25;
        if (u >= 1) {
          explode(b.to.clone().setY(0.4), 1.5, 0xff6a2a);
          const dx = b.to.x - s.x;
          const dz = b.to.z - s.z;
          if (!s.over && dx * dx + dz * dz < 2.3 * 2.3) damagePlayer();
          removeObj(b.bomb); removeObj(b.ring); removeObj(b.fill);
          return false;
        }
        return true;
      });

      // --- Bonuslar ---
      s.powerups = s.powerups.filter((p) => {
        p.o.position.z += 6 * dt;
        p.o.userData.core.rotation.y += dt * 2.5;
        p.o.userData.core.rotation.x = Math.sin(s.t * 2) * 0.4;
        p.o.position.y = 0.5 + Math.sin(s.t * 4) * 0.15;
        const dx = p.o.position.x - s.x;
        const dz = p.o.position.z - s.z;
        if (!s.over && dx * dx + dz * dz < 2.2) {
          if (p.kind === 'heart') s.lives = Math.min(MAX_LIVES, s.lives + 1);
          else if (p.kind === 'shield') s.shield = true;
          else s.double = 7;
          setMood('love', 0.8);
          explode(p.o.position.clone(), 0.5, p.kind === 'heart' ? 0xff4d6d : p.kind === 'shield' ? 0x33ff99 : 0x33ccff);
          removeObj(p.o);
          return false;
        }
        if (p.o.position.z > 14) { removeObj(p.o); return false; }
        return true;
      });

      // --- Portlashlar ---
      s.booms = s.booms.filter((b) => {
        b.t += dt;
        const k = b.t / b.life;
        const arr = b.pts.geometry.attributes.position.array;
        for (let i = 0; i < arr.length; i += 3) {
          arr[i] += b.v[i] * dt;
          arr[i + 1] += b.v[i + 1] * dt;
          arr[i + 2] += b.v[i + 2] * dt;
          b.v[i] *= 0.94; b.v[i + 1] = b.v[i + 1] * 0.94 - 6 * dt; b.v[i + 2] *= 0.94;
        }
        b.pts.geometry.attributes.position.needsUpdate = true;
        b.pts.material.opacity = Math.max(0, 1 - k);
        b.flash.scale.setScalar(b.size * (2 + k * 7));
        b.flash.material.opacity = Math.max(0, 1 - k * 2.2);
        b.smoke.scale.setScalar(b.size * (3 + k * 5));
        b.smoke.material.opacity = Math.max(0, 0.7 * (1 - k));
        if (k >= 1) {
          scene.remove(b.pts, b.flash, b.smoke);
          b.pts.geometry.dispose(); b.pts.material.dispose();
          b.flash.material.dispose(); b.smoke.material.dispose();
          return false;
        }
        return true;
      });

      // --- Fon ---
      const speed = 26 + s.wave * 3;
      const sp = starGeo.attributes.position.array;
      for (let i = 2; i < sp.length; i += 3) {
        sp[i] += speed * dt * (0.4 + ((i * 7) % 10) / 16);
        if (sp[i] > 40) sp[i] -= 240;
      }
      starGeo.attributes.position.needsUpdate = true;
      planet.rotation.y += dt * 0.02;

      // --- Kamera: kemaga biroz ergashadi + silkinish ---
      s.shake = Math.max(0, s.shake - dt * 1.8);
      const sh = s.shake * s.shake * 1.6;
      camera.position.set(s.x * 0.22 + (Math.random() - 0.5) * sh, 19 + (Math.random() - 0.5) * sh, 12.5 + s.z * 0.25);
      camTarget.set(s.x * 0.3, 0, -13 + s.z * 0.25);
      camera.lookAt(camTarget);

      renderer.render(scene, camera);
      pushHud();
    };
    raf = requestAnimationFrame(tick);
    if (import.meta.env.DEV) window.__zumikGame = s;

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
      document.removeEventListener('visibilitychange', onVis);
      el.removeEventListener('pointerdown', onPointer);
      el.removeEventListener('pointermove', onPointer);
      const geos = new Set();
      const mats = new Set();
      const collect = (root) => root.traverse((o) => {
        if (o.geometry) geos.add(o.geometry);
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => mats.add(m));
      });
      collect(scene);
      Object.values(tpl).forEach(collect);
      [laserGeo, boltGeo, ringGeo, ringFillGeo].forEach((g) => geos.add(g));
      Object.values(M).forEach((m) => mats.add(m));
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      glow.dispose();
      planetTex.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.forceContextLoss?.();
      renderer.domElement.remove();
    };
  }, [onEnd, onFail]);

  return (
    <div className={`og-arena og3d ${hit ? 'is-hit' : ''}`} ref={hostRef}>
      <div className="og-hud">
        <span className="og-score">⭐ {hud.score}</span>
        <span className="og3d-status">
          {hud.shield && <Shield size={18} className="og3d-ico og3d-ico--shield" />}
          {hud.double > 0 && <span className="og3d-pill"><Zap size={14} /> {hud.double}</span>}
          <span className="og-lives">
            {Array.from({ length: Math.max(LIVES, hud.lives) }, (_, i) => (
              <Heart key={i} size={18} className={i < hud.lives ? 'is-full' : ''} />
            ))}
          </span>
        </span>
      </div>
      {hud.boss != null && (
        <div className="og3d-boss" aria-hidden="true">
          <span>{T('Ona kema')}</span>
          <i><b style={{ width: `${Math.round(hud.boss * 100)}%` }} /></i>
        </div>
      )}
      {hud.banner && <div className="og3d-banner" key={hud.banner}>{hud.banner}</div>}
    </div>
  );
}
