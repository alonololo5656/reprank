import { EXERCISES, byId, score, tierOf, nextTier, topPercent, stdFor, oneRM, CAM, RepCounter, grade, measurePhysique, TIERS, MUSCLES, muscleScores } from './core.js';

const $ = (s) => document.querySelector(s);
const KEY = 'reprank';
let db;
try { db = JSON.parse(localStorage.getItem(KEY)); } catch {}
const fresh = () => ({ profile: { sex: 'm', bw: '' }, log: [], phys: [] });
db = { ...fresh(), ...db };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch {} renderBody(); renderList(); };

const tag = (s) => {
  if (s == null) return '<span class="tag none">לא דורג</span>';
  const t = tierOf(s);
  return `<span class="tag${t.light ? ' light' : ''}" style="background:linear-gradient(150deg, color-mix(in oklab, ${t.hi} 40%, ${t.color}), ${t.color} 50%, ${t.lo})">${t.name}</span>`;
};
const sheen = (t) => `linear-gradient(150deg, ${t.hi}, ${t.color} 48%, ${t.lo})`;
const fmtTop = (s) => { const p = topPercent(s); return p < 1 ? p.toFixed(1) : Math.round(p); };
const best = () => { const m = {}; for (const e of db.log) if (!(m[e.id] >= e.s)) m[e.id] = e.s; return m; };
const date = (t) => new Date(t).toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' });
// Weight of the score numeral follows the score itself: a stronger body prints heavier.
const weightFor = (s) => Math.round(300 + Math.min(1, s / 1.8) * 600);

// ---- tabs ----
function showTab(name) {
  document.querySelectorAll('nav button').forEach((b) => b.classList.toggle('active', b.dataset.tab === name));
  document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t.id === 'tab-' + name));
  if (name !== 'cam') stopCam(false);
  scrollTo(0, 0);
}
document.querySelectorAll('nav button').forEach((b) => (b.onclick = () => showTab(b.dataset.tab)));

// ---- body chart ----
// Stylised figure on a 100×184 grid. Each muscle is a set of flat shapes filled with its rank colour.
const SKIN = `<circle cx="50" cy="13" r="9"/><rect x="45" y="20" width="10" height="9"/><rect x="34" y="28" width="32" height="60" rx="8"/>
  <rect x="35" y="80" width="30" height="16" rx="6"/><circle cx="18" cy="95" r="4"/><circle cx="82" cy="95" r="4"/>
  <rect x="35" y="88" width="14" height="50" rx="7"/><rect x="51" y="88" width="14" height="50" rx="7"/>
  <rect x="37" y="136" width="10" height="42" rx="5"/><rect x="53" y="136" width="10" height="42" rx="5"/>
  <ellipse cx="42" cy="180" rx="6" ry="2.6"/><ellipse cx="58" cy="180" rx="6" ry="2.6"/>`;
