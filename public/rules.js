// Общие правила: используются и сервером, и клиентом
export const MAXHP = { head: 2, torso: 4, lArm: 2, rArm: 2, lLeg: 3, rLeg: 3 };
const W = { head: 1, torso: 4, lArm: 2, rArm: 2, lLeg: 2, rLeg: 2 };
export const COOLDOWN = 450; // мс между выстрелами
export const DIFF = {
  easy:   { d: [2.4, 3.8], acc: 0.30 },
  normal: { d: [1.5, 2.6], acc: 0.50 },
  hard:   { d: [0.9, 1.6], acc: 0.72 },
};
export const newBody = () => ({ ...MAXHP });
export const isDead = b => b.head <= 0 || b.torso <= 0;
export const canShoot = b => b.lArm > 0 || b.rArm > 0;
export const hit = (b, p) => { if (b[p] > 0) b[p]--; };
export function rollPart() {
  let r = Math.random() * 13;
  for (const [k, w] of Object.entries(W)) { r -= w; if (r <= 0) return k; }
  return 'torso';
}