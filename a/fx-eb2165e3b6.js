(function client(SK) {
const D = document, H = D.documentElement, W = window, RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MODES = ['sfx', 'music', 'off'], KEY = 'thamu.fx', SKEY = 'thamu-skin';
const GAME = W.FX_GAME != null ? !!W.FX_GAME : !!(W.FX_BG || W.FX_MUSIC || W.FX_BUDDY);
const txt = l => Array.isArray(l) ? l[/^en/i.test(H.lang) ? 1 : 0] : String(l == null ? '' : l);
const rnd = (a, b) => a + Math.random() * (b - a), any = a => a[Math.floor(Math.random() * a.length)];
let mode = W.FX_MUSIC_DEFAULT ? 'music' : 'sfx', ac, out, mus, duck, NB, th, pat, pat2, musT = 0, musOn = false, musSleep = false;
let beat = 0, pm = 1, I = .3, tr = 0, last = '', combo = 0, comboT = 0, cntL = 0, skin = 'classic', PAL;
SK = Object.assign(Object.create(null), SK);
try { const m = localStorage.getItem(KEY); if (MODES.includes(m) || m === 'mus') mode = m; const s = localStorage.getItem(SKEY); if (SK[s]) skin = s; } catch (e) {}
const sfxOn = () => mode === 'sfx' || mode === 'music', musWant = () => mode === 'music' || mode === 'mus';
H.dataset.skin = H.dataset.skf = skin;
if (!H.dataset.page) { const p = { home: 'home', desk: 'desk', owner: 'owner', grow: 'grow', clean: 'hk' }[W.FX_MUSIC]; if (p) H.dataset.page = p; }
const ctl = f => { try { const p = ac[f](); if (p && p.catch) p.catch(() => {}); } catch (e) {} };
const unlock = () => {
if (ac) { if (ac.state === 'suspended' && !D.hidden) ctl('resume'); return; }
const C = W.AudioContext || W.webkitAudioContext;
if (!C) return;
try { ac = new C(); } catch (e) { return; }
out = ac.createGain(); out.gain.value = .5;
const comp = ac.createDynamicsCompressor(); out.connect(comp); comp.connect(ac.destination);
sync();
};
const tone = (f, t, d, o = {}) => {
const g = ac.createGain(), s = ac.createOscillator(), at = ac.currentTime + t;
s.type = o.w || 'sine'; s.frequency.setValueAtTime(f * pm, at);
if (o.to) s.frequency.exponentialRampToValueAtTime(o.to * pm, at + d * .6);
g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(o.v || .1, at + (o.a || .006)); g.gain.exponentialRampToValueAtTime(.0001, at + d);
s.connect(g); g.connect(o.dest || out); s.start(at); s.stop(at + d + .05);
};
const noise = (t, d, v, type, f0, f1, dest) => {
if (!NB) { NB = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const x = NB.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; }
const n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), at = ac.currentTime + t;
n.buffer = NB; f.type = type; f.Q.value = 1.2; f.frequency.setValueAtTime(f0, at); if (f1) f.frequency.exponentialRampToValueAtTime(f1, at + d * .8);
g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(v, at + Math.min(.08, d * .3)); g.gain.exponentialRampToValueAtTime(.0001, at + d);
n.connect(f); f.connect(g); g.connect(dest || out); n.start(at, Math.random() * .5); n.stop(at + d + .05);
};
const bell = (f, t, d, v = .1, to) => { tone(f, t, d, { v, to }); tone(f * 2, t, d * .6, { v: v * .3, w: 'triangle', to: to && to * 2 }); };
const SFX = {
tap: () => bell(740, 0, .09, .08, 800),
tick: () => bell(1175, 0, .06, .06),
send: () => { bell(523, 0, .22, .1, 1047); bell(1568, .08, .2, .05); },
coin: () => { bell(988, 0, .09, .1); bell(1319, .07, .35, .1); },
win: () => [523, 659, 784, 1047].forEach((f, i) => bell(f, i * .075, .38, .09)),
level: () => { [392, 523, 659, 784, 1047].forEach((f, i) => bell(f, i * .07, .32, .08)); [523, 659, 784].forEach(f => tone(f, .38, 1.2, { v: .035, a: .06 })); },
whoosh: () => noise(0, .38, .12, 'bandpass', 300, 2400),
error: () => { tone(392, 0, .14, { v: .1, w: 'triangle', to: 370 }); tone(311, .12, .26, { v: .1, w: 'triangle', to: 294 }); },
primary: () => { bell(784, 0, .12, .09); bell(1175, .06, .24, .08); },
secondary: () => tone(660, 0, .07, { v: .08, w: 'triangle', to: 600 }),
nav: () => { tone(520, 0, .16, { v: .07, to: 880 }); noise(0, .14, .03, 'highpass', 2000); },
tab: () => { tone(1047, 0, .05, { v: .07, w: 'triangle' }); tone(1568, .03, .06, { v: .04 }); },
on: () => { bell(659, 0, .1, .08); bell(988, .06, .16, .08); },
off: () => { bell(880, 0, .1, .06); bell(587, .06, .14, .06); },
open: () => { tone(400, 0, .22, { v: .08, to: 900 }); bell(1319, .12, .2, .04); },
close: () => tone(800, 0, .16, { v: .07, to: 380 }),
copy: () => { tone(1568, 0, .04, { v: .06, w: 'triangle' }); tone(2093, .05, .06, { v: .06, w: 'triangle' }); },
wa: () => { [784, 1175, 1568].forEach((f, i) => bell(f, i * .05, .25, .08)); noise(.02, .25, .04, 'bandpass', 800, 3000); },
done: () => { bell(1047, 0, .08, .08); bell(1568, .05, .3, .08); },
undo: () => tone(700, 0, .2, { v: .08, w: 'triangle', to: 440 }),
hover: () => tone(1760, 0, .035, { v: .012 }),
cnt: () => tone(2093, 0, .03, { v: .02, w: 'triangle' }),
pop: () => tone(320, 0, .12, { v: .1, to: 960 }),
sparkle: () => [2637, 3136, 3951].forEach((f, i) => tone(f, i * .04, .12, { v: .025 })),
skin: () => ({
party: () => { for (const t of [0, .5]) for (const f of [466, 587]) tone(f, t, .45 + t, { v: .08, a: .02, w: 'sawtooth' }); noise(0, .3, .04, 'highpass', 3000); },
serious: () => { bell(1319, 0, 1.2, .07); bell(1047, .35, 1.4, .07); },
beach: () => { tone(500, 0, .6, { v: .1, to: 1600 }); tone(1600, .6, .4, { v: .08, to: 700 }); },
pixel: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * .05, .09, { v: .06, w: 'square' })),
}[skin] || SFX.level)(),
};
const haptic = () => { try { if (ac && navigator.vibrate) navigator.vibrate(12); } catch (e) {} };
const duckIt = () => {
if (!duck || !musOn) return;
const t = ac.currentTime; duck.gain.cancelScheduledValues(t); duck.gain.setValueAtTime(duck.gain.value, t); duck.gain.linearRampToValueAtTime(.35, t + .03); duck.gain.linearRampToValueAtTime(1, t + .6);
};
const STEP = [0, 2, 4, 7, 9, 12, 14, 16];
const play = name => {
let semi = 0;
if (name !== 'hover' && name !== 'cnt') last = name;
if (['send', 'tick', 'done', 'wa', 'coin'].includes(name)) { const n = Date.now(); combo = n - comboT < 4000 ? combo + 1 : 0; comboT = n; semi = STEP[Math.min(combo, 7)]; }
if (name === 'send' || name === 'win' || name === 'wa') haptic();
if (!sfxOn() || !ac || !SFX[name]) return;
pm = Math.pow(2, (semi + rnd(-.3, .3)) / 12);
if (name !== 'hover' && name !== 'cnt') duckIt();
try { SFX[name](); } catch (e) {}
pm = 1;
};
const MOOD = { happy: [520, .075, 1, 1.12], cheer: [640, .062, 1.2, 1.5], think: [360, .11, .6, .95], sleepy: [280, .15, .5, .85], wow: [580, .07, 1.5, 1.6] };
const babble = (text, mood) => {
if (!sfxOn() || !ac) return 0;
const [b, gap, sw, end] = MOOD[mood], syl = (text.match(/[㐀-鿿]|[aeiouy]+/gi) || ['a']).slice(0, 16);
duckIt();
syl.forEach((s, i) => {
const f = b * Math.pow(2, ((s.charCodeAt(0) * 7 + i * 3) % 9 - 4) * sw / 12), lst = i === syl.length - 1;
try { tone(f, i * gap, gap * .9, { v: .07, w: 'triangle', to: f * (lst ? end : 1.05) }); tone(f * 2.01, i * gap, gap * .5, { v: .02 }); } catch (e) {}
});
return syl.length * gap;
};
const N = n => 440 * Math.pow(2, (n + tr) / 12);
const LEAD = {
soft: (f, t, v) => tone(f, t, 1.4, { v, a: .03, dest: mus }),
box: (f, t, v) => { tone(f, t, 1.3, { v, dest: mus }); tone(f * 3, t, .35, { v: v * .2, dest: mus }); },
mallet: (f, t, v) => { tone(f, t, .6, { v, a: .004, dest: mus }); tone(f * 4, t, .1, { v: v * .25, dest: mus }); },
ep: (f, t, v) => { tone(f, t, 1.8, { v, a: .012, dest: mus }); tone(f * 2, t, .5, { v: v * .3, w: 'triangle', dest: mus }); },
harp: (f, t, v) => { tone(f, t, 1.2, { v, a: .005, w: 'triangle', dest: mus }); tone(f * 2, t, .5, { v: v * .25, dest: mus }); },
bub: (f, t, v) => tone(f * .8, t, .22, { v, a: .005, to: f * 1.2, dest: mus }),
saw: (f, t, v) => { tone(f, t, .3, { v: v * .7, a: .004, w: 'sawtooth', dest: mus }); tone(f * 2, t, .15, { v: v * .3, w: 'square', dest: mus }); },
uke: (f, t, v) => { tone(f, t, .45, { v, a: .003, w: 'triangle', dest: mus }); tone(f * 2, t, .2, { v: v * .4, a: .003, dest: mus }); },
chip: (f, t, v) => tone(f, t, .2, { v: v * .6, a: .003, w: 'square', dest: mus }),
};
const MU = {
classic: [.5, [[-21, -17, -14, -10], [-24, -21, -17, -14], [-28, -24, -21, -17], [-26, -22, -19, -14]], [3, 5, 7, 10, 12, 15], 'soft', 'sine', 0, .3],
home: [.395, [[-19, -15, -12, -8], [-22, -19, -15, -12], [-14, -10, -7, -3], [-12, -7, -5, -3]], [5, 7, 9, 12, 14, 17], 'box', 'sine', 0, .35],
grow: [.3125, [[-14, -10, -7, -2], [-17, -14, -10, -5], [-14, -9, -5, -2], [-12, -7, -3, 0]], [-2, 0, 2, 5, 7, 10], 'mallet', 'triangle', 1, .45],
desk: [.455, [[-16, -12, -9, -5], [-19, -16, -12, -9], [-23, -19, -16, -12], [-21, -14, -9, -7]], [-4, -2, 0, 3, 5, 8], 'ep', 'sine', 2, .22],
owner: [.375, [[-12, -9, -5, 2], [-16, -12, -9, -5], [-21, -9, -5, -2], [-14, -10, -7, -2]], [0, 3, 5, 7, 10, 12], 'harp', 'triangle', 2, .38],
clean: [.268, [[-21, -9, -5, -2], [-14, -10, -7, -2], [-24, -12, -9, -5], [-16, -12, -9, -4]], [3, 5, 7, 10, 12, 15], 'bub', 'sine', 3, .5],
};
const load = () => {
const page = MU[W.FX_MUSIC] ? W.FX_MUSIC : 'classic', m = SK[skin].m, name = m ? page + '.' + skin : page;
const M = 2 ** 31 - 1;
let s = [...name].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % (M - 1), 7) + 1, k = 2;
const r = () => (s = s * 16807 % M) / M;
th = MU[page].slice(); th.name = name; tr = m ? m[6] : 0;
if (m) { th[0] *= m[0]; th[3] = m[1]; th[4] = m[2]; th[5] = m[3]; }
pat = Array.from({ length: 32 }, (_, i) => r() < th[6] + (i % 2 ? -.1 : .15) ? (k = Math.max(0, Math.min(5, k + Math.floor(r() * 5) - 2))) : -1);
pat2 = Array.from({ length: 32 }, (_, i) => i % 2 && r() < .5 ? Math.floor(r() * 4) : -1);
};
const beatAt = (b, t) => {
const s = th[0], ch = th[1][b >> 3], dr = th[5], m = SK[skin].m, J = m ? Math.min(m[5], Math.max(m[4], I)) : I;
if (!(b & 7)) ch.forEach(n => tone(N(n), t, 8 * s + .6, { v: th[4] === 'sine' ? .032 : .022, a: s * 2.4, w: th[4], dest: mus }));
if (pat[b] >= 0) LEAD[th[3]](N(th[2][pat[b]]), t, .045);
if (J >= .25 && !(b & 3)) tone(N(ch[b & 4 ? 2 : 0] - 12), t, 3 * s, { v: .07, a: .02, w: 'triangle', dest: mus });
if (J >= .5) {
if (dr && !(b & [0, 3, 7, 3, 1][dr])) tone(120, t, .2, { v: .1, to: 50, dest: mus });
if (dr >= 3 || b & 1) noise(t, .05, dr >= 3 && !(b & 1) ? .012 : .022, 'highpass', 6000, 0, mus);
}
if (J >= .75 && pat2[b] >= 0) LEAD.box(N(ch[pat2[b]] + 24), t, .02);
};
const sync = () => {
const on = musWant() && !D.hidden && !musSleep;
if (!ac || on === musOn) return;
musOn = on;
if (!mus) { mus = ac.createGain(); duck = ac.createGain(); const lp = ac.createBiquadFilter(); lp.frequency.value = 1800; mus.gain.value = 0; mus.connect(duck); duck.connect(lp); lp.connect(out); }
clearInterval(musT); musT = 0;
const now = ac.currentTime;
mus.gain.cancelScheduledValues(now); mus.gain.setValueAtTime(mus.gain.value, now); mus.gain.linearRampToValueAtTime(on ? .4 : 0, now + (on ? 2.5 : .5));
if (!on) return;
load();
let next = now + .1;
const step = () => { try { for (; next < ac.currentTime + 1.2; next += th[0]) beatAt(beat++ % 32, next - ac.currentTime); } catch (e) {} };
step(); musT = setInterval(step, 400);
};
const L = { sfx: ['\u{1F50A}', '声音开', 'Sound on'], music: ['\u{1F50A}', '全开', 'All on'], mus: ['\u{1F50A}', '只有音乐', 'Music only'], off: ['\u{1F507}', '静音', 'Muted'] };
const btn = D.createElement('button');
btn.type = 'button'; btn.className = GAME ? 'fx-btn fx-sk' : 'fx-btn'; btn.dataset.sfx = GAME ? 'open' : 'off'; btn.dataset.fx = '';
if (GAME) btn.setAttribute('aria-haspopup', 'dialog');
const paint = () => {
const l = L[mode], en = /^en/i.test(H.lang), snd = en ? 'Sound: ' + l[2] : '声音：' + l[1];
btn.dataset.mode = mode; btn.classList.toggle('fx-mu', musWant());
btn.innerHTML = '<i>' + (GAME ? SK[skin].i : l[0]) + '</i><span>' + (GAME ? (en ? 'Style' : '风格') : l[en ? 2 : 1]) + '</span>';
btn.setAttribute('aria-label', GAME ? (en ? 'Style: ' : '风格：') + txt(SK[skin].n) + (en ? ', ' : '，') + snd : snd);
};
const setMode = (m, save) => {
mode = m;
if (save) try { localStorage.setItem(KEY, m); } catch (e) {}
paint(); sync(); mark();
};
btn.addEventListener('click', () => { unlock(); if (GAME) return vibe(); setMode(MODES[(MODES.indexOf(mode) + 1) % 3], 1); play('tap'); });
paint();
new MutationObserver(paint).observe(H, { attributes: true, attributeFilter: ['lang'] });
for (const ev of ['pointerup', 'touchend', 'keydown', 'click']) D.addEventListener(ev, unlock, true);
const SEL = GAME ? 'button,a,[role=button],[role=tab],[role=switch],summary,input[type=checkbox],input[type=radio]' : 'button,a,[role=button]';
const AUTO = [['[href*="wa.me/"],[href^="whatsapp:"]', 'wa'], ['[data-undo],.undo', 'undo'], ['[data-close],[data-back],.x,.cl', 'close'], ['[data-copy]', 'copy'], ['[role=tab],[role=tablist] *,[role=group] [aria-pressed]', 'tab']];
const auto = el => {
if (el.dataset.sfx) return el.dataset.sfx;
if (!GAME) return 'tap';
for (const [s, n] of AUTO) if (el.matches(s)) return n;
const a = el.getAttribute('aria-pressed') || el.getAttribute('aria-checked'), x = el.getAttribute('aria-expanded');
if (a) return a === 'true' ? 'off' : 'on';
if (el.type === 'checkbox' || el.type === 'radio') return el.checked ? 'on' : 'off';
if (el.tagName === 'SUMMARY') return el.parentNode.open ? 'close' : 'open';
if (x || el.matches('[data-open],[aria-haspopup]')) return x === 'true' ? 'close' : 'open';
return el.matches('.go,.big,.primary,.cta,[type=submit]') ? 'primary' : el.matches('a[href]') ? 'nav' : 'secondary';
};
D.addEventListener('click', e => {
if (!e.target.closest) return;
const b = buddyOf(e.target);
if (b) return onBuddy(b);
const el = e.target.closest(SEL);
if (el && el.dataset.sfx !== 'off') play(auto(el));
}, true);
const jobs = new Set();
let raf = 0;
const loop = now => { raf = 0; for (const j of jobs) if (j(now) === false) jobs.delete(j); if (jobs.size && !D.hidden) raf = requestAnimationFrame(loop); };
const every = f => { jobs.add(f); if (!raf && !D.hidden) raf = requestAnimationFrame(loop); };
const LOW = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
const cv = [], CX = [], BOX = [[], []];
let lastF = 0, shT = 0, spT = 0, shines = [], zz = false, mv = false, DARK = false, ACC, VW = 0, VH = 0;
W.addEventListener('resize', () => { VW = 0; });
const P = [], PATH = {}, CONF = ['#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff', '#c77dff', '#ff9f1c'];
const KIND = { coins: ['coin', ['#f5b82e', '#ffd65c']], stars: ['star', ['#ffd65c', '#ffe9a0', '#ffb347']], confetti: ['conf', CONF], hearts: ['heart', ['#ff5d8f', '#ff8fab', '#ff4d6d']] };
const path = k => PATH[k] || (PATH[k] = new Path2D({ star: 'M0-1L.29-.4.95-.31.47.15.59.81 0 .5-.59.81-.47.15-.95-.31-.29-.4Z', heart: 'M0 .9C-.9.2-1-.3-.75-.6S-.1-.8 0-.35C.1-.8.5-.85.75-.6S.9.2 0 .9Z', spark: 'M0-1L.18-.18 1 0 .18.18 0 1-.18.18-1 0-.18-.18Z', conf: 'M-1-.5H1V.5H-1Z' }[k] || 'M1 0A1 1 0 1 1-1 0A1 1 0 1 1 1 0Z'));
const acc = () => ACC || (ACC = getComputedStyle(H).getPropertyValue('--sun').trim() || '#f5b82e');
const add = (x, y, k, o) => { if (P.length < (LOW ? 70 : 140)) P.push(Object.assign({ x, y, k, vx: 0, vy: 0, g: 0, t: 0, life: 1, s: 5, r: 0, vr: 0, r0: rnd(0, 6), c: '#fff' }, o)); };
const scanShine = () => { shines = [].filter.call(D.querySelectorAll('[data-shine]'), e => { const r = e.getBoundingClientRect(); return r.width && r.bottom > 0 && r.top < innerHeight; }); };
const wake = () => {
if (RM || D.hidden || zz || !D.body) return;
if (!P.length) scanShine();
if (P.length || shines.length) every(frame);
};
const frame = now => {
if (RM || D.hidden || zz || !(P.length || shines.length)) { clear(); return false; }
if (now - lastF < 32) return;
if (!VW) { VW = innerWidth; VH = innerHeight; }
const dt = Math.min(.05, (now - lastF) / 1000), r = LOW ? 1 : Math.min(Math.max(devicePixelRatio || 1, 1), 1.5), w = Math.round(VW * r), h = Math.round(VH * r);
lastF = now;
if (now - shT > 1000) { shT = now; scanShine(); }
if (shines.length && !mv && now - spT > 700) { spT = now; const b = any(shines).getBoundingClientRect(); add(rnd(b.left, b.right), rnd(b.top, b.bottom), 'spark', { vy: -14, life: 1.4, s: rnd(3, 6), c: DARK ? '#fff6c2' : acc() }); }
if (!cv.length) for (const c of ['fx-cv', 'fx-cv fx-fr']) { const e = D.createElement('canvas'); e.className = c; e.dataset.fx = ''; e.setAttribute('aria-hidden', 'true'); D.body.appendChild(e); cv.push(e); CX.push(e.getContext('2d')); }
for (const c of cv) if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
clear(1);
for (let i = P.length; i--;) {
const p = P[i], k = p.k, cx = CX[+!!p.f];
p.t += dt;
if (p.t > p.life) { P.splice(i, 1); continue; }
const q = p.t / p.life, b = BOX[+!!p.f], m = (k === 'ring' ? 40 : p.s * 1.5 + 2) * r;
p.vy += p.g * dt; if (k === 'conf') { p.vy = Math.min(p.vy, 140); p.vx += Math.sin(p.t * 4 + p.r0) * 6; }
p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .985; p.r += p.vr * dt;
b[0] = Math.min(b[0], p.x * r - m); b[1] = Math.min(b[1], p.y * r - m); b[2] = Math.max(b[2], p.x * r + m); b[3] = Math.max(b[3], p.y * r + m);
cx.globalAlpha = k === 'spark' ? Math.sin(Math.PI * q) : q > .7 ? (1 - q) / .3 : 1;
cx.setTransform(r, 0, 0, r, p.x * r, p.y * r); cx.rotate(p.r);
if (k === 'ring') { cx.strokeStyle = p.c; cx.lineWidth = 3 * (1 - q); cx.beginPath(); cx.arc(0, 0, 4 + 34 * q, 0, 7); cx.stroke(); continue; }
cx.fillStyle = p.c; cx.scale(p.s * (k === 'coin' || k === 'conf' ? Math.cos(p.t * 8 + p.r0) || .1 : 1), p.s); cx.fill(path(k));
if (k === 'coin') { cx.fillStyle = 'rgba(255,255,255,.5)'; cx.scale(.55, .55); cx.fill(path('dot')); }
}
for (const c of CX) c.globalAlpha = 1;
};
const $ = el => { try { return typeof el === 'string' ? D.querySelector(el) : el; } catch (e) { return null; } };
const burst = (el, kind, n) => {
if (RM) return;
el = $(el);
const [k, cs] = KIND[kind] || KIND.stars, b = el && el.getBoundingClientRect ? el.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
const x = b.left + b.width / 2, y = b.top + b.height / 2;
for (let i = Math.min(LOW ? 20 : 40, Math.round((n || 14) * SK[skin].k * (LOW ? .6 : 1))); i--;) { const a = rnd(-Math.PI * .95, -Math.PI * .05), v = rnd(140, 340); add(x, y, k, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 520, life: rnd(.8, 1.3), s: rnd(5, 9), vr: rnd(-6, 6), c: any(cs), f: 1 }); }
wake();
};
const confetti = back => { if (RM) return; for (let i = Math.min(LOW ? 50 : 110, 90 * SK[skin].k); i-- > 0;) add(rnd(0, innerWidth), rnd(-60, -10), 'conf', back ? { vx: rnd(-50, 50), vy: rnd(60, 200), g: 200, life: rnd(2.6, 3.6), s: rnd(5, 8), vr: rnd(-5, 5), c: any(PAL || CONF) } : { vx: rnd(-60, 60), vy: rnd(200, 380), g: 320, life: rnd(1, 1.4), s: rnd(5, 8), vr: rnd(-6, 6), c: any(PAL || CONF), f: 1 }); wake(); };
const clear = keep => { if (!keep) P.length = 0; CX.forEach((c, i) => { const b = BOX[i]; c.setTransform(1, 0, 0, 1, 0, 0); if (!keep) c.clearRect(0, 0, c.canvas.width, c.canvas.height); else c.clearRect(b[0], b[1], Math.max(0, b[2] - b[0]), Math.max(0, b[3] - b[1])); BOX[i] = [1e9, 1e9, -1e9, -1e9]; }); };
const ripple = (x, y) => { if (RM || SK[skin].k < .5) return; const c = () => PAL ? any(PAL) : acc(); add(x, y, 'ring', { life: .45, c: c(), f: 1 }); for (let i = 0; i < 5; i++) { const a = rnd(0, 6.3), v = rnd(60, 140); add(x, y, 'dot', { vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 200, life: .5, s: rnd(1.5, 3), c: c(), f: 1 }); } wake(); };
const shake = el => { el = $(el); if (el && el.animate && !RM) el.animate({ translate: ['0', '-6px', '6px', '-4px', '4px', '-2px', '0'] }, { duration: 380, easing: 'ease-out' }); };
const anim = (el, c, ms = 1200) => { if (!el) return; el.classList.remove(c); void el.offsetWidth; el.classList.add(c); clearTimeout(el['fx' + c]); el['fx' + c] = setTimeout(() => el.classList.remove(c), ms); };
const BSV = typeof W.FX_BUDDY === 'string' && W.FX_BUDDY.trim()[0] === '<', BSEL = !BSV && typeof W.FX_BUDDY === 'string' && W.FX_BUDDY;
let bud = null, sb, tip, saying = false, cur = null, sayT = 0, lastLine = -1, idles = 0, bg;
const q = [];
if (BSV) { bud = D.createElement('button'); bud.type = 'button'; bud.className = 'fx-bud'; bud.dataset.fx = ''; bud.dataset.sfx = 'off'; bud.setAttribute('aria-label', 'Thamu'); bud.innerHTML = '<span class="fx-bi">' + W.FX_BUDDY + '</span>'; }
const budEl = () => bud || (BSEL ? $(BSEL) : null);
const buddyOf = t => { try { return bud ? t.closest('.fx-bud') : BSEL ? t.closest(BSEL) : null; } catch (e) { return null; } };
const onBuddy = b => {
play('pop'); anim(b, 'fx-jump', 600); burst(b, 'hearts', 6);
const ls = W.FX_LINES;
if (!ls || !ls.length) return;
let i; do i = Math.floor(Math.random() * ls.length); while (ls.length > 1 && i === lastLine);
lastLine = i; q.length = 0; clearTimeout(sayT); cur = saying = null; say(ls[i], { mood: any(['happy', 'cheer', 'wow']), tap: 1 });
};
const near = at => {
for (const el of [$(at), budEl()]) {
const r = el && el.getClientRects().length && el.getBoundingClientRect();
if (r && r.bottom > 0 && r.top < innerHeight) return r;
}
return { left: innerWidth / 2, width: 0, top: innerHeight - 90, bottom: innerHeight - 90 };
};
const boxOf = e => { for (let i = 0; e && i < 3 && e !== D.body; i++, e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; if (c !== 'transparent' && !/,\s*0\)$/.test(c)) { const b = e.getBoundingClientRect(); return b.height < 80 ? b : null; } } return null; };
const seen = e => !e.checkVisibility || e.checkVisibility({ visibilityProperty: true });
const textIn = (x, w, pill) => {
const g = D.createRange(), tw = D.createTreeWalker(D.body, NodeFilter.SHOW_TEXT), out = [], on = t => t && t.right > x && t.left < x + w && t.bottom > 0 && t.top < innerHeight;
for (let n; (n = tw.nextNode());) if (n.data.trim() && !n.parentElement.closest('[data-fx],script,style')) { g.selectNodeContents(n); const ts = [...g.getClientRects()].filter(on), b = pill && boxOf(n.parentElement); if (on(b)) ts.push(b); if (ts.length && seen(n.parentElement)) out.push(...ts); }
return out;
};
const place = (el, r, n) => {
const w = el.offsetWidth, h = el.offsetHeight, mid = r.left + r.width / 2, x = Math.max(8, Math.min(innerWidth - w - 8, mid - w / 2));
const b = budEl(), rs = n ? [...textIn(x, w), ...[...D.querySelectorAll('a[href],button,input,select,textarea,[role=button],img,svg:not(svg svg)')]
.filter(e => !e.closest('[data-fx]') && !(b && (b.contains(e) || e.contains(b)))).map(e => [e, e.getBoundingClientRect()]).filter(([e, t]) => t.width && t.right > x && t.left < x + w && t.bottom > 0 && t.top < innerHeight && seen(e)).map(([, t]) => t)] : [];
const hit = y => rs.filter(t => t.bottom > y && t.top < y + h);
let y = r.top - h - 12; const dn = y < 8 || hit(y).length > 0; if (dn) y = r.bottom + 12;
for (let k = 0, lo; k < n && (lo = Math.max(0, ...hit(y).map(t => t.bottom))); k++) y = lo + 6;
if (dn) y = Math.min(innerHeight - h - 8, y);
el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.setProperty('--ax', Math.max(16, Math.min(w - 16, mid - x)) + 'px'); el.classList.toggle('fx-dn', dn);
return !hit(y).length;
};
const say = (text, o = {}) => { if (!txt(text).trim()) return; if (q.length < 3) q.push([text, o]); if (!saying) nextSay(); };
const endSay = () => { clearTimeout(sayT); cur = null; sb.classList.remove('on'); sayT = setTimeout(nextSay, 260); };
let sayY = 0, sayL = H.lang;
W.addEventListener('scroll', () => { if (cur && Math.abs(scrollY - sayY) > 40) endSay(); }, { passive: true });
new MutationObserver(() => { if (H.lang === sayL) return; sayL = H.lang; q.length = 0; if (cur) endSay(); }).observe(H, { attributes: true, attributeFilter: ['lang'] });
const nextSay = () => {
const it = q.shift();
if (!(saying = !!it)) return;
const o = (cur = it)[1], text = txt(it[0]).trim(), mood = MOOD[o.mood] ? o.mood : 'happy', chars = [...text], a = D.createElement('span'), z = D.createElement('i'), b = budEl();
if (!sb) { sb = D.createElement('div'); sb.className = 'fx-say'; sb.dataset.fx = ''; sb.setAttribute('role', 'status'); }
if (!sb.isConnected) D.body.appendChild(sb);
sb.dataset.m = mood; z.textContent = text; sb.replaceChildren(a, z);
if (tip) tip.remove();
if (!place(sb, near(o.at), 3) && !o.tap) { cur = null; return nextSay(); }
sayY = scrollY;
sb.classList.add('on');
const dur = babble(text, mood) || chars.length * .05;
if (b) anim(b, 'fx-talk', dur * 1000 + 150);
const t0 = performance.now(), per = Math.max(16, Math.min(45, dur * 1000 / chars.length, 2200 / chars.length));
let i = 0;
if (RM) { a.textContent = text; z.textContent = ''; }
else every(now => {
if (cur !== it) return false;
const n = Math.max(0, Math.min(chars.length, (now - t0) / per | 0));
if (n !== i) { i = n; a.textContent = chars.slice(0, i).join(''); z.textContent = chars.slice(i).join(''); }
return i < chars.length;
});
sayT = setTimeout(endSay, Math.min(3000, o.ms || 1800 + chars.length * 55));
};
const IDLE = +W.FX_IDLE_MS || 25000;
let lastIn = Date.now(), idled = false, idT = 0;
let mvT = 0;
const amb = () => {
const p = zz || D.hidden;
for (const e of [bg, pgb, bud, ...D.querySelectorAll('[data-idle]')]) if (e) e.classList.toggle('fx-p', p || mv);
if (sh) sh.classList.toggle('fx-p', p);
};
const moving = () => { if (!mv) { mv = true; amb(); } clearTimeout(mvT); mvT = setTimeout(() => { mv = false; amb(); wake(); }, 500); };
const setZz = v => { zz = v; amb(); if (!v) wake(); };
const busy = () => [].some.call(D.querySelectorAll('dialog[open],[role=dialog],[aria-modal=true]'), e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
const onIdle = () => {
idles++;
anim(budEl() || D.querySelector('[data-idle]'), 'fx-wig');
const ls = W.FX_IDLE_LINES;
const day = new Date().toDateString();
let said = null, k = 'thamu-idle:' + location.pathname; try { said = localStorage.getItem(k); } catch (e) {}
if (ls && ls.length && said !== day && !saying && !busy()) { try { localStorage.setItem(k, day); } catch (e) {} say(any(ls), { mood: 'sleepy' }); }
};
const chk = () => {
idT = 0;
if (D.hidden) return;
const d = Date.now() - lastIn;
if (d >= IDLE && !idled) { idled = true; onIdle(); }
if (d >= 60000 && !zz) setZz(true);
if (d >= 240000 && !musSleep) { musSleep = true; sync(); }
const nx = [IDLE, 60000, 240000].filter(x => x > d).sort((a, b) => a - b)[0];
if (nx) idT = setTimeout(chk, nx - d + 30);
};
const poke = () => {
const n = Date.now();
if (idT && n - lastIn < 250) return;
lastIn = n; idled = false;
if (zz) setZz(false);
if (musSleep) { musSleep = false; sync(); }
clearTimeout(idT); idT = setTimeout(chk, Math.min(IDLE, 60000) + 30);
};
D.addEventListener('visibilitychange', () => {
amb();
if (ac) ctl(D.hidden ? 'suspend' : 'resume');
sync();
if (D.hidden) { cancelAnimationFrame(raf); raf = 0; } else { if (jobs.size && !raf) raf = requestAnimationFrame(loop); if (GAME) poke(); }
});
const BG = { dawn: ['var(--sun,#ffc94d)', '#ffb199', '#ffe3a3', '#f2b33d', 'bell'], meadow: ['#a8e6a1', '#8fd3c1', '#fff0a8', '#7cc576', 'leaf'], night: ['#5b6cff', '#b45cff', '#2ec5ff', '#fff3b0', 'star'], gold: ['var(--sun,#ffd36b)', '#ffb347', '#fff1c1', '#f5b82e', 'coin'], sea: ['#7fd6ff', '#9be7e0', '#c8d8ff', '#5bb8e8', 'bubble'] };
const SH = {
bell: '<path d="M12 3a1.5 1.5 0 0 1 1.5 1.6A6 6 0 0 1 18 10.5V15l2 2.5H4L6 15v-4.5a6 6 0 0 1 4.5-5.9A1.5 1.5 0 0 1 12 3zm-2.2 15.5h4.4a2.2 2.2 0 0 1-4.4 0z"/>',
coin: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.5" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.5"/>',
star: '<path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 20.9l1.6-7L2 9.2l7.1-.6z"/>',
bubble: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="8.5" cy="8.5" r="2"/>',
leaf: '<path d="M5 19C5 10 11 4 20 4c0 9-6 15-15 15z"/>',
note: '<path d="M9 18a3 3 0 1 1-2-2.8V5l11-2v12a3 3 0 1 1-2-2.8V6.4l-7 1.3z"/>',
tie: '<path d="M9 2h6l-1.5 3 3 12L12 22l-4.5-5 3-12z"/>',
palm: '<path d="M11 22c0-6 .5-10 1.5-13C9 8 6 9 3 12c1-4 5-6 9-5-2-2-5-3-8-2 3-2 7-2 9 1 1-3 4-4 7-3-3 0-5 2-6 4 3-1 6 0 8 3-3-2-6-2-8-1-1 3-1.5 7-1.5 13z"/>',
invader: '<path d="M7 4h2v2h6V4h2v2h2v2h2v6h-2v-2h-2v4h-4v-2h2v-2H9v2h2v2H7v-4H5v2H3V8h2V6h2zm2 5v2h2V9zm4 0v2h2V9z"/>',
};
const rgb = e => { const m = getComputedStyle(e).backgroundColor.match(/[\d.]+/g); return m && (m[3] == null || +m[3] > 0) ? m : null; };
const BGP = ['backgroundImage', 'backgroundSize', 'backgroundPosition', 'backgroundRepeat', 'backgroundAttachment', 'backgroundColor'];
let moved = false;
const buildBg = () => {
if (moved) { for (const p of BGP) H.style[p] = ''; D.body.style.background = ''; moved = false; }
const hb = rgb(H), bb = rgb(D.body), c = bb || hb, g = BG[W.FX_BG];
DARK = !!c && c[0] * .3 + c[1] * .59 + c[2] * .11 < 110;
if (!g) return;
const bs = getComputedStyle(D.body);
if (hb && (bb || bs.backgroundImage !== 'none')) {
moved = true;
for (const p of BGP) if (p !== 'backgroundColor' || bb) H.style[p] = bs[p];
D.body.style.background = 'none';
}
if (bg) bg.remove(); else bg = D.createElement('div');
bg.className = 'fx-bg'; bg.dataset.fx = ''; bg.setAttribute('aria-hidden', 'true');
const s = SK[skin], o = DARK ? .42 : .32, n = Math.round((innerWidth < 600 ? 5 : 8) * Math.min(1.6, Math.max(.4, s.k)) * (LOW ? .6 : 1)), sp = skin === 'party' ? .8 : skin === 'serious' ? 1.6 : 1;
bg.innerHTML = (skin === 'party' ? '<i class="fx-dj"></i>' : '') + `<div class="fx-l" style="opacity:${o}">` + [0, 1, 2].map(i => `<i class="fx-o" style="left:${[12, 88, 45][i]}%;top:${[18, 40, 88][i]}%;background:radial-gradient(closest-side,var(--fx-c${i + 1},${g[i]}),transparent);--d:${[26, 33, 41][i]}s;--dx:${[14, -12, 9][i]}vw;--dy:${[9, 11, -12][i]}vh"></i>`).join('') +
`</div><div class="fx-l" style="opacity:${o}">` + Array.from({ length: n }, (_, i) => `<i class="fx-f" style="left:${((i + .5) * 100 / n + rnd(-4, 4)).toFixed(1)}%;--s:${rnd(14, 28) | 0}px;--d:${rnd(24, 38) * sp | 0}s;--dl:-${rnd(0, 30) | 0}s;--sw:${rnd(-40, 40) | 0}px;color:var(--fx-c4,${g[3]})"><svg viewBox="0 0 24 24" fill="currentColor">${SH[s.sh || g[4]]}</svg></i>`).join('') + '</div>';
D.body.appendChild(bg); amb();
};
const T = (zh, en) => txt([zh, en]), pgb = GAME && D.createElement('i'), later = f => requestAnimationFrame(() => setTimeout(f));
let sh, tipT = 0;
const hush = () => { clearTimeout(tipT); W.removeEventListener('scroll', hush, true); btn.classList.remove('fx-pul'); if (tip) tip.remove(); };
const showTip = () => {
if (!btn.isConnected) return;
const r = btn.getBoundingClientRect();
if (saying || D.hidden || busy() || (sh && !sh.hidden) || r.top < 0 || r.bottom > innerHeight) { tipT = setTimeout(showTip, 700); return; }
try { localStorage.setItem('thamu-style-tip', 1); } catch (e) {}
btn.classList.add('fx-pul'); W.addEventListener('scroll', hush, { capture: true, passive: true }); tipT = setTimeout(hush, 6000);
const nm = l => ['party', 'beach', 'pixel'].map(k => SK[k].n[l]).join(', ');
const rs = textIn(0, innerWidth, true), dn =r.top < innerHeight / 2, mid = r.left + r.width / 2;
tip = D.createElement('div'); tip.className = 'fx-tip'; tip.dataset.fx = ''; tip.setAttribute('role', 'status'); tip.classList.toggle('fx-dn', dn); D.body.appendChild(tip);
for (const s of [T('换风格: ' + nm(0) + '...', 'Try a style: ' + nm(1) + '...'), T('换风格', 'Try a style')]) {
tip.textContent = s; const w = tip.offsetWidth, h = tip.offsetHeight, xs = [];
for (let x = Math.max(8, mid - w + 16); x <= Math.min(innerWidth - w - 8, mid - 16); x += 4) xs.push(x);
xs.sort((a, b) => Math.abs(a - mid + w / 2) - Math.abs(b - mid + w / 2));
for (let d = 12; d < 160; d += 4) for (const x of xs) {
const y = dn ? r.bottom + d : r.top - d - h, t = y - (dn ? 9 : 0), b = y + h + (dn ? 0 : 9);
if (t < 0 || b > innerHeight || rs.some(q => q.right > x - 2 && q.left < x + w + 2 && q.bottom > t && q.top < b)) continue;
tip.style.left = x + 'px'; tip.style.top = y + 'px'; tip.style.setProperty('--ax', mid - x + 'px'); tip.classList.add('on'); return;
}
}
tip.remove();
};
if (GAME) {
btn.addEventListener('animationend', e => { if (e.animationName === 'fx-pul') btn.classList.remove('fx-pul'); });
try {
if (!localStorage.getItem('thamu-style-tip')) tipT = setTimeout(showTip, 1500);
D.addEventListener('pointerdown', hush, { capture: true, once: true });
} catch (e) {}
pgb.className = 'fx-pgb'; pgb.dataset.fx = ''; pgb.setAttribute('aria-hidden', 'true');
}
const setPal = () => { PAL = SK[skin].c ? SK[skin].c.split(' ').map(c => '#' + c) : null; };
const mark = () => { if (sh) for (const b of sh.querySelectorAll('[data-k],[data-t]')) b.setAttribute(b.dataset.k ? 'aria-pressed' : 'aria-checked', b.dataset.k ? b.dataset.k === skin : b.dataset.t === 'm' ? musWant() : sfxOn()); };
const setSkin = (k, save) => {
if (!SK[k] || k === skin) return;
skin = k; H.dataset.skin = k; setPal(); clear();
if (save) try { localStorage.setItem(SKEY, k); } catch (e) {}
if (bg) later(() => skin === k && buildBg());
if (musOn) { musOn = false; sync(); }
paint(); mark();
D.dispatchEvent(new CustomEvent('fx-skin', { detail: { skin: k } }));
};
const change = (k, el) => {
if (!SK[k] || k === skin) return;
play('skin'); haptic();
setTimeout(() => { setSkin(k, 1); later(() => {
if (skin !== k) return;
if (!RM) {
const r = el.getBoundingClientRect(), f = D.createElement('i');
f.className = 'fx-fla'; f.dataset.fx = ''; f.style.setProperty('--x', r.left + r.width / 2 + 'px'); f.style.setProperty('--y', r.top + r.height / 2 + 'px');
D.body.appendChild(f); setTimeout(() => f.remove(), 800);
}
burst(el, SK[k].b, 18); if (k === 'party') confetti(1);
}); });
};
const shut = () => { if (!sh || sh.hidden) return; sh.hidden = true; clear(); H.classList.remove('fx-shon'); if (btn.isConnected) btn.focus(); };
const vibe = open => {
if (open === false) return shut();
if (!sh) {
sh = D.createElement('div'); sh.className = 'fx-sh'; sh.dataset.fx = ''; sh.hidden = true;
sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-modal', 'true');
sh.addEventListener('click', e => {
const t = e.target, k = t.closest('[data-k]'), g = t.closest('[data-t]');
if (t === sh || t.closest('.fx-x')) return shut();
if (k) return change(k.dataset.k, k);
if (!g) return;
unlock();
const on = g.getAttribute('aria-checked') !== 'true', d = g.dataset.t, m = d === 'm' ? on : musWant(), s = d === 's' ? on : sfxOn();
setMode(m ? (s ? 'music' : 'mus') : (s ? 'sfx' : 'off'), 1); play(on ? 'on' : 'off');
});
sh.addEventListener('keydown', e => { if (e.key === 'Escape') shut(); });
}
const tg = (t, zh, en) => `<button type="button" role="switch" data-t="${t}" data-sfx="off">${T(zh, en)}<b class="fx-st"></b></button>`;
const pv = s => s.p ? `${s.p};--dp:${s.f}` : '--bg:#fff6cc;--paper:#fffdf8;--ink:#16181d;--rule:#e0d5c0';
sh.innerHTML = `<div class="fx-sp"><h2>${T('换风格', 'Pick a style')}<button type="button" class="fx-x" data-sfx="close" aria-label="${T('关闭', 'Close')}">×</button></h2><div class="fx-kg">` +
Object.entries(SK).map(([k, s]) => `<button type="button" class="fx-kc" data-k="${k}" data-sfx="off"><span class="fx-pv" data-skin="${k}" style='${pv(s)}' aria-hidden="true"><i>${s.i}</i></span><b>${txt(s.n)}</b><small>${txt(s.j)}</small></button>`).join('') +
`</div><p class="fx-h3">${T('声音', 'Sound')}</p><div class="fx-tg">${tg('s', '\u{1F50A} 声音', '\u{1F50A} Sound')}${tg('m', '\u{1F3B5} 音乐', '\u{1F3B5} Music')}</div></div>`;
sh.setAttribute('aria-label', T('换风格', 'Pick a style')); mark();
if (!sh.isConnected) D.body.appendChild(sh);
sh.hidden = false; H.classList.add('fx-shon');
sh.querySelector('[aria-pressed=true]').focus();
};
setPal(); paint();
addEventListener('storage', e => { if (e.key === SKEY) setSkin(e.newValue); if (e.key === KEY && L[e.newValue]) setMode(e.newValue); });
W.FX = {
play, haptic, say, burst, confetti, shake, vibe,
skin: s => (s != null && setSkin(s, 1), skin),
intensity: v => (I = Math.max(0, Math.min(1, +v || 0))),
combo: v => { if (v === 0) combo = comboT = 0; return Date.now() - comboT < 4000 ? combo : 0; },
state: () => ({ mode, game: GAME, ctx: ac ? ac.state : 'none', music: musOn, timer: !!musT, theme: th ? th.name : '', sig: th ? th.slice(0, 6).join('|') : '', last, raf: !!raf, parts: P.length, conf: P.filter(p => p.k === 'conf').length, saying, queue: q.length, idles, zz, skin, page: H.dataset.page || '' }),
};
const mount = () => {
let m = null;
try { m = typeof W.FX_MOUNT === 'string' && D.querySelector(W.FX_MOUNT); } catch (e) {}
const to = m || D.body;
if (btn.parentNode !== to) to.appendChild(btn);
btn.classList.toggle('fx-in', !!m);
for (const e of [bg, bud, ...cv, sb, pgb]) if (e && !e.isConnected) D.body.appendChild(e);
if (GAME && !wk) { wk = 1; later(() => { wk = 0; wake(); }); }
};
let wk = 0;
const count = (el, wait) => {
const o = el.textContent, m = o.match(/\d[\d,]*(\.\d+)?/);
if (!m || el.children.length) return;
const n = +m[0].replace(/,/g, ''), dp = m[1] ? m[1].length - 1 : 0;
const fmt = v => o.slice(0, m.index) + v.toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp, useGrouping: m[0].includes(',') }) + o.slice(m.index + m[0].length);
el.fxCnt = 1;
let last = el.textContent = fmt(0), s;
const step = now => {
if (el.textContent !== last) return false;
const p = Math.max(0, Math.min(1, (now - s) / 500));
el.textContent = last = p < 1 ? fmt(n * (1 - Math.pow(1 - p, 3))) : o;
if (GAME && p < 1 && now - cntL > 70) { cntL = now; play('cnt'); }
return p < 1;
};
setTimeout(() => { s = performance.now(); every(step); }, wait);
setTimeout(() => { if (el.textContent === last) el.textContent = o; el.fxCnt = 0; }, wait + 600);
};
const start = () => {
const motion = !RM && window.IntersectionObserver;
const seen = new Set(), t0 = Date.now();
let fired = false, pT = 0, io;
const key = el => { const p = el.parentNode; return p.tagName + [].indexOf.call(p.children, el) + ':' + el.textContent.trim().slice(0, 80); };
const show = (el, delay) => {
if (!el.classList.contains('fx-h')) return;
io.unobserve(el); seen.add(el.fxK);
el.classList.add('fx-s'); el.style.transitionDelay = delay + 'ms'; el.classList.remove('fx-h');
if (el.hasAttribute('data-count')) count(el, delay + 450);
setTimeout(() => { el.classList.remove('fx-s'); el.style.transitionDelay = ''; }, delay + 600);
};
const peek = all => { const hs = [...D.querySelectorAll('.fx-h')]; for (const el of all ? hs : hs.filter(el => el.getBoundingClientRect().top < innerHeight)) all ? el.classList.remove('fx-h') : show(el, 0); };
const scan = () => {
const sel = ['[data-rv]'].concat(window.FX_REVEAL || []).join(','), late = Date.now() - t0 > 800;
const els = [].filter.call(D.querySelectorAll(sel), el => !el.fxSeen), on = els.map(el => late && el.getBoundingClientRect().top < innerHeight);
els.forEach((el, i) => {
el.fxSeen = 1; el.fxK = key(el);
if (seen.has(el.fxK) || on[i]) return seen.add(el.fxK);
el.classList.add('fx-h'); io.observe(el);
});
};
if (GAME) {
H.classList.add('fx-game');
later(buildBg); amb();
for (const ev of ['pointerdown', 'pointermove', 'keydown', 'wheel', 'scroll']) addEventListener(ev, poke, { passive: true, capture: true });
for (const ev of ['wheel', 'scroll', 'touchstart', 'touchmove']) addEventListener(ev, moving, { passive: true, capture: true });
D.addEventListener('pointerdown', e => { const el = e.target.closest && e.target.closest(SEL); if (el && !el.disabled) ripple(e.clientX, e.clientY); }, { passive: true, capture: true });
if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
let hv, hvT = 0;
D.addEventListener('pointerover', e => {
const el = e.target.closest && e.target.closest(SEL), n = performance.now();
if (el && el !== hv && el.dataset.sfx !== 'off' && n - hvT > 90) { hvT = n; play('hover'); }
hv = el;
}, { passive: true });
}
poke();
}
mount();
new MutationObserver(ms => {
if (ms.every(m => m.target.fxCnt || (m.target.closest && m.target.closest('[data-fx]')))) return;
mount(); if (motion) scan();
}).observe(D.body, { childList: true, subtree: true });
if (!motion) return;
H.classList.add('fx-go');
setTimeout(() => H.classList.remove('fx-go'), 700);
io = new IntersectionObserver(es => {
fired = true;
let i = 0;
for (const e of es) if (e.isIntersecting) show(e.target, Math.min(i++, 8) * 60);
});
scan();
const onMove = () => { clearTimeout(pT); pT = setTimeout(peek, 120); };
addEventListener('scroll', onMove, { passive: true }); addEventListener('resize', onMove);
setTimeout(() => peek(!fired), 1500);
};
if (D.body) start(); else D.addEventListener('DOMContentLoaded', start);
})({"classic":{"i":"🛎️","n":["经典","Classic"],"j":["原味 Thamu","Thamu Classic"],"k":1,"b":"stars"},"party":{"i":"🕺","n":["派对","Party"],"j":["迪斯科前台","Disco Desk"],"k":1.8,"m":[0.72,"saw","triangle",4,0.8,1,2],"sh":"note","b":"confetti","c":"ff3ea5 7c5cff 38f9d7 ffe14d ff8a00 ffffff","v":"--pd:.35s;--ps:1.3","p":"--bg:#ffe3f4;--paper:#fff;--ink:#1d0b33;--rule:#ff3ea5;--hair:#ffc2e5;--mut:#5b2a6e;--sun:#ffe14d;--sunbg:#fff6b3;--ok:#7c3aed;--okbg:#efe5ff;--tint:#ffd6ef","f":"\"Arial Rounded MT Bold\",\"Trebuchet MS\",\"PingFang SC\",\"Microsoft YaHei\",sans-serif","w":"repeating-conic-gradient(from 0deg at 50% -10%,#ff3ea52e 0 6deg,transparent 0 18deg,#38f9d72e 0 24deg,transparent 0 36deg)","q":["今晚不打烊","NO CLOSING TIME"],"qc":"#ff3ea5","h":"#2a0b3d"},"serious":{"i":"👔","n":["严肃","Serious"],"j":["非常严肃","Very Serious"],"k":0.25,"m":[1.35,"ep","sine",0,0,0.25,-3],"sh":"tie","b":"stars","c":"9ca3af d1d5db e5e7eb 6b7280 4b5563 374151","v":"--pd:4s;--pr:2deg;--ps:1","p":"--bg:#e5e7eb;--paper:#f9fafb;--ink:#111827;--rule:#6b7280;--hair:#d1d5db;--mut:#4b5563;--sun:#d1d5db;--sunbg:#e5e7eb;--blush:#9ca3af;--ok:#1f2937;--okbg:#e5e7eb;--tint:#e5e7eb","f":"Georgia,\"Times New Roman\",\"Songti SC\",SimSun,serif","w":"repeating-linear-gradient(90deg,#1118271a 0 1px,transparent 1px 22px)","q":["机密：微笑须先填表","CONFIDENTIAL: SMILES NEED A FORM"],"qc":"#991b1b","h":"#1f2328"},"beach":{"i":"🥥","n":["沙滩","Beach"],"j":["椰子假期","Coconut Break"],"k":1,"m":[0.92,"uke","triangle",0,0.5,1,3],"sh":"palm","b":"hearts","c":"2ec4b6 ffbf69 cbf3f0 ff8c42 ff6b6b 0081a7","v":"--pd:1.6s;--pr:-16deg","p":"--bg:#fbeccb;--paper:#fffaf0;--ink:#0b3d3a;--rule:#2ec4b6;--hair:#bfeee9;--mut:#3d5f5c;--sun:#ffbf69;--sunbg:#ffe8c7;--ok:#00708f;--okbg:#cbf3f0;--tint:#f7e2b5","f":"\"Comic Sans MS\",\"Chalkboard SE\",\"Comic Neue\",\"PingFang SC\",\"Microsoft YaHei\",sans-serif","w":"radial-gradient(circle at 90% 6%,#ffbf6999 0 44px,transparent 46px),linear-gradient(transparent 78%,#2ec4b640 78%,#0081a74d)","q":["外出中，有事找椰子","OUT OF OFFICE. ASK THE COCONUT."],"qc":"#0081a7","h":"#052f3a"},"pixel":{"i":"👾","n":["像素","Pixel"],"j":["像素英雄","Pixel Hero"],"k":1.2,"m":[0.8,"chip","square",3,0.5,1,0],"sh":"invader","b":"coins","c":"3ad7ff b388ff 9bff3a ff4d6d ffe14d ffffff","v":"--pd:.5s;--pt:steps(2)","p":"--bg:#c4cfa1;--paper:#e3eec4;--ink:#0f380f;--rule:#0f380f;--hair:#8bac0f;--mut:#2c4f2c;--sun:#9bbc0f;--sunbg:#d4e59a;--blush:#8bac0f;--ok:#0f380f;--okbg:#9bbc0f;--tint:#b5c78c;--mute:#2c4f2c;--px:#0f380f","f":"\"Courier New\",Consolas,\"Lucida Console\",SimSun,monospace","w":"linear-gradient(#0f380f14 2px,transparent 2px) 0 0/8px 8px,linear-gradient(90deg,#0f380f14 2px,transparent 2px) 0 0/8px 8px","q":["按 START 继续","PRESS START"],"qc":"#306230","h":"#0f380f"}})