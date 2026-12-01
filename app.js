import { EXERCISES, byId, score, tierOf, nextTier, topPercent, stdFor, oneRM, CAM, RepCounter, grade, measurePhysique } from './core.js';

const $ = (s) => document.querySelector(s);
const KEY = 'reprank';
let db;
try { db = JSON.parse(localStorage.getItem(KEY)); } catch {}
const fresh = () => ({ profile: { sex: 'm', bw: '' }, log: [], phys: [] });
db = { ...fresh(), ...db };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch {} renderMe(); renderList(); };

const badge = (s) => { const t = tierOf(s); return `<span class="badge" style="background:${t.color}">${t.name}</span>`; };
const fmtTop = (s) => { const p = topPercent(s); return p < 1 ? p.toFixed(1) : Math.round(p); };
const best = () => { const m = {}; for (const e of db.log) if (!(m[e.id] >= e.s)) m[e.id] = e.s; return m; };
const overall = () => { const b = Object.values(best()); return b.length ? b.reduce((a, x) => a + x, 0) / b.length : null; };
const date = (t) => new Date(t).toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' });

// ---- tabs ----
document.querySelectorAll('nav button').forEach((b) => (b.onclick = () => {
  document.querySelectorAll('nav button, .tab').forEach((e) => e.classList.remove('active'));
  b.classList.add('active');
  $('#tab-' + b.dataset.tab).classList.add('active');
  if (b.dataset.tab !== 'cam') stopCam(false);
}));

// ---- exercise list ----
let cat = 'הכל';
$('#cats').innerHTML = ['הכל', ...new Set(EXERCISES.map((e) => e.cat))].map((c) => `<button class="${c === cat ? 'on' : ''}">${c}</button>`).join('');
$('#cats').onclick = (e) => {
  if (e.target.tagName !== 'BUTTON') return;
  cat = e.target.textContent;
  [...$('#cats').children].forEach((b) => b.classList.toggle('on', b === e.target));
  renderList();
};
$('#search').oninput = renderList;
function renderList() {
  const q = $('#search').value.trim().toLowerCase(), b = best();
  const rows = EXERCISES.filter((e) => (cat === 'הכל' || e.cat === cat) && (!q || `${e.he} ${e.en}`.toLowerCase().includes(q)));
  $('#list').innerHTML = rows.map((e) => `<li data-id="${e.id}" tabindex="0"><span>${e.he}<span class="en">${e.en}</span></span>${b[e.id] != null ? badge(b[e.id]) : ''}</li>`).join('')
    || '<li class="muted">לא נמצא תרגיל</li>';
}
$('#list').onclick = (e) => { const li = e.target.closest('li[data-id]'); if (li) openLift(li.dataset.id); };
$('#list').onkeydown = (e) => { if (e.key === 'Enter') $('#list').onclick(e); };

// ---- rank dialog ----
let cur;
function resultCard(ex, v) {
  const s = score(ex, v), t = tierOf(s), n = nextTier(s);
  let next = 'הדרגה הגבוהה ביותר 👑';
  if (n) {
    const need = n.min * stdFor(ex, v.sex) * (ex.type === 'w' ? v.bw : 1);
    next = ex.type === 'w'
      ? `ל${n.name}: 1RM של ${Math.ceil(need)} ק״ג (עכשיו ${Math.round(oneRM(v.weight, v.reps))})`
      : `ל${n.name}: ${Math.ceil(need)} ${ex.type === 't' ? 'שניות' : 'חזרות'}`;
  }
  return `<div class="result" style="--c:${t.color}"><div class="tier">${t.name}</div>
    <div>טופ ${fmtTop(s)}% מהמתאמנים · ציון ${s.toFixed(2)}</div>
    <div class="bar"><i style="width:${Math.min(100, (s / 1.8) * 100)}%"></i></div><div class="muted">${next}</div></div>`;
}
function openLift(id) {
  cur = byId(id);
  $('#liftName').textContent = cur.he;
  $('#liftEn').textContent = cur.en;
  const f = cur.type === 'w' ? [['weight', 'משקל (ק״ג)'], ['reps', 'חזרות']] : [['reps', cur.type === 't' ? 'שניות' : 'חזרות']];
  $('#liftFields').innerHTML = f.map(([n, l]) => `<label class="field">${l}<input name="${n}" type="number" inputmode="decimal" min="${n === 'reps' ? 1 : 0}" step="any" required></label>`).join('');
  $('#liftBw').value = db.profile.bw;
  $('#liftSex').value = db.profile.sex;
  $('#liftResult').innerHTML = '';
  $('#lift').returnValue = '';
  $('#lift').showModal();
}
const liftInput = () => {
  const fd = new FormData($('#liftForm'));
  return { weight: +fd.get('weight') || 0, reps: +fd.get('reps') || 0, bw: +$('#liftBw').value, sex: $('#liftSex').value };
};
$('#liftForm').oninput = () => { const v = liftInput(); $('#liftResult').innerHTML = v.reps > 0 && v.bw > 0 ? resultCard(cur, v) : ''; };
$('#lift').onclose = () => {
  if ($('#lift').returnValue !== 'save') return;
  const v = liftInput();
  db.profile = { bw: v.bw, sex: v.sex };
  const d = cur.type === 'w' ? `${v.weight} ק״ג × ${v.reps}` : `${v.reps} ${cur.type === 't' ? 'שנ׳' : 'חזרות'}`;
  db.log.push({ id: cur.id, s: score(cur, v), d, t: Date.now() });
  save();
};