const SHAPES = {
  front: {
    shoulders: '<ellipse cx="29" cy="37" rx="8" ry="7"/><ellipse cx="71" cy="37" rx="8" ry="7"/>',
    chest: '<rect x="36.5" y="31" width="13" height="16" rx="4"/><rect x="50.5" y="31" width="13" height="16" rx="4"/>',
    biceps: '<ellipse cx="23" cy="55" rx="5" ry="10"/><ellipse cx="77" cy="55" rx="5" ry="10"/>',
    forearms: '<ellipse cx="19.5" cy="79" rx="4.3" ry="12"/><ellipse cx="80.5" cy="79" rx="4.3" ry="12"/>',
    core: '<rect x="41.5" y="49" width="8" height="10" rx="2.5"/><rect x="50.5" y="49" width="8" height="10" rx="2.5"/><rect x="41.5" y="60" width="8" height="10" rx="2.5"/><rect x="50.5" y="60" width="8" height="10" rx="2.5"/><rect x="41.5" y="71" width="8" height="12" rx="2.5"/><rect x="50.5" y="71" width="8" height="12" rx="2.5"/><rect x="35.5" y="51" width="4.5" height="28" rx="2.2"/><rect x="60" y="51" width="4.5" height="28" rx="2.2"/>',
    quads: '<rect x="35" y="92" width="14" height="42" rx="7"/><rect x="51" y="92" width="14" height="42" rx="7"/>',
    calves: '<rect x="37.5" y="141" width="9" height="32" rx="4.5"/><rect x="53.5" y="141" width="9" height="32" rx="4.5"/>',
  },
  back: {
    traps: '<path d="M50 22 L66 33 L57 49 L43 49 L34 33 Z"/>',
    shoulders: '<ellipse cx="29" cy="37" rx="8" ry="7"/><ellipse cx="71" cy="37" rx="8" ry="7"/>',
    lats: '<path d="M36 40 L42.5 51 L48.5 70 L40 72 L35 56 Z"/><path d="M64 40 L57.5 51 L51.5 70 L60 72 L65 56 Z"/>',
    triceps: '<ellipse cx="23" cy="55" rx="5" ry="10"/><ellipse cx="77" cy="55" rx="5" ry="10"/>',
    forearms: '<ellipse cx="19.5" cy="79" rx="4.3" ry="12"/><ellipse cx="80.5" cy="79" rx="4.3" ry="12"/>',
    lowerback: '<rect x="43" y="66" width="14" height="18" rx="3"/>',
    glutes: '<ellipse cx="43" cy="95" rx="8" ry="9"/><ellipse cx="57" cy="95" rx="8" ry="9"/>',
    hamstrings: '<rect x="35" y="106" width="14" height="32" rx="7"/><rect x="51" y="106" width="14" height="32" rx="7"/>',
    calves: '<ellipse cx="42" cy="157" rx="6" ry="15"/><ellipse cx="58" cy="157" rx="6" ry="15"/>',
  },
};
// Order of the muscle list under the figures.
const ORDER = [
  ['chest', 'front', 43, 39], ['shoulders', 'front', 29, 37], ['biceps', 'front', 23, 55], ['forearms', 'front', 19.5, 79],
  ['core', 'front', 50, 66], ['quads', 'front', 42, 112], ['calves', 'front', 42, 157],
  ['traps', 'back', 50, 34], ['lats', 'back', 39, 56], ['triceps', 'back', 77, 55], ['lowerback', 'back', 50, 75],
  ['glutes', 'back', 43, 95], ['hamstrings', 'back', 58, 122],
];
// Shared SVG defs: a lit-from-above sheen per rank, and a hatch for muscles not ranked yet.
const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${TIERS.map((t, i) =>
  `<linearGradient id="t${i}" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="${t.hi}"/><stop offset=".55" stop-color="${t.color}"/><stop offset="1" stop-color="${t.lo}"/></linearGradient>`).join('')}
  <pattern id="hatch" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3" height="3" fill="#cfd2ce"/><rect width="1" height="3" fill="#a8aca7"/></pattern></defs></svg>`;
