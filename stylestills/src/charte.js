// CHARTE : visages, expressions, coiffures, accessoires. Tout personnage passe par ici.
import * as THREE from 'three';
import { part, limb, tube, toon, eye, rng } from './lib.js';
import { INK } from './build.js';

export const PALETTE = {
  skins: ['#f3dcc8', '#e9c9a6', '#d9a77e', '#b07a52', '#7a4e32', '#ffffff'],
  hair: [0x1b1714, 0x5a3a24, 0xc4552a, 0xe0b54a, 0x9a9a9a, 0x7a4a2a],
  clothes: [0xf2b928, 0x2f6fd6, 0xc0473a, 0x55704a, 0x8a5a3c, 0x1f9e8f, 0x8a4fc2, 0xe8735a],
};

// Visage : mood ∈ calm, happy, laugh, sad, cry, scared, angry, surprised, blase, shy, smug, love
export function face({ mood = 'calm', look = [0, 0], skin = '#e9c9a6', glasses = false, mustache = false, freckles = false } = {}) {
  return (f) => {
    f.lidColor = skin;
    const ex = 0.27, ey = 0, big = ['scared', 'surprised'].includes(mood);
    const er = big ? 0.2 : 0.17;
    const brow = (sx, inner, outer, lw = 0.032) => f.path([[sx * (ex - 0.1), inner], [sx * (ex + 0.11), outer]], { lw });
    const browArc = (sx, y, h = 0.04) => f.arc([sx * ex - 0.09, y], [sx * ex, y + h], [sx * ex + 0.09, y]);
    const closed = (dir = 1) => { for (const sx of [-1, 1]) f.arc([sx * ex - 0.11, ey - 0.02 * dir], [sx * ex, ey + 0.1 * dir], [sx * ex + 0.11, ey - 0.02 * dir], { lw: 0.035 }); };
    const by = ey + er + 0.1;
    switch (mood) {
      case 'happy': closed(); browArc(-1, by + 0.02); browArc(1, by + 0.02); f.arc([-0.11, -0.25], [0, -0.37], [0.11, -0.25], { lw: 0.03 }); break;
      case 'laugh':
        closed(); browArc(-1, by + 0.05, 0.05); browArc(1, by + 0.05, 0.05);
        f.path([[-0.16, -0.22], [0.16, -0.22], [0.1, -0.38], [0, -0.41], [-0.1, -0.38]], { fill: '#6b2228', lw: 0.03, close: true });
        f.ell(0, -0.35, 0.07, 0.035, '#e8737a'); break;
      case 'sad':
        eye(f, -ex, ey, { r: er, look: [look[0], -0.6], pupil: 0.62 }); eye(f, ex, ey, { r: er, look: [look[0], -0.6], pupil: 0.62 });
        brow(-1, by + 0.04, by - 0.03); brow(1, by + 0.04, by - 0.03);
        f.arc([-0.09, -0.32], [0, -0.26], [0.09, -0.32], { lw: 0.028 }); break;
      case 'cry':
        closed(-1); brow(-1, by + 0.03, by - 0.04); brow(1, by + 0.03, by - 0.04);
        for (const sx of [-1, 1]) f.path([[sx * ex, ey - 0.06], [sx * (ex + 0.02), ey - 0.2], [sx * (ex - 0.01), ey - 0.36]], { stroke: '#6cc0f0', lw: 0.055 });
        f.path([[-0.12, -0.3], [-0.06, -0.26], [0, -0.3], [0.06, -0.26], [0.12, -0.3], [0.06, -0.38], [-0.06, -0.38]], { fill: '#6b2228', lw: 0.025, close: true }); break;
      case 'scared': {
        eye(f, -ex, ey, { r: er, look, pupil: 0.33 }); eye(f, ex, ey, { r: er, look, pupil: 0.33 });
        brow(-1, by + 0.05, by - 0.02); brow(1, by + 0.05, by - 0.02);
        f.path([[-0.12, -0.32], [-0.06, -0.28], [0, -0.32], [0.06, -0.28], [0.12, -0.32]], { lw: 0.028 });
        const [x, y] = f.P(0.5, 0.3), k = f.K, g = f.g;
        g.beginPath(); g.moveTo(x, y - 0.09 * k); g.quadraticCurveTo(x + 0.06 * k, y + 0.02 * k, x, y + 0.05 * k); g.quadraticCurveTo(x - 0.06 * k, y + 0.02 * k, x, y - 0.09 * k);
        g.fillStyle = '#9fd8ff'; g.fill(); g.lineWidth = 0.02 * k; g.strokeStyle = INK; g.stroke(); break;
      }
      case 'angry':
        eye(f, -ex, ey, { r: er, look, pupil: 0.55 }); eye(f, ex, ey, { r: er, look, pupil: 0.55 });
        brow(-1, by - 0.08, by + 0.03, 0.045); brow(1, by - 0.08, by + 0.03, 0.045);
        f.arc([-0.1, -0.33], [0, -0.26], [0.1, -0.33], { lw: 0.032 }); break;
      case 'surprised':
        eye(f, -ex, ey, { r: er, look, pupil: 0.42 }); eye(f, ex, ey, { r: er, look, pupil: 0.42 });
        browArc(-1, by + 0.06, 0.06); browArc(1, by + 0.06, 0.06);
        f.ell(0, -0.31, 0.055, 0.07, '#6b2228', INK, 0.025); break;
      case 'blase':
        eye(f, -ex, ey, { r: er, look, pupil: 0.62, lid: 0.5 }); eye(f, ex, ey, { r: er, look, pupil: 0.62, lid: 0.5 });
        brow(-1, by - 0.03, by - 0.03); brow(1, by - 0.03, by - 0.01);
        f.path([[-0.08, -0.3], [0.1, -0.29]], { lw: 0.028 }); break;
      case 'shy':
        eye(f, -ex, ey, { r: er, look: [0.7, -0.5], pupil: 0.62 }); eye(f, ex, ey, { r: er, look: [0.7, -0.5], pupil: 0.62 });
        brow(-1, by + 0.03, by - 0.01); brow(1, by + 0.03, by - 0.01);
        f.path([[-0.08, -0.29], [-0.03, -0.27], [0.02, -0.29], [0.07, -0.27]], { lw: 0.025 });
        f.blush(-0.45, -0.15, 0.13); f.blush(0.45, -0.15, 0.13); break;
      case 'smug':
        eye(f, -ex, ey, { r: er, look: [0.5, 0], pupil: 0.62, lid: 0.4 }); eye(f, ex, ey, { r: er, look: [0.5, 0], pupil: 0.62, lid: 0.4 });
        brow(-1, by - 0.02, by - 0.02); browArc(1, by + 0.05, 0.06);
        f.arc([-0.08, -0.29], [0.04, -0.33], [0.13, -0.24], { lw: 0.03 }); break;
      case 'love':
        for (const sx of [-1, 1]) {
          const [x, y] = f.P(sx * ex, ey), k = f.K * 0.2, g = f.g;
          g.beginPath(); g.moveTo(x, y + k * 0.9);
          g.bezierCurveTo(x - k * 1.6, y - k * 0.2, x - k * 0.8, y - k * 1.3, x, y - k * 0.5);
          g.bezierCurveTo(x + k * 0.8, y - k * 1.3, x + k * 1.6, y - k * 0.2, x, y + k * 0.9);
          g.fillStyle = '#e8384f'; g.fill(); g.lineWidth = 0.025 * f.K; g.strokeStyle = INK; g.stroke();
        }
        browArc(-1, by + 0.03); browArc(1, by + 0.03); f.arc([-0.11, -0.25], [0, -0.36], [0.11, -0.25], { lw: 0.03 }); break;
      default: // calm / talk
        eye(f, -ex, ey, { r: er, look, pupil: 0.62 }); eye(f, ex, ey, { r: er, look, pupil: 0.62 });
        browArc(-1, by); browArc(1, by);
        if (mood === 'talk') f.ell(0, -0.29, 0.07, 0.06, '#6b2a2a', INK, 0.022);
        else f.arc([-0.09, -0.26], [0, -0.33], [0.09, -0.26], { lw: 0.028 });
    }
    if (mood !== 'shy') { f.blush(-0.45, -0.17, 0.08); f.blush(0.45, -0.17, 0.08); }
    if (freckles) for (const sx of [-1, 1]) for (const [a, b] of [[0.4, -0.12], [0.47, -0.16], [0.42, -0.2]]) f.ell(sx * a, b, 0.012, 0.012, '#a0623c');
    if (mustache) {
      f.path([[0, -0.2], [-0.08, -0.17], [-0.2, -0.2], [-0.24, -0.27], [-0.12, -0.25], [0, -0.23], [0.12, -0.25], [0.24, -0.27], [0.2, -0.2], [0.08, -0.17]], { fill: '#4a3022', lw: 0.02, close: true });
    }
    if (glasses) {
      for (const sx of [-1, 1]) f.ell(sx * ex, ey, er + 0.06, er + 0.06, null, INK, 0.035);
      f.arc([-ex + er + 0.06, ey + 0.02], [0, ey + 0.06], [ex - er - 0.06, ey + 0.02], { lw: 0.03 });
    }
  };
}