// ---- profile ----
$('#sex').onchange = () => { db.profile.sex = $('#sex').value; save(); };
$('#bw').onchange = () => { db.profile.bw = +$('#bw').value || ''; save(); };
$('#clear').onclick = () => { if (confirm('למחוק את כל הדירוגים וההיסטוריה? אי אפשר לשחזר.')) { db = fresh(); save(); } };
function renderMe() {
  const o = overall(), b = best(), ph = db.phys.at(-1);
  $('#sex').value = db.profile.sex;
  $('#bw').value = db.profile.bw;
  $('#overall').innerHTML = o == null ? '' : badge(o);
  $('#meRank').innerHTML = o == null ? '<p class="muted">עוד אין דירוגים — בחרו תרגיל בלשונית "דירוג".</p>'
    : `<h2>ראנק כללי</h2><div class="result" style="--c:${tierOf(o).color}"><div class="tier">${tierOf(o).name}</div>
       <div>ממוצע של ${Object.keys(b).length} תרגילים · טופ ${fmtTop(o)}%</div></div>`;
  if (ph) $('#meRank').innerHTML += `<p>פיזיק אחרון: <b>${ph.score}/100</b> ${badge(ph.score / 55)} <span class="muted">${date(ph.t)}</span></p>`;
  $('#bests').innerHTML = Object.entries(b).sort((x, y) => y[1] - x[1])
    .map(([id, s]) => `<li><span>${byId(id)?.he ?? id}</span>${badge(s)}</li>`).join('') || '<li class="muted">אין עדיין</li>';
  $('#hist').innerHTML = db.log.slice(-40).reverse()
    .map((e) => `<li><span>${date(e.t)} · ${byId(e.id)?.he ?? e.id} <span class="en">${e.d}</span></span>${badge(e.s)}</li>`).join('') || '<li class="muted">אין עדיין</li>';
}

// ---- pose model (MediaPipe, loaded on first use) ----
const V = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
let vision, files;
async function landmarker(opts) {
  vision ??= await import(V);
  files ??= await vision.FilesetResolver.forVisionTasks(V + '/wasm');
  const make = (delegate) => vision.PoseLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: MODEL, delegate }, numPoses: 1, ...opts });
  try { return await make('GPU'); } catch { return make('CPU'); }
}
async function openCam(video, facing) {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('הדפדפן לא תומך במצלמה (צריך https)');
  video.srcObject = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 720 }, height: { ideal: 1280 } }, audio: false });
  await video.play();
  video.parentElement.classList.toggle('mirror', facing === 'user');
}
const closeCam = (video) => { video.srcObject?.getTracks().forEach((t) => t.stop()); video.srcObject = null; };

const SIDE = { sh: 11, el: 13, wr: 15, hip: 23, kn: 25, an: 27 }; // right side = index + 1
function toPose(lms, aspect) {
  const pt = (i) => ({ x: lms[i].x * aspect, y: lms[i].y, v: lms[i].visibility ?? 1 });
  const side = (off) => Object.fromEntries(Object.entries(SIDE).map(([k, i]) => [k, pt(i + off)]));
  const L = side(0), R = side(1), vis = (s) => Object.values(s).reduce((a, p) => a + p.v, 0) / 6;
  const s = vis(L) >= vis(R) ? L : R;
  return vis(s) < 0.5 ? null : { L, R, s, nose: pt(0) };
}

