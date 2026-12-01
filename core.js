// Pure logic (no DOM): exercise database, ranking, rep counting. Tested by core.test.mjs.

// Standard = "intermediate" level for a man. w: 1RM ÷ bodyweight (dumbbell = one dumbbell,
// "added" = extra weight on top of bodyweight), r: reps in one set, t: seconds.
// shortcut: hand-tuned from public strength-standard tables, replace with real per-bodyweight tables if ranks feel off.
const RAW = `
#חזה|u
w|Bench Press|לחיצת חזה במוט|1.25
w|Incline Bench Press|לחיצת חזה בשיפוע חיובי|1.05
w|Decline Bench Press|לחיצת חזה בשיפוע שלילי|1.3
w|Close-Grip Bench Press|לחיצת חזה אחיזה צרה|1.05
w|Dumbbell Bench Press|לחיצת חזה במשקולות (משקולת אחת)|0.45
w|Incline Dumbbell Press|לחיצה בשיפוע במשקולות (משקולת אחת)|0.4
w|Dumbbell Fly|פרפר במשקולות (משקולת אחת)|0.22
w|Chest Press Machine|מכונת לחיצת חזה|1.1
w|Pec Deck|מכונת פרפר|1.0
w|Cable Crossover|קרוס אובר בכבלים (צד אחד)|0.25
w|Floor Press|לחיצה מהרצפה|1.1
w|Weighted Dips|מקבילים עם משקל (תוספת)|0.45
r|Push-ups|שכיבות סמיכה|40
r|Diamond Push-ups|שכיבות סמיכה יהלום|25
r|Wide Push-ups|שכיבות סמיכה רחבות|35
r|Decline Push-ups|שכיבות סמיכה רגליים למעלה|30
r|Clap Push-ups|שכיבות סמיכה עם מחיאה|15
r|Archer Push-ups|שכיבות סמיכה קשת (לצד)|12
r|One-Arm Push-ups|שכיבות סמיכה ביד אחת|5
r|Dips|מקבילים|25
#גב|u
w|Barbell Row|חתירה במוט|1.0
w|Pendlay Row|חתירת פנדליי|0.95
w|Dumbbell Row|חתירה במשקולת (משקולת אחת)|0.5
w|T-Bar Row|חתירת T|1.0
w|Lat Pulldown|פולי עליון|1.0
w|Seated Cable Row|חתירה בכבל בישיבה|1.0
w|Weighted Pull-ups|מתח עם משקל (תוספת)|0.4
w|Weighted Chin-ups|מתח אחיזה הפוכה עם משקל (תוספת)|0.45
w|Barbell Shrug|כיווץ כתפיים במוט|1.8
w|Dumbbell Shrug|כיווץ כתפיים במשקולות (משקולת אחת)|0.65
w|Face Pull|פייס פול|0.45
w|Straight-Arm Pulldown|פולי ידיים ישרות|0.45
w|Back Extension|פשיטת גב (תוספת)|0.4
r|Pull-ups|מתח|15
r|Chin-ups|מתח אחיזה הפוכה|17
r|Wide Pull-ups|מתח רחב|12
r|Inverted Rows|חתירה אוסטרלית|25
r|Muscle-ups|מאסל אפ|5
#כתפיים|u
w|Overhead Press|לחיצת כתפיים במוט|0.75
w|Push Press|פוש פרס|0.95
w|Seated Dumbbell Press|לחיצת כתפיים במשקולות (משקולת אחת)|0.32
w|Arnold Press|לחיצת ארנולד (משקולת אחת)|0.28
w|Machine Shoulder Press|מכונת לחיצת כתפיים|0.75
w|Behind-the-Neck Press|לחיצה מאחורי הראש|0.65
w|Landmine Press|לחיצת לנדמיין|0.5
w|Lateral Raise|הרחקת כתפיים (משקולת אחת)|0.14
w|Front Raise|הרמה קדמית (משקולת אחת)|0.16
w|Rear Delt Fly|פרפר אחורי (משקולת אחת)|0.13
w|Upright Row|חתירה אנכית|0.65
r|Pike Push-ups|שכיבות סמיכה פייק|20
r|Handstand Push-ups|שכיבות סמיכה בעמידת ידיים|8
t|Handstand Hold|עמידת ידיים (שניות)|30
#ידיים|u
w|Barbell Curl|כפיפת מרפקים במוט|0.6
w|EZ-Bar Curl|כפיפת מרפקים במוט EZ|0.58
w|Dumbbell Curl|כפיפת מרפקים במשקולת (משקולת אחת)|0.28
w|Hammer Curl|כפיפת פטיש (משקולת אחת)|0.3
w|Preacher Curl|כפיפה על ספסל כומר|0.48
w|Incline Dumbbell Curl|כפיפה בשיפוע (משקולת אחת)|0.22
w|Concentration Curl|כפיפת ריכוז|0.22
w|Cable Curl|כפיפה בכבל|0.55
w|Reverse Curl|כפיפה אחיזה הפוכה|0.45
w|Tricep Pushdown|פשיטת מרפקים בכבל|0.65
w|Skull Crusher|לחיצה צרפתית|0.55
w|Overhead Tricep Extension|פשיטת מרפקים מעל הראש (משקולת אחת)|0.4
w|Tricep Kickback|קיקבק (משקולת אחת)|0.15
w|Wrist Curl|כפיפת שורש כף יד|0.5
r|Bench Dips|מקבילים על ספסל|40
#רגליים|l
w|Squat|סקוואט|1.5
w|Front Squat|סקוואט קדמי|1.2
w|Box Squat|סקוואט לקופסה|1.5
w|Overhead Squat|סקוואט מעל הראש|0.9
w|Zercher Squat|סקוואט זרכר|1.2
w|Hack Squat|האק סקוואט|2.0
w|Leg Press|לחיצת רגליים|3.0
w|Goblet Squat|סקוואט גביע|0.6
w|Bulgarian Split Squat|סקוואט בולגרי (משקולת אחת)|0.4
w|Barbell Lunge|מכרעים במוט|1.0
w|Dumbbell Lunge|מכרעים במשקולות (משקולת אחת)|0.4
w|Step-ups|עליות על ספסל (משקולת אחת)|0.35
w|Leg Extension|פשיטת ברכיים|1.2
w|Lying Leg Curl|כפיפת ברכיים בשכיבה|0.8
w|Seated Leg Curl|כפיפת ברכיים בישיבה|0.9
w|Hip Thrust|היפ תראסט|2.0
w|Glute Bridge|גשר עכוז|1.6
w|Hip Abduction Machine|מכונת הרחקה|1.3
w|Standing Calf Raise|הרמת עקבים בעמידה|1.8
w|Seated Calf Raise|הרמת עקבים בישיבה|1.2
r|Bodyweight Squats|סקוואט משקל גוף|60
r|Jump Squats|סקוואט קפיצה|35
r|Bodyweight Lunges|מכרעים משקל גוף|40
r|Pistol Squats|סקוואט על רגל אחת|10
r|Nordic Curls|נורדיק|6
t|Wall Sit|ישיבה על הקיר (שניות)|120
#גב תחתון וטרפז|l
w|Deadlift|דדליפט|2.0
w|Sumo Deadlift|דדליפט סומו|2.0
w|Trap Bar Deadlift|דדליפט במוט משושה|2.1
w|Romanian Deadlift|דדליפט רומני|1.5
w|Stiff-Leg Deadlift|דדליפט רגליים ישרות|1.4
w|Rack Pull|רק פול|2.2
w|Good Morning|גוד מורנינג|0.9
#אולימפי|l
w|Power Clean|פאואר קלין|1.1
w|Clean|קלין|1.2
w|Hang Clean|האנג קלין|1.0
w|Clean and Jerk|קלין אנד ג'רק|1.15
w|Snatch|סנאץ'|0.9
w|Power Snatch|פאואר סנאץ'|0.8
w|Thruster|תראסטר|0.85
w|Kettlebell Swing|קטלבל סווינג|0.6
#בטן וליבה|c
r|Sit-ups|כפיפות בטן|45
r|Crunches|כפיפות בטן קצרות|60
r|Hanging Leg Raises|הרמות רגליים בתלייה|15
r|Toes to Bar|בהונות למוט|15
r|Lying Leg Raises|הרמות רגליים בשכיבה|30
r|Russian Twists|טוויסט רוסי|50
r|Ab Wheel Rollouts|גלגלת בטן|20
r|V-ups|V אפ|30
r|Dragon Flags|דרגון פלאג|6
w|Cable Crunch|כפיפות בטן בכבל|0.8
t|Plank|פלאנק (שניות)|120
t|Side Plank|פלאנק צידי (שניות)|75
t|Hollow Hold|הולו הולד (שניות)|60
t|L-sit|L-סיט (שניות)|20
t|Dead Hang|תלייה חופשית (שניות)|75
#כושר|c
r|Burpees|ברפיז (דקה)|20
r|Jumping Jacks|קפיצות פיסוק (דקה)|60
r|Mountain Climbers|מטפסי הרים (דקה)|60
`;