function figure(side, ms) {
  const parts = Object.entries(SHAPES[side]).map(([m, s]) => {
    const t = ms[m] == null ? null : tierOf(ms[m]);
    return `<g fill="${t ? `url(#t${TIERS.indexOf(t)})` : 'url(#hatch)'}"><title>${MUSCLES[m].he}: ${t ? t.name : 'לא דורג'}</title>${s}</g>`;
  }).join('');
  return `<figure><svg viewBox="0 0 100 184" role="img" aria-label="${side === 'front' ? 'מלפנים' : 'מאחור'}"><g fill="var(--paper-2)">${SKIN}</g>${parts}</svg>
    <figcaption>${side === 'front' ? 'מלפנים' : 'מאחור'}</figcaption></figure>`;
}
function renderBody() {
  const b = best(), ms = muscleScores(b), ranked = Object.values(ms).filter((s) => s != null);
  const o = ranked.length ? ranked.reduce((a, x) => a + x, 0) / ranked.length : null;
  $('#overall').className = o == null ? 'overall empty' : 'overall';
  $('#overall').innerHTML = o == null
    ? 'עוד אין דירוגים. דרגו תרגיל בלשונית "תרגילים" או ספרו חזרות במצלמה, והשרירים יתמלאו בצבע הדרגה.'
    : `<div><span class="tiername"><i class="swatch" style="background:${sheen(tierOf(o))}"></i>${tierOf(o).name}</span>
       <span class="sub">${ranked.length} מתוך 13 שרירים · טופ ${fmtTop(o)}% (הערכה)</span></div>
       <span class="num" style="font-variation-settings:'wght' ${weightFor(o)}">${o.toFixed(2)}</span>`;
  $('#figures').innerHTML = DEFS + figure('front', ms) + figure('back', ms);
  $('#legend').innerHTML = TIERS.map((t) => `<span><i style="background:${sheen(t)}"></i>${t.name}</span>`).join('') + '<span><i class="unranked"></i>לא דורג</span>';
  $('#key').innerHTML = ORDER.map(([m]) => `<li><span class="name">${MUSCLES[m].he}</span><span class="lead"></span>${tag(ms[m])}</li>`).join('');
  $('#sex').value = db.profile.sex;
  $('#bw').value = db.profile.bw;
  const ph = db.phys.at(-1);
  $('#physLast').innerHTML = ph ? `פיזיק אחרון: <b>${ph.score}/100</b> ${tag(ph.score / 55)} · ${date(ph.t)}` : '';
  $('#hist').innerHTML = db.log.slice(-40).reverse()
    .map((e) => `<li><span>${byId(e.id)?.he ?? e.id}<span class="en">${date(e.t)} · ${e.d}</span></span>${tag(e.s)}</li>`).join('')
    || '<li class="empty">אין עדיין.</li>';
}

// ---- exercise list ----
let cat = 'all';
$('#cats').innerHTML = [['all', 'הכל'], ...ORDER.map(([m]) => [m, MUSCLES[m].he])].map(([k, l]) => `<button data-c="${k}">${l}</button>`).join('');
function pickCat(k) {
  cat = k;
  [...$('#cats').children].forEach((b) => b.classList.toggle('on', b.dataset.c === k));
  renderList();
}
$('#cats').onclick = (e) => { if (e.target.dataset.c) pickCat(e.target.dataset.c); };
$('#search').oninput = renderList;
function renderList() {
  const q = $('#search').value.trim().toLowerCase(), b = best();
  const ids = cat === 'all' ? null : new Set(MUSCLES[cat].ids);
  const rows = EXERCISES.filter((e) => (!ids || ids.has(e.id)) && (!q || `${e.he} ${e.en}`.toLowerCase().includes(q)));
  $('#list').innerHTML = rows.map((e) => `<li data-id="${e.id}" tabindex="0" role="button"><span>${e.he}<span class="en">${e.en}</span></span>${b[e.id] != null ? tag(b[e.id]) : ''}</li>`).join('')
    || '<li class="empty">לא נמצא תרגיל. נסו מילה אחרת או "הכל".</li>';
}
$('#list').onclick = (e) => { const li = e.target.closest('li[data-id]'); if (li) openLift(li.dataset.id); };
$('#list').onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#list').onclick(e); } };

// ---- rank dialog ----
let cur;
function resultCard(ex, v) {
  const s = score(ex, v), t = tierOf(s), n = nextTier(s), idx = TIERS.indexOf(t);
  let next = 'הדרגה הגבוהה ביותר.';
  if (n) {
    const need = n.min * stdFor(ex, v.sex) * (ex.type === 'w' ? v.bw : 1);
    next = ex.type === 'w'
      ? `ל${n.name} צריך 1RM של ${Math.ceil(need)} ק״ג (עכשיו ${Math.round(oneRM(v.weight, v.reps))}).`
      : `ל${n.name} צריך ${Math.ceil(need)} ${ex.type === 't' ? 'שניות' : 'חזרות'}.`;
  }
  return `<div class="result" style="--c:${t.color}"><div class="tierline"><span class="tiername"><i class="swatch" style="background:${sheen(t)}"></i>${t.name}</span><span class="score">ציון ${s.toFixed(2)} · טופ ${fmtTop(s)}%</span></div>
    <div class="scale" aria-hidden="true">${TIERS.map((x, i) => `<i class="${i <= idx ? 'hit' : ''}" style="background:${sheen(x)}"></i>`).join('')}</div><p>${next}</p></div>`;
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
// Two taps instead of confirm(): some browsers and installed web apps silently block native dialogs.
let armed;
$('#clear').onclick = () => {
  const btn = $('#clear');
  if (!armed) {
    btn.textContent = 'לחצו שוב למחיקה סופית (אי אפשר לשחזר)';
    btn.classList.add('armed');
    armed = setTimeout(() => { armed = null; btn.textContent = 'מחיקת כל הנתונים'; btn.classList.remove('armed'); }, 4000);
    return;
  }
  clearTimeout(armed);
  armed = null;
  db = fresh();
  save();
  btn.textContent = 'הנתונים נמחקו';
  btn.classList.remove('armed');
  setTimeout(() => (btn.textContent = 'מחיקת כל הנתונים'), 2500);
};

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
const IN_APP = /Instagram|FBAN|FBAV|Line\/|TikTok|Snapchat/i.test(navigator.userAgent);
const CAM_ERR = {
  NotAllowedError: 'הגישה למצלמה חסומה. אשרו מצלמה לאתר: בכרום — המנעול ליד הכתובת ← הרשאות ← מצלמה; באייפון — הגדרות ← Safari ← מצלמה ← אפשר.',
  NotFoundError: 'לא נמצאה מצלמה במכשיר.',
  NotReadableError: 'המצלמה תפוסה על ידי אפליקציה אחרת. סגרו אותה ונסו שוב.',
};
async function openCam(video, facing) {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error(IN_APP ? 'פתחו את האתר בכרום או ספארי — דפדפן פנימי של אפליקציה חוסם מצלמה.' : 'הדפדפן לא תומך במצלמה.');
  let stream;
  // Widest view: the sensor's native 4:3 frame (16:9 or portrait sizes crop the sides), and on the
  // back camera the ultra-wide lens when the phone has one. Looser constraints are the fallback.
  const wide = { aspectRatio: { ideal: 4 / 3 }, width: { ideal: 1280 }, resizeMode: { ideal: 'none' } };
  const tries = [{ facingMode: facing, ...wide }, { facingMode: facing }, true];
  if (facing === 'environment') {
    const ultra = await ultraWideId();
    if (ultra) tries.unshift({ deviceId: { exact: ultra }, ...wide });
  }
  for (const video of tries) {
    try { stream = await navigator.mediaDevices.getUserMedia({ video, audio: false }); break; } catch (err) {
      if (err.name !== 'OverconstrainedError' && err.name !== 'NotReadableError' && err.name !== 'NotFoundError' || video === true) {
        throw new Error((CAM_ERR[err.name] ?? err.message) + (IN_APP ? ' אם פתחתם מתוך אפליקציה — פתחו בכרום או ספארי.' : ''));
      }
    }
  }
  // Zoom all the way out where the browser exposes zoom (Android Chrome).
  const track = stream.getVideoTracks()[0], zoom = track.getCapabilities?.().zoom;
  if (zoom) await track.applyConstraints({ advanced: [{ zoom: zoom.min }] }).catch(() => {});
  video.srcObject = stream;
  await video.play();
  fitStage(video);
  video.parentElement.classList.toggle('mirror', facing === 'user');
}
// Labels are only readable after permission was granted once; until then this finds nothing.
async function ultraWideId() {
  try {
    const cams = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput');
    return cams.find((d) => /ultra|0[.,]5|wide/i.test(d.label) && !/front|user/i.test(d.label))?.deviceId;
  } catch { return null; }
}
// Size the frame to the camera's own shape so nothing is letterboxed or cropped.
const fitStage = (video) => { if (video.videoWidth) video.parentElement.style.aspectRatio = `${video.videoWidth} / ${video.videoHeight}`; };
const closeCam = (video) => {
  video.srcObject?.getTracks().forEach((t) => t.stop());
  video.srcObject = null;
  if (video.src) { URL.revokeObjectURL(video.src); video.removeAttribute('src'); video.load(); }
};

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
  if (running && $('#video').srcObject) { closeCam($('#video')); await openCam($('#video'), facing); }
};
const speak = (t) => { try { speechSynthesis.cancel(); speechSynthesis.speak(new SpeechSynthesisUtterance(t)); } catch {} };

$('#camFile').onchange = (e) => { const f = e.target.files[0]; e.target.value = ''; if (f && !running) startCam(f); };
async function startCam(file) {
  const btn = $('#camStart'), video = $('#video'), cv = $('#overlay'), ctx = cv.getContext('2d');
  btn.disabled = true;
  $('#camResult').innerHTML = '';
  try {
    // Camera first so the preview shows at once; the model (a few MB) loads while you get in position.
    if (file) {
      video.src = URL.createObjectURL(file);
      video.parentElement.classList.remove('mirror');
    } else await openCam(video, facing);
    $('#repTip').textContent = 'טוען מודל…';
    videoLm ??= await landmarker({ runningMode: 'VIDEO' });
    if (file) { video.currentTime = 0; await video.play(); fitStage(video); video.onended = () => stopCam(true); }
  } catch (err) {
    closeCam(video);
    $('#repTip').textContent = '';
    $('#camResult').innerHTML = `<p class="error">${err.message}</p>`;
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
    draw.drawConnectors(lms, vision.PoseLandmarker.POSE_CONNECTIONS, { color: '#eceee9', lineWidth: 4 });
    draw.drawLandmarks(lms, { color: '#b3202a', radius: 3 });
    const p = toPose(lms, cv.width / cv.height);
    if (!p) { $('#repTip').textContent = 'לא רואה את כל הגוף'; return; }
    if ($('#repTip').textContent === 'לא רואה את כל הגוף' || $('#repTip').textContent === 'היכנסו לפריים') $('#repTip').textContent = '';
    const rep = counter.update(p, file ? video.currentTime : performance.now() / 1000);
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
  if (!n) { $('#camResult').innerHTML = '<p class="error">לא נספרו חזרות. ודאו שכל הגוף בפריים ושהתנועה מלאה.</p>'; return; }
  const tips = Object.entries(counter.reps.reduce((m, r) => (r.tip && (m[r.tip] = (m[r.tip] || 0) + 1), m), {}))
    .sort((a, b) => b[1] - a[1]).slice(0, 2).map(([t, k]) => `<li>${t} (${k} חזרות)</li>`).join('');
  const w = +$('#camWeight').value;
  let rank = '';
  if (c.weighted && !w) rank = '<p class="note">הזינו משקל לפני ההתחלה כדי לקבל גם דירוג.</p>';
  else if (c.weighted && !db.profile.bw) rank = '<p class="note">הזינו משקל גוף בלשונית "גוף" כדי לקבל דירוג.</p>';
  else {
    const v = { weight: w, reps: n, bw: +db.profile.bw, sex: db.profile.sex };
    rank = resultCard(ex, v);
    db.log.push({ id: ex.id, s: score(ex, v), d: `מצלמה: ${c.weighted ? w + ' ק״ג × ' : ''}${n} חזרות · פורם ${f}%`, t: Date.now() });
    save();
  }
  $('#camResult').innerHTML = `<div class="result"><div class="tierline"><span class="big">${n} חזרות</span><span class="score">פורם ${f}% · ${grade(f)}</span></div>
    ${tips ? `<ul class="note">${tips}</ul>` : '<p>פורם נקי.</p>'}</div>${rank}`;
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
    $('#physResult').innerHTML = `<p class="error">${err.message}</p>`;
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
  } catch (err) { $('#physResult').innerHTML = `<p class="error">${err.message}</p>`; }
};
const PHYS_FAIL = 'לא הצלחתי למדוד. עמדו מול המצלמה, כל הגוף בפריים, ידיים מעט מורחקות מהגוף.';
async function analyze(src) {
  $('#physResult').innerHTML = '<p class="note">מנתח…</p>';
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
  for (const [k, c] of [['shoulders', '#2e8a82'], ['waist', '#b3202a'], ['hips', '#c99a1e']]) {
    const row = res.rows[k];
    ctx.strokeStyle = c;
    ctx.beginPath(); ctx.moveTo(row.a, row.y); ctx.lineTo(row.b, row.y); ctx.stroke();
  }
  db.phys.push({ score: res.score, swr: +res.swr.toFixed(2), t: Date.now() });
  save();
  const t = tierOf(res.score / 55), ideal = db.profile.sex === 'f' ? 1.4 : 1.6;
  const tip = res.swr < ideal - 0.15 ? 'כדי לשפר V: כתפיים צדדיות (הרחקות), מתח רחב וחתירות, ולהקטין היקף מותניים.'
    : res.sym < 0.9 ? 'יש חוסר סימטריה — ודאו שאתם עומדים ישר מול המצלמה, ואם זה נשאר, עבדו חד-צדדי.' : 'פרופורציות מצוינות.';
  $('#physResult').innerHTML = `<div class="result" style="--c:${t.color}"><div class="tierline"><span class="tiername"><i class="swatch" style="background:${sheen(t)}"></i>${t.name}</span><span class="big">${res.score}<small>/100</small></span></div>
    <p>כתפיים÷מותניים <b>${res.swr.toFixed(2)}</b> (אידיאל ~${ideal}) · סימטריה <b>${Math.round(res.sym * 100)}%</b>${db.profile.sex === 'f' ? ` · מותניים÷ירכיים <b>${res.whr.toFixed(2)}</b>` : ''}</p>
    <p>${tip}</p><p>מודד פרופורציות מהצללית בלבד, לא מסת שריר או אחוז שומן.</p></div>`;
}

pickCat('all');
renderBody();
navigator.serviceWorker?.register('sw.js');