// ---- camera rep counter ----
let camKey = 'pushup', facing = 'user', running = false, counter, videoLm, raf;
$('#camEx').innerHTML = Object.entries(CAM).map(([k, c]) => `<button data-k="${k}">${c.he}</button>`).join('');
function pickCam(k) {
  camKey = k;
  [...$('#camEx').children].forEach((b) => b.classList.toggle('on', b.dataset.k === k));
  $('#camHint').textContent = CAM[k].hint;
  $('#camW').hidden = !CAM[k].weighted;
}
pickCam(camKey);
$('#camEx').onclick = (e) => { if (e.target.dataset.k && !running) pickCam(e.target.dataset.k); };
$('#camStart').onclick = () => (running ? stopCam(true) : startCam());
$('#camFlip').onclick = async () => {
  facing = facing === 'user' ? 'environment' : 'user';
  if (running) { closeCam($('#video')); await openCam($('#video'), facing); }
};
const speak = (t) => { try { speechSynthesis.cancel(); speechSynthesis.speak(new SpeechSynthesisUtterance(t)); } catch {} };

async function startCam() {
  const btn = $('#camStart'), video = $('#video'), cv = $('#overlay'), ctx = cv.getContext('2d');
  btn.disabled = true;
  btn.textContent = 'טוען מודל…';
  try {
    videoLm ??= await landmarker({ runningMode: 'VIDEO' });
    await openCam(video, facing);
  } catch (err) {
    $('#camResult').innerHTML = `<p class="muted">לא הצלחתי להפעיל: ${err.message}</p>`;
    btn.disabled = false;
    btn.textContent = 'התחל';
    return;
  }
  counter = new RepCounter(CAM[camKey]);
  running = true;
  btn.disabled = false;
  btn.textContent = 'סיים';
  $('#repN').textContent = '0';
  $('#repForm').textContent = '';
  $('#repTip').textContent = 'היכנסו לפריים';
  $('#camResult').innerHTML = '';
  const draw = new vision.DrawingUtils(ctx);
  let last = -1;
  const loop = () => {
    if (!running) return;
    raf = requestAnimationFrame(loop);
    if (!video.videoWidth || video.currentTime === last) return;
    last = video.currentTime;
    if (cv.width !== video.videoWidth) { cv.width = video.videoWidth; cv.height = video.videoHeight; }
    const r = videoLm.detectForVideo(video, performance.now());
    ctx.clearRect(0, 0, cv.width, cv.height);
    const lms = r.landmarks[0];
    if (!lms) return;
    draw.drawConnectors(lms, vision.PoseLandmarker.POSE_CONNECTIONS, { color: '#3fd6c0', lineWidth: 4 });
    draw.drawLandmarks(lms, { color: '#fff', radius: 3 });
    const p = toPose(lms, cv.width / cv.height);
    if (!p) { $('#repTip').textContent = 'לא רואה את כל הגוף'; return; }
    if ($('#repTip').textContent === 'לא רואה את כל הגוף' || $('#repTip').textContent === 'היכנסו לפריים') $('#repTip').textContent = '';
    const rep = counter.update(p, performance.now() / 1000);
    if (!rep) return;
    $('#repN').textContent = counter.reps.length;
    $('#repForm').textContent = `פורם ${rep.score}%`;
    $('#repTip').textContent = rep.tip;
    speak(String(counter.reps.length));
  };
  loop();
}

function stopCam(show) {
  if (!running) return;
  running = false;
  cancelAnimationFrame(raf);
  closeCam($('#video'));
  $('#overlay').getContext('2d').clearRect(0, 0, 1e4, 1e4);
  $('#camStart').textContent = 'התחל';
  $('#repTip').textContent = '';
  if (!show) return;
  const c = CAM[camKey], ex = byId(c.db), n = counter.reps.length, f = counter.form;
  if (!n) { $('#camResult').innerHTML = '<p class="muted">לא נספרו חזרות. ודאו שכל הגוף בפריים ושהתנועה מלאה.</p>'; return; }
  const tips = Object.entries(counter.reps.reduce((m, r) => (r.tip && (m[r.tip] = (m[r.tip] || 0) + 1), m), {}))
    .sort((a, b) => b[1] - a[1]).slice(0, 2).map(([t, k]) => `<li>${t} <span class="muted">(${k} חזרות)</span></li>`).join('');
  const w = +$('#camWeight').value;
  let rank = '';
  if (c.weighted && !w) rank = '<p class="muted">הזינו משקל לפני ההתחלה כדי לקבל גם דירוג.</p>';
  else if (c.weighted && !db.profile.bw) rank = '<p class="muted">הזינו משקל גוף בלשונית "אני" כדי לקבל דירוג.</p>';
  else {
    const v = { weight: w, reps: n, bw: +db.profile.bw, sex: db.profile.sex };
    rank = `<h2>דירוג: ${ex.he}</h2>${resultCard(ex, v)}`;
    db.log.push({ id: ex.id, s: score(ex, v), d: `מצלמה: ${c.weighted ? w + ' ק״ג × ' : ''}${n} חזרות · פורם ${f}%`, t: Date.now() });
    save();
  }
  $('#camResult').innerHTML = `<div class="card"><div class="big">${n} חזרות</div><div>פורם: <b>${f}% (${grade(f)})</b></div>
    ${tips ? `<ul>${tips}</ul>` : '<p class="muted">פורם נקי 💪</p>'}</div>${rank}`;
}