export const FEMALE = { u: 0.58, l: 0.72, c: 0.85 };
export const EXERCISES = [];
{
  let cat, kind;
  for (const line of RAW.trim().split('\n')) {
    const p = line.split('|');
    if (p[0][0] === '#') { cat = p[0].slice(1); kind = p[1]; continue; }
    EXERCISES.push({ id: p[1].toLowerCase().replace(/[^a-z0-9]+/g, '-'), type: p[0], en: p[1], he: p[2], std: +p[3], cat, kind });
  }
}
export const byId = (id) => EXERCISES.find((e) => e.id === id);

// Score 1.0 = intermediate standard.
// Ordered scale: metals first (iron → gold), then gems; lightness and chroma both rise toward the top.
// hi/lo are the highlight and shadow stops used for the metallic sheen; light tiers take dark text.
export const TIERS = [
  ['ברזל', 0, '#5e646a', '#929699', '#3d4349'], ['ברונזה', 0.3, '#b76935', '#d7a98e', '#934400'],
  ['כסף', 0.5, '#b1bcc5', '#ecf3f8', '#8b97a0', 1], ['זהב', 0.72, '#ecb936', '#fff2b5', '#c69200', 1],
  ['פלטינה', 1, '#5eb6b0', '#b8e5e1', '#2f918c', 1], ['יהלום', 1.25, '#3689dd', '#94beef', '#0063b9'],
  ['אליט', 1.5, '#7f43c1', '#a78cd1', '#5e0f9e'], ['אגדה', 1.8, '#d4212d', '#e78a83', '#ac0000'],
].map(([name, min, color, hi, lo, light]) => ({ name, min, color, hi, lo, light: !!light }));
export const tierOf = (s) => TIERS.findLast((t) => s >= t.min);
export const nextTier = (s) => TIERS.find((t) => t.min > s);