// Coiffures supplémentaires, posées sur le groupe tête renvoyé par human() (rayon r).
export function hair(hd, style, color, r = 0.52, seed = 1) {
  const m = toon(color), R = rng(seed);
  const cap = (rx = -0.25, ext = 0.42) => part(hd, new THREE.SphereGeometry(r * 1.05, 48, 24, 0, Math.PI * 2, 0, Math.PI * ext), m, { r: [rx, 0, 0], o: 0.03 });
  if (style === 'ponytail') {
    cap(-0.2, 0.45);
    tube(hd, [[0, r * 0.55, -r * 0.85], [0, r * 0.2, -r * 1.25], [0, -r * 0.4, -r * 1.2], [0, -r * 0.85, -r * 0.95]], 0.13, m, 0.025);
    part(hd, new THREE.TorusGeometry(0.08, 0.035, 10, 20), toon(0xe8384f), { p: [0, r * 0.45, -r * 1.0], r: [0.9, 0, 0], o: 0.015 });
  } else if (style === 'afro') {
    for (let i = 0; i < 22; i++) {
      const th = R() * Math.PI * 2, ph = R() * 1.4;
      const d = new THREE.Vector3(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th));
      if (d.z > 0.45 && d.y < 0.7) continue;
      part(hd, new THREE.SphereGeometry(r * 0.38, 18, 14), m, { p: d.multiplyScalar(r * 0.95).add(new THREE.Vector3(0, r * 0.12, -r * 0.05)).toArray(), o: 0.025 });
    }
  } else if (style === 'bald') {
    for (const sx of [-1, 1]) part(hd, new THREE.SphereGeometry(r * 0.3, 16, 12), m, { p: [sx * r * 0.88, r * 0.15, -r * 0.25], s: [0.6, 0.9, 1.2], o: 0.02 });
  } else if (style === 'cap') {
    cap(-0.2, 0.36);
    part(hd, new THREE.SphereGeometry(r * 1.07, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.3), toon(0xc0473a), { r: [-0.25, 0, 0], o: 0.03 });
    part(hd, new THREE.CylinderGeometry(r * 0.6, r * 0.6, 0.04, 32, 1, false, -Math.PI / 2, Math.PI), toon(0xc0473a), { p: [0, r * 0.62, r * 0.55], r: [0.25, 0, 0], o: 0.02 });
  } else if (style === 'bob') {
    cap(-0.15, 0.48);
    for (const sx of [-1, 1]) part(hd, new THREE.SphereGeometry(r * 0.42, 24, 16), m, { p: [sx * r * 0.82, -r * 0.05, -r * 0.15], s: [0.55, 1.35, 1.1], o: 0.025 });
    part(hd, new THREE.SphereGeometry(r * 0.9, 32, 16), m, { p: [0, 0, -r * 0.3], s: [1.15, 1, 0.9], o: 0.025 });
  }
}
