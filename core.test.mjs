// Run: node core.test.mjs
import assert from 'node:assert/strict';
import { EXERCISES, byId, score, tierOf, oneRM, ang, lean, RepCounter, CAM } from './core.js';

assert.ok(EXERCISES.length >= 100, 'big database');
assert.equal(new Set(EXERCISES.map((e) => e.id)).size, EXERCISES.length, 'unique ids');
for (const c of Object.values(CAM)) assert.ok(byId(c.db), `camera exercise links to db: ${c.db}`);

assert.equal(oneRM(100, 1), 100);
assert.equal(Math.round(oneRM(100, 5)), 117);
const bench = byId('bench-press');
assert.equal(score(bench, { weight: 100, reps: 1, bw: 80, sex: 'm' }), 1);
assert.equal(tierOf(1).name, 'פלטינה');
assert.equal(tierOf(0).name, 'ברזל');
assert.equal(tierOf(9).name, 'אגדה');
assert.ok(score(bench, { weight: 50, reps: 1, bw: 60, sex: 'f' }) > score(bench, { weight: 50, reps: 1, bw: 60, sex: 'm' }));
assert.equal(score(byId('push-ups'), { reps: 20, bw: 70, sex: 'm' }), 0.5);

assert.equal(Math.round(ang({ x: 1, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 1 })), 90);
assert.equal(Math.round(ang({ x: -1, y: 0 }, { x: 0, y: 0 }, { x: 1, y: 0 })), 180);
assert.equal(Math.round(lean({ x: 0, y: 0 }, { x: 0, y: 1 })), 0);

// Synthetic push-ups: elbow angle 170 → 80 → 170, body straight. Good reps score high, shallow reps don't count.
const pt = (x, y) => ({ x, y });
const pose = (deg) => {
  const r = (deg * Math.PI) / 180;
  const s = { sh: pt(0, 0), el: pt(1, 0), wr: pt(1 - Math.cos(r), Math.sin(r)), hip: pt(-2, 0), kn: pt(-3, 0), an: pt(-4, 0) };
  return { s, L: s, R: s, nose: pt(0.5, -0.2) };
};
const rc = new RepCounter(CAM.pushup);
let t = 0;
const sweep = (from, to) => { for (let i = 0; i <= 20; i++) rc.update(pose(from + ((to - from) * i) / 20), (t += 0.06)); };
sweep(170, 80); sweep(80, 170);
sweep(170, 80); sweep(80, 170);
sweep(170, 120); sweep(120, 170); // half rep: not counted
assert.equal(rc.reps.length, 2);
assert.ok(rc.form >= 90, `form ${rc.form}`);
sweep(170, 95); sweep(95, 155); // counted, but shallow + no lockout
assert.equal(rc.reps.length, 3);
assert.ok(rc.reps[2].score < 90 && rc.reps[2].tip.includes('נמוך'), 'shallow rep penalised');
console.log('ok', EXERCISES.length, 'exercises');

// Synthetic silhouette: shoulders 160px wide, waist 100px, hips 120px → SWR 1.6 → top taper score.
{
  const { measurePhysique } = await import('./core.js');
  const W = 400, H = 600, m = new Float32Array(W * H);
  const fill = (y0, y1, w) => { for (let y = y0; y < y1; y++) for (let x = 200 - w / 2; x < 200 + w / 2; x++) m[y * W + x] = 1; };
  fill(100, 140, 160); fill(140, 250, 130); fill(250, 300, 100); fill(300, 400, 120);
  const lm = []; lm[11] = { x: 0.3, y: 100 / H }; lm[12] = { x: 0.7, y: 100 / H }; lm[23] = { x: 0.42, y: 300 / H }; lm[24] = { x: 0.58, y: 300 / H };
  const r = measurePhysique(lm, m, W, H, 'm');
  assert.equal(r.swr, 1.6);
  assert.ok(r.sym > 0.97);
  assert.ok(r.score >= 95);
  assert.equal(measurePhysique(lm, new Float32Array(W * H), W, H, 'm'), null, 'empty mask fails cleanly');
}
console.log('physique ok');

{
  const { MUSCLES, muscleScores } = await import('./core.js');
  const all = new Set(Object.values(MUSCLES).flatMap((m) => m.ids));
  for (const id of all) assert.ok(byId(id), `muscle map id exists: ${id}`);
  for (const e of EXERCISES) assert.ok(all.has(e.id), `exercise trains some muscle: ${e.id}`);
  const ms = muscleScores({ 'bench-press': 1, 'push-ups': 0.5, dips: 0.3, 'pec-deck': 0.1 });
  assert.equal(ms.chest, 0.6);
  assert.equal(ms.calves, null);
}
console.log('muscles ok');