// ---- physique ----
let physLm;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
$('#physSnap').onclick = async () => {
  const btn = $('#physSnap'), video = $('#physVideo');
  btn.disabled = true;
  try {
    $('#physCanvas').getContext('2d').clearRect(0, 0, 1e4, 1e4);
    await openCam(video, 'user');
    for (let i = 10; i > 0; i--) { $('#physCount').textContent = i; await sleep(1000); }
    $('#physCount').textContent = '';
    const cv = document.createElement('canvas');
    cv.width = video.videoWidth;
    cv.height = video.videoHeight;
    cv.getContext('2d').drawImage(video, 0, 0);
    closeCam(video);
    await analyze(cv);
  } catch (err) {
    closeCam(video);
    $('#physCount').textContent = '';
    $('#physResult').innerHTML = `<p class="muted">${err.message}</p>`;
  }
  btn.disabled = false;
};
$('#physFile').onchange = async (e) => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  try {
    const bmp = await createImageBitmap(f), k = Math.min(1, 1280 / bmp.height);
    const cv = document.createElement('canvas');
    cv.width = Math.round(bmp.width * k);
    cv.height = Math.round(bmp.height * k);
    cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
    await analyze(cv);
  } catch (err) { $('#physResult').innerHTML = `<p class="muted">${err.message}</p>`; }
};
const PHYS_FAIL = 'לא הצלחתי למדוד. עמדו מול המצלמה, כל הגוף בפריים, ידיים מעט מורחקות מהגוף.';
async function analyze(src) {
  $('#physResult').innerHTML = '<p class="muted">מנתח…</p>';
  physLm ??= await landmarker({ runningMode: 'IMAGE', outputSegmentationMasks: true });
  const r = physLm.detect(src), lm = r.landmarks[0], mask = r.segmentationMasks?.[0];
  if (!lm || !mask) { mask?.close(); throw new Error(PHYS_FAIL); }
  const W = mask.width, H = mask.height, res = measurePhysique(lm, mask.getAsFloat32Array(), W, H, db.profile.sex);
  mask.close();
  const out = $('#physCanvas'), ctx = out.getContext('2d');
  out.width = W;
  out.height = H;
  ctx.drawImage(src, 0, 0, W, H);
  if (!res) throw new Error(PHYS_FAIL);
  ctx.lineWidth = Math.max(3, W / 150);
  for (const [k, c] of [['shoulders', '#3fd6c0'], ['waist', '#ff4d5e'], ['hips', '#f2c230']]) {
    const row = res.rows[k];
    ctx.strokeStyle = c;
    ctx.beginPath(); ctx.moveTo(row.a, row.y); ctx.lineTo(row.b, row.y); ctx.stroke();
  }
  db.phys.push({ score: res.score, swr: +res.swr.toFixed(2), t: Date.now() });
  save();
  const t = tierOf(res.score / 55), ideal = db.profile.sex === 'f' ? 1.4 : 1.6;
  const tip = res.swr < ideal - 0.15 ? 'כדי לשפר V: כתפיים צדדיות (הרחקות), מתח רחב וחתירות, ולהקטין היקף מותניים.'
    : res.sym < 0.9 ? 'יש חוסר סימטריה — ודאו שאתם עומדים ישר מול המצלמה, ואם זה נשאר, עבדו חד-צדדי.' : 'פרופורציות מצוינות.';
  $('#physResult').innerHTML = `<div class="result" style="--c:${t.color}"><div class="tier">${t.name}</div>
    <div class="big">${res.score}/100</div>
    <div>כתפיים÷מותניים: <b>${res.swr.toFixed(2)}</b> <span class="muted">(אידיאל ~${ideal})</span> · סימטריה: <b>${Math.round(res.sym * 100)}%</b>
    ${db.profile.sex === 'f' ? ` · מותניים÷ירכיים: <b>${res.whr.toFixed(2)}</b>` : ''}</div>
    <p class="muted">${tip}<br>מודד פרופורציות מהצללית בלבד — לא מסת שריר או אחוז שומן.</p></div>`;
}

renderList();
renderMe();
navigator.serviceWorker?.register('sw.js');