export const oneRM = (w, reps) => (reps <= 1 ? w : w * (1 + Math.min(reps, 15) / 30)); // Epley, unreliable past ~15 reps
export const stdFor = (ex, sex) => ex.std * (sex === 'f' ? FEMALE[ex.kind] : 1);

export function score(ex, { weight = 0, reps = 0, bw, sex }) {
  const v = ex.type === 'w' ? oneRM(weight, reps) / bw : reps;
  return v / stdFor(ex, sex);
}
// shortcut: guessed logistic distribution (intermediate ≈ top 20% of people who train), no real population data.
export const topPercent = (s) => Math.max(0.1, 100 / (1 + Math.exp((s - 0.75) / 0.17)));

// ---- geometry + rep counting ----
export function ang(a, b, c) {
  const d = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x);
  let deg = Math.abs((d * 180) / Math.PI);
  return deg > 180 ? 360 - deg : deg;
}
// How far the hip→shoulder line leans from vertical (0 = upright).
export const lean = (sh, hip) => (Math.atan2(Math.abs(sh.x - hip.x), Math.abs(hip.y - sh.y)) * 180) / Math.PI;
const clamp01 = (x) => Math.max(0, Math.min(1, x));

const elbow = (p) => ang(p.s.sh, p.s.el, p.s.wr);
const knee = (p) => ang(p.s.hip, p.s.kn, p.s.an);
const hipA = (p) => ang(p.s.sh, p.s.hip, p.s.kn);
const torso = (p) => lean(p.s.sh, p.s.hip);
const armUp = (p) => (ang(p.L.hip, p.L.sh, p.L.wr) + ang(p.R.hip, p.R.sh, p.R.wr)) / 2;
const minKnee = (p) => Math.min(ang(p.L.hip, p.L.kn, p.L.an), ang(p.R.hip, p.R.kn, p.R.an));
const chk = (id, agg, v, good, bad, tip) => ({ id, agg, v, good, bad, tip });

// start: the phase you stand in between reps. A rep = leave start → reach the other phase → return.
export const CAM = {
  pushup: { he: 'שכיבות סמיכה', db: 'push-ups', start: 'high', low: 100, high: 150, angle: elbow,
    hint: 'טלפון על הרצפה, מהצד, כל הגוף בפריים',
    checks: [chk('depth', 'min', elbow, 85, 100, 'רדו נמוך יותר — מרפק 90°'),
      chk('lock', 'max', elbow, 165, 150, 'יישרו ידיים עד הסוף למעלה'),
      chk('line', 'min', (p) => ang(p.s.sh, p.s.hip, p.s.an), 165, 140, 'גוף בקו ישר — בלי לשקוע או להרים אגן')] },
  squat: { he: 'סקוואט', db: 'bodyweight-squats', start: 'high', low: 105, high: 160, angle: knee,
    hint: 'מהצד, כל הגוף בפריים',
    checks: [chk('depth', 'min', knee, 85, 105, 'רדו עמוק יותר — ירך מקבילה לרצפה'),
      chk('lock', 'max', knee, 170, 160, 'עמדו זקוף עד הסוף'),
      chk('lean', 'max', torso, 35, 60, 'שמרו על חזה זקוף')] },
  pullup: { he: 'מתח', db: 'pull-ups', start: 'high', low: 85, high: 140, angle: elbow,
    hint: 'מהצד או מלפנים, כולל המוט והידיים',
    checks: [chk('chin', 'max', (p) => p.s.wr.y - p.nose.y, 0.02, -0.04, 'סנטר מעל המוט'),
      chk('hang', 'max', elbow, 160, 140, 'רדו לתלייה מלאה'),
      chk('swing', 'max', torso, 12, 30, 'בלי נדנוד וקיפ')] },
  dip: { he: 'מקבילים', db: 'dips', start: 'high', low: 100, high: 150, angle: elbow, hint: 'מהצד',
    checks: [chk('depth', 'min', elbow, 90, 100, 'רדו עד 90° במרפק'),
      chk('lock', 'max', elbow, 165, 150, 'נעלו ידיים למעלה')] },
  situp: { he: 'כפיפות בטן', db: 'sit-ups', start: 'high', low: 70, high: 110, angle: hipA, hint: 'מהצד, שוכבים',
    checks: [chk('up', 'min', hipA, 55, 70, 'עלו עד הסוף'),
      chk('down', 'max', hipA, 125, 110, 'רדו עם הגב עד הרצפה')] },
  lunge: { he: 'מכרעים', db: 'bodyweight-lunges', start: 'high', low: 105, high: 155, angle: minKnee, hint: 'מהצד',
    checks: [chk('depth', 'min', minKnee, 90, 105, 'ברך אחורית קרוב לרצפה'),
      chk('lean', 'max', torso, 15, 35, 'גו זקוף')] },
  jacks: { he: 'קפיצות פיסוק', db: 'jumping-jacks', start: 'low', low: 45, high: 130, angle: armUp, hint: 'מלפנים',
    checks: [chk('up', 'max', armUp, 155, 130, 'ידיים עד למעלה')] },
  curl: { he: 'כפיפת מרפקים', db: 'dumbbell-curl', start: 'high', low: 60, high: 140, angle: elbow, weighted: true, hint: 'מהצד',
    checks: [chk('top', 'min', elbow, 45, 60, 'כווצו עד למעלה'),
      chk('ext', 'max', elbow, 160, 140, 'פתחו יד עד הסוף'),
      chk('elbow', 'max', (p) => ang(p.s.hip, p.s.sh, p.s.el), 20, 45, 'הצמידו מרפק לגוף'),
      chk('swing', 'max', torso, 8, 20, 'בלי לנדנד את הגב')] },
  press: { he: 'לחיצת כתפיים', db: 'overhead-press', start: 'low', low: 95, high: 155, angle: elbow, weighted: true, hint: 'מהצד',
    checks: [chk('lock', 'max', elbow, 168, 155, 'נעלו ידיים למעלה'),
      chk('bottom', 'min', elbow, 80, 95, 'הורידו עד גובה הכתפיים'),
      chk('arch', 'max', torso, 10, 25, 'אל תקשתו את הגב')] },
  lateral: { he: 'הרחקת כתפיים', db: 'lateral-raise', start: 'low', low: 30, high: 75, angle: (p) => ang(p.s.hip, p.s.sh, p.s.el), weighted: true, hint: 'מלפנים',
    checks: [chk('height', 'max', (p) => ang(p.s.hip, p.s.sh, p.s.el), 85, 75, 'הרימו עד גובה הכתף')] },
};
const TEMPO = chk('tempo', null, null, 1.2, 0.5, 'האטו — תנועה בשליטה');

export class RepCounter {
  constructor(cfg) { this.cfg = cfg; this.reps = []; this.phase = cfg.start; this.cur = null; }
  // p: pose from toPose, t: seconds. Returns the finished rep {score, tip} or null.
  update(p, t) {
    const { angle, low, high, start, checks } = this.cfg;
    const a = angle(p);
    if (!Number.isFinite(a)) return null;
    this.cur ??= { t0: t, agg: {} };
    for (const c of checks) {
      const v = c.v(p), o = this.cur.agg;
      if (Number.isFinite(v)) o[c.id] = o[c.id] == null ? v : Math[c.agg](o[c.id], v);
    }
    const ph = a < low ? 'low' : a > high ? 'high' : null;
    if (!ph || ph === this.phase) return null;
    this.phase = ph;
    if (ph !== start) return null;
    const parts = [...checks, TEMPO].map((c) => {
      const v = c === TEMPO ? t - this.cur.t0 : this.cur.agg[c.id];
      return { c, s: v == null ? 1 : clamp01((v - c.bad) / (c.good - c.bad)) };
    });
    const worst = parts.reduce((a, b) => (b.s < a.s ? b : a));
    const rep = { score: Math.round((100 * parts.reduce((a, b) => a + b.s, 0)) / parts.length), tip: worst.s < 0.8 ? worst.c.tip : '' };
    this.reps.push(rep);
    this.cur = { t0: t, agg: {} };
    return rep;
  }
  get form() { return this.reps.length ? Math.round(this.reps.reduce((a, r) => a + r.score, 0) / this.reps.length) : 0; }
}

export const grade = (f) => (f >= 90 ? 'A' : f >= 80 ? 'B' : f >= 70 ? 'C' : f >= 55 ? 'D' : 'F');

// ---- physique (from the pose landmarks + body silhouette mask) ----
// Measures silhouette width at shoulders, waist (narrowest) and hips, plus left/right symmetry.
// shortcut: proportions only (V-taper, symmetry), it cannot see muscle size or body fat.
export function measurePhysique(lm, m, W, H, sex) {
  const P = (i) => ({ x: lm[i].x * W, y: lm[i].y * H });
  const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  const sh = mid(P(11), P(12)), hp = mid(P(23), P(24)), T = hp.y - sh.y;
  if (!(T > H * 0.08)) return null;
  const on = (x, y) => m[y * W + x] > 0.5;
  const row = (fy) => {
    const y = Math.round(fy), cx = Math.round(sh.x + (hp.x - sh.x) * ((fy - sh.y) / T));
    if (y < 0 || y >= H || cx < 0 || cx >= W || !on(cx, y)) return null;
    let a = cx, b = cx;
    while (a > 0 && on(a - 1, y)) a--;
    while (b < W - 1 && on(b + 1, y)) b++;
    return { y, a, b, cx, w: b - a + 1 };
  };
  const scan = (f0, f1, wider) => {
    let best = null;
    for (let f = f0; f <= f1 + 1e-9; f += 0.01) {
      const r = row(sh.y + f * T);
      if (r && (!best || (wider ? r.w > best.w : r.w < best.w))) best = r;
    }
    return best;
  };
  const shoulders = scan(0, 0.12, true), waist = scan(0.55, 0.9, false), hips = scan(0.95, 1.15, true), chest = row(sh.y + 0.3 * T);
  if (!shoulders || !waist || !hips || !chest) return null;
  const swr = shoulders.w / waist.w, whr = waist.w / hips.w;
  const l = chest.cx - chest.a, r = chest.b - chest.cx, sym = Math.min(l, r) / Math.max(l, r, 1);
  if (swr < 0.9 || swr > 2.3) return null; // arms merged into the waist or a bad mask
  const taper = sex === 'f' ? (clamp01((swr - 1.1) / 0.3) + clamp01((0.9 - whr) / 0.2)) / 2 : clamp01((swr - 1.2) / 0.4);
  const score = Math.round(100 * (0.85 * taper + 0.15 * clamp01((sym - 0.85) / 0.15)));
  return { score, swr, whr, sym, rows: { shoulders, waist, hips } };
}

// ---- muscles ----
// Exercises that train each muscle (primary movers). A muscle's score = mean of its 3 best exercise scores.
const M = (he, side, ids) => ({ he, side, ids: ids.trim().split(/\s+/) });
export const MUSCLES = {
  chest: M('חזה', 'front', `bench-press incline-bench-press decline-bench-press close-grip-bench-press dumbbell-bench-press incline-dumbbell-press dumbbell-fly chest-press-machine pec-deck cable-crossover floor-press weighted-dips push-ups diamond-push-ups wide-push-ups decline-push-ups clap-push-ups archer-push-ups one-arm-push-ups dips`),
  shoulders: M('כתפיים', 'both', `overhead-press push-press seated-dumbbell-press arnold-press machine-shoulder-press behind-the-neck-press landmine-press lateral-raise front-raise rear-delt-fly upright-row pike-push-ups handstand-push-ups handstand-hold face-pull clean-and-jerk thruster snatch power-snatch`),
  biceps: M('יד קדמית', 'front', `barbell-curl ez-bar-curl dumbbell-curl hammer-curl preacher-curl incline-dumbbell-curl concentration-curl cable-curl chin-ups weighted-chin-ups`),
  triceps: M('יד אחורית', 'back', `close-grip-bench-press tricep-pushdown skull-crusher overhead-tricep-extension tricep-kickback bench-dips dips weighted-dips diamond-push-ups`),
  forearms: M('אמות', 'both', `reverse-curl wrist-curl hammer-curl dead-hang`),
  core: M('בטן', 'front', `sit-ups crunches hanging-leg-raises toes-to-bar lying-leg-raises russian-twists ab-wheel-rollouts v-ups dragon-flags cable-crunch plank side-plank hollow-hold l-sit burpees jumping-jacks mountain-climbers`),
  traps: M('טרפז', 'back', `barbell-shrug dumbbell-shrug rack-pull upright-row face-pull power-clean clean hang-clean snatch power-snatch deadlift`),
  lats: M('גב רחב', 'back', `barbell-row pendlay-row dumbbell-row t-bar-row lat-pulldown seated-cable-row weighted-pull-ups weighted-chin-ups straight-arm-pulldown pull-ups chin-ups wide-pull-ups inverted-rows muscle-ups`),
  lowerback: M('גב תחתון', 'back', `deadlift sumo-deadlift trap-bar-deadlift romanian-deadlift stiff-leg-deadlift rack-pull good-morning back-extension`),
  glutes: M('ישבן', 'back', `hip-thrust glute-bridge hip-abduction-machine squat sumo-deadlift bulgarian-split-squat kettlebell-swing step-ups barbell-lunge dumbbell-lunge`),
  quads: M('ירך קדמית', 'front', `squat front-squat box-squat overhead-squat zercher-squat hack-squat leg-press goblet-squat bulgarian-split-squat barbell-lunge dumbbell-lunge step-ups leg-extension bodyweight-squats jump-squats bodyweight-lunges pistol-squats wall-sit thruster clean clean-and-jerk power-clean`),
  hamstrings: M('ירך אחורית', 'back', `romanian-deadlift stiff-leg-deadlift lying-leg-curl seated-leg-curl nordic-curls good-morning deadlift kettlebell-swing`),
  calves: M('שוקיים', 'both', `standing-calf-raise seated-calf-raise`),
};
export function muscleScores(best) {
  const out = {};
  for (const [k, m] of Object.entries(MUSCLES)) {
    const top = m.ids.map((id) => best[id]).filter((s) => s != null).sort((a, b) => b - a).slice(0, 3);
    out[k] = top.length ? top.reduce((a, b) => a + b, 0) / top.length : null;
  }
  return out;
}
