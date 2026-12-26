(function client(SK, cues, loadMusic) {
const D = document, H = D.documentElement, W = window, RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MODES = ['sfx', 'music', 'off'], KEY = 'thamu.fx', SKEY = 'thamu-skin';
const GAME = W.FX_GAME != null ? !!W.FX_GAME : !!(W.FX_BG || W.FX_MUSIC || W.FX_BUDDY);
const txt = l => Array.isArray(l) ? l[/^en/i.test(H.lang) ? 1 : 0] : String(l == null ? '' : l);
const rnd = (a, b) => a + Math.random() * (b - a), any = a => a[Math.floor(Math.random() * a.length)];
const cueLevel = 1.38;
let mode = W.FX_MUSIC_DEFAULT ? 'music' : 'sfx', ac, out, mus, duck, NB, th, effects, musT = 0, musOn = false, musSleep = false;
let I = .3, last = '', combo = 0, comboT = 0, cntL = 0, skin = 'classic', PAL;
SK = Object.assign(Object.create(null), SK);
try { const m = localStorage.getItem(KEY); if (MODES.includes(m) || m === 'mus') mode = m; const s = localStorage.getItem(SKEY); if (SK[s]) skin = s; else if (s != null) localStorage.setItem(SKEY, skin); } catch (e) {}
const sfxOn = () => mode === 'sfx' || mode === 'music', musWant = () => mode === 'music' || mode === 'mus';
H.dataset.skin = skin;
if (!H.dataset.page) { const p = { home: 'home', desk: 'desk', owner: 'owner', grow: 'grow', clean: 'hk', partners: 'partners' }[W.FX_MUSIC]; if (p) H.dataset.page = p; }
const ctl = f => { try { const p = ac[f](); if (p && p.catch) p.catch(() => {}); } catch (e) {} };
const unlock = () => {
if (ac) { if (ac.state === 'suspended' && !D.hidden) ctl('resume'); return; }
const C = W.AudioContext || W.webkitAudioContext;
if (!C) return;
try { ac = new C(); } catch { return; }
out = ac.createGain(); out.gain.value = .83;
const comp = ac.createDynamicsCompressor();
comp.threshold.value = -13; comp.ratio.value = 4; comp.knee.value = 10;
out.connect(comp); comp.connect(ac.destination);
effects = ac.createGain(); effects.gain.value = sfxOn() ? cueLevel : 0; effects.connect(out);
sync();
};
const emit = (source, t, d, v, attack, hold = 0, pan = 0) => {
const env = ac.createGain(), g = env.gain;
g.setValueAtTime(0,t);
g.linearRampToValueAtTime(v,t+attack);
if (hold*d>attack) g.linearRampToValueAtTime(v*.76,t+hold*d);
g.exponentialRampToValueAtTime(.0001,t+d);
source.connect(env);
if (pan && ac.createStereoPanner) {
const p = ac.createStereoPanner();
p.pan.value = pan; env.connect(p); p.connect(effects);
} else env.connect(effects);
};
const tone = (f, t, d, o) => {
const src = ac.createOscillator(), at = ac.currentTime+t;
src.type = o.w || 'sine'; src.frequency.setValueAtTime(f,at);
if (o.to) src.frequency.exponentialRampToValueAtTime(o.to,at+d*.68);
emit(src,at,d,o.v,o.a || .005,o.sustain,o.pan);
src.start(at); src.stop(at+d);
};
const noise = (t, d, v, type, f0, f1) => {
if (!NB) {
NB = ac.createBuffer(1,ac.sampleRate,ac.sampleRate);
const x = NB.getChannelData(0);
for (let i=0;i<x.length;i++) x[i] = rnd(-1,1);
}
const n = ac.createBufferSource(), f = ac.createBiquadFilter(), at = ac.currentTime+t;
n.buffer = NB; f.type = type; f.Q.value = 1.2;
f.frequency.setValueAtTime(f0,at); f.frequency.exponentialRampToValueAtTime(f1,at+d*.8);
n.connect(f); emit(f,at,d,v,Math.min(.048,d*.21),.34);
n.start(at,rnd(0,.5)); n.stop(at+d);
};
const sounds = cues(tone,noise,rnd);
const haptic = () => { try { if (ac && navigator.vibrate) navigator.vibrate(12); } catch (e) {} };
const duckIt = (hold, level) => {
if (!duck || !musOn) return;
const t = ac.currentTime, g = duck.gain;
g.cancelScheduledValues(t); g.setValueAtTime(g.value,t);
g.linearRampToValueAtTime(level,t+.026);
g.setValueAtTime(level,t+hold+.026); g.linearRampToValueAtTime(1,t+hold+.29);
};
const play = (name, chain) => {
if (name !== 'hover' && name !== 'cnt') last = name;
if (['send','tick','done','wa','coin'].includes(name)) {
const now = Date.now(); combo = now - comboT < 4000 ? combo+1 : 0; comboT = now;
}
if (name === 'send' || name === 'win' || name === 'wa') haptic();
if (!ac || !sfxOn() || D.hidden) return;
if (['win','rare','level','skin'].includes(name)) duckIt(.35,.47);
else if (['send','coin','wa','mew','go','streak'].includes(name)) duckIt(.13,.7);
else if (['catch','countdown','miss'].includes(name)) duckIt(.032,.79);
sounds.play(name,skin==='chloe',Math.min(7,Number.isFinite(chain) ? chain : combo));
};
let band, loading, stage = 'room', cue = 0, started = 0, resumeRoom = 0;
const sync = (restart = false) => {
if (!ac) return;
const on = musWant() && !D.hidden && !musSleep && stage!=='paused';
if (on && !band) {
if (!loading) loading = loadMusic().then(factory => {
band = factory(ac); sync();
}).catch(() => { loading = null; });
return;
}
if (on === musOn && !restart) return;
clearInterval(musT); musT = 0;
const now = ac.currentTime;
if (mus) {
if (!th.game) resumeRoom = Math.max(0,Math.floor((now-started)/th.step)) % th.length;
mus.gain.cancelScheduledValues(now); mus.gain.setTargetAtTime(0,now,on ? .045 : .006); mus = null;
}
musOn = on;
if (!on) return;
if (!duck) { duck = ac.createGain(); duck.connect(out); }
mus = ac.createGain(); mus.connect(duck); mus.gain.setValueAtTime(0,now);
mus.gain.linearRampToValueAtTime(.57,now+.115);
const key = W.FX_MUSIC || H.dataset.page || 'classic', game = stage==='game';
const pink = skin==='chloe', room = key==='hk' ? 'clean' : key;
th = band(room,pink,game,mus);
th.game = game; th.name = (game ? 'arcade' : key) + (pink ? '.chloe' : '');
let beat = game ? Math.floor(cue/th.step) : restart ? resumeRoom : 0;
started = now + .045 - beat*th.step;
const step = () => {
const time = ac.currentTime;
if (started + beat*th.step < time) beat = Math.ceil((time-started)/th.step);
while (started + beat*th.step < time+.52 && (!game || beat<th.length)) {
th.play(beat%th.length,started + beat*th.step-time,game ? .86 : I);
beat++;
}
};
step(); musT = setInterval(step,220);
};
const round = (next, elapsed=0) => {
if (stage===next) return;
stage=next; cue=elapsed;
sync(true);
};
const L = { sfx: ['\u{1F50A}', '声音开', 'Sound on'], music: ['\u{1F50A}', '全开', 'All on'], mus: ['\u{1F50A}', '只有音乐', 'Music only'], off: ['\u{1F507}', '静音', 'Muted'] };
const btn = D.createElement('button');
let sound;
btn.type = 'button'; btn.className = GAME ? 'fx-btn fx-sk' : 'fx-btn'; btn.dataset.sfx = 'off'; btn.dataset.fx = '';
if (GAME) btn.innerHTML = SK.chloe.i + '<span>Chloe</span>';
const paint = () => {
if (GAME) {
btn.setAttribute('aria-pressed', skin === 'chloe');
btn.title = txt(['Chloe 模式', 'Chloe mode']);
if (sound) for (const b of sound.children) {
const s = b.dataset.t === 's';
b.title = txt(s ? ['音效','Sound effects'] : ['音乐','Music']);
b.setAttribute('aria-label', b.title);
b.setAttribute('aria-checked', s ? sfxOn() : musWant());
}
} else {
const l = L[mode], label = txt(l.slice(1));
btn.dataset.mode = mode; btn.classList.toggle('fx-mu', musWant());
btn.innerHTML = '<i>' + l[0] + '</i><span>' + label + '</span>';
btn.setAttribute('aria-label', txt(['声音：','Sound: ']) + label);
}
};
const setMode = (m, save) => {
mode = m;
if (save) try { localStorage.setItem(KEY, m); } catch (e) {}
if (effects) effects.gain.setTargetAtTime(sfxOn() ? cueLevel : 0, ac.currentTime, .005);
paint(); sync();
};
const mountSound = el => {
if (!GAME || !el) return;
if (!sound) {
sound = D.createElement('div'); sound.className = 'fx-tg'; sound.dataset.fx = '';
for (const [k,d] of [['s','M3 9h4l5-4v14l-5-4H3ZM16 9q3 3 0 6M19 6q6 6 0 12'], ['m','M9 17V6l11-2v11M9 17a3 3 0 1 1-3-3h3m11 1a3 3 0 1 1-3-3h3']]) {
const b = D.createElement('button');
b.type = 'button'; b.dataset.t = k; b.dataset.sfx = 'off'; b.setAttribute('role','switch');
b.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="' + d + '"/><path class="slash" d="M3 3l18 18"/></svg>';
b.onclick = () => {
unlock();
const s = k === 's' ? !sfxOn() : sfxOn(), m = k === 'm' ? !musWant() : musWant();
setMode(s ? m ? 'music' : 'sfx' : m ? 'mus' : 'off', true);
play(k === 'm' && !m ? 'off' : 'on');
};
sound.appendChild(b);
}
paint();
}
if (sound.parentNode !== el) el.appendChild(sound);
};
btn.addEventListener('click', () => {
unlock();
if (GAME) return vibe();
setMode(MODES[(MODES.indexOf(mode) + 1) % 3], 1); play('tap');
});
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
let bud = null, sb, saying = false, cur = null, sayT = 0, lastLine = -1, idles = 0, bg;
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
const seen = e => !e.checkVisibility || e.checkVisibility({ visibilityProperty: true });
const textIn = (x, w) => {
const g = D.createRange(), tw = D.createTreeWalker(D.body, NodeFilter.SHOW_TEXT), out = [], on = t => t && t.right > x && t.left < x + w && t.bottom > 0 && t.top < innerHeight;
for (let n; (n = tw.nextNode());) if (n.data.trim() && !n.parentElement.closest('[data-fx],script,style')) { g.selectNodeContents(n); const ts = [...g.getClientRects()].filter(on); if (ts.length && seen(n.parentElement)) out.push(...ts); }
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
el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.setProperty('--ax', Math.max(16, Math.min(w - 16, mid - x)) + 'px');
return [!hit(y).length, dn];
};
const dismiss = () => {
clearTimeout(sayT); q.length = 0; cur = null; saying = false;
if (sb?.classList.contains('on')) sb.classList.remove('on');
};
const say = (text, o = {}) => {
if (!txt(text).trim()) return;
if (o.inside || o.tap) dismiss();
else if (cur?.[1].inside) return;
if (q.length < 3) q.push([text,o]);
if (!saying) nextSay();
};
const endSay = () => { clearTimeout(sayT); cur = null; sb.classList.remove('on'); sayT = setTimeout(nextSay, 260); };
let sayY = 0, sayL = H.lang;
W.addEventListener('scroll', () => { if (cur && Math.abs(scrollY - sayY) > 40) dismiss(); }, { passive: true });
W.addEventListener('resize', dismiss);
W.addEventListener('pagehide', dismiss);
new MutationObserver(() => { if (H.lang === sayL) return; sayL = H.lang; dismiss(); }).observe(H, { attributes: true, attributeFilter: ['lang'] });
const nextSay = () => {
const it = q.shift();
if (!(saying = !!it)) return;
const o = (cur = it)[1], text = txt(it[0]).trim(), mood = o.mood || 'happy', chars = [...text], a = D.createElement('span'), z = D.createElement('i'), b = budEl();
if (!sb) { sb = D.createElement('div'); sb.className = 'fx-say'; sb.dataset.fx = ''; sb.setAttribute('role', 'status'); }
const scene = D.querySelector('.hotelScene'), bounds = scene?.getBoundingClientRect();
const inRoom = bounds && bounds.top >= 0 && bounds.bottom <= innerHeight;
if (scene && !inRoom && !o.tap && !o.inside) return dismiss();
const parent = o.inside || (inRoom ? scene : D.body);
if (sb.parentNode !== parent) parent.appendChild(sb);
if (sb.classList.contains('fx-note')) sb.className = 'fx-say';
sb.dataset.m = mood; z.textContent = text; sb.replaceChildren(a, z);
let dn = false, note = false;
if (parent === scene) {
sb.removeAttribute('style');
const max = scene.clientHeight - sb.offsetTop - 49;
if (sb.offsetHeight > max) sb.style.fontSize = '12px';
if (sb.offsetHeight > max) {
if (!o.tap) return dismiss();
scene.after(sb); note = true;
}
}
else { const [ok, d] = place(sb, near(o.at), 3); dn = d; if (!ok && !o.tap) { cur = null; return nextSay(); } }
sayY = scrollY;
sb.className = 'fx-say on' + (dn ? ' fx-dn' : '') + (note ? ' fx-note' : '');
const voice = ac && sfxOn() && !o.inside && sounds.babble(text,mood,skin==='chloe');
if (voice) duckIt(voice,.65);
const dur = voice || chars.length * .05;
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
heart: '<path d="M12 21C-12 5 7 -2 12 6C17 -2 36 5 12 21Z"/>',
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
const s = SK[skin], o = DARK ? .42 : .32, n = Math.round((innerWidth < 600 ? 5 : 8) * Math.min(1.6, Math.max(.4, s.k)) * (LOW ? .6 : 1));
bg.innerHTML = `<div class="fx-l" style="opacity:${o}">` + [0, 1, 2].map(i => `<i class="fx-o" style="left:${[12, 88, 45][i]}%;top:${[18, 40, 88][i]}%;background:radial-gradient(closest-side,var(--fx-c${i + 1},${g[i]}),transparent);--d:${[26, 33, 41][i]}s;--dx:${[14, -12, 9][i]}vw;--dy:${[9, 11, -12][i]}vh"></i>`).join('') +
`</div><div class="fx-l" style="opacity:${o}">` + Array.from({ length: n }, (_, i) => `<i class="fx-f" style="left:${((i + .5) * 100 / n + rnd(-4, 4)).toFixed(1)}%;--s:${rnd(14, 28) | 0}px;--d:${rnd(24, 38) | 0}s;--dl:-${rnd(0, 30) | 0}s;--sw:${rnd(-40, 40) | 0}px;color:var(--fx-c4,${g[3]})"><svg viewBox="0 0 24 24" fill="currentColor">${SH[s.sh || g[4]]}</svg></i>`).join('') + '</div>';
D.body.appendChild(bg); amb();
};
const pgb = GAME && D.createElement('i'), later = f => requestAnimationFrame(() => setTimeout(f));
if (GAME) {
pgb.className = 'fx-pgb'; pgb.dataset.fx = ''; pgb.setAttribute('aria-hidden', 'true');
}
const setPal = () => { PAL = SK[skin].c ? SK[skin].c.split(' ').map(c => '#' + c) : null; };
const setSkin = (k, save) => {
if (!SK[k] || k === skin) return;
dismiss();
skin = k; H.dataset.skin = k; setPal(); clear();
if (save) try { localStorage.setItem(SKEY, k); } catch (e) {}
if (bg) later(() => skin === k && buildBg());
if (musOn) { musOn = false; sync(); }
paint();
D.dispatchEvent(new CustomEvent('fx-skin', { detail: { skin: k } }));
};
const vibe = () => {
setSkin(skin === 'chloe' ? 'classic' : 'chloe', true);
play('skin'); burst(btn, SK[skin].b, 10);
};
setPal(); paint();
addEventListener('storage', e => { if (e.key === SKEY) setSkin(SK[e.newValue] ? e.newValue : 'classic'); if (e.key === KEY && Object.hasOwn(L, e.newValue)) setMode(e.newValue); });
addEventListener('pageshow', e => {
if (!e.persisted) return;
try { setSkin(localStorage.getItem(SKEY) === 'chloe' ? 'chloe' : 'classic'); } catch {}
});
W.FX = {
play, haptic, say, burst, confetti, shake, vibe, mountSound, round,
skin: s => (s != null && setSkin(s, 1), skin),
intensity: v => (I = Math.max(0, Math.min(1, +v || 0))),
combo: v => { if (v === 0) combo = comboT = 0; return Date.now() - comboT < 4000 ? combo : 0; },
state: () => ({ mode, game: GAME, ctx: ac ? ac.state : 'none', music: musOn, timer: !!musT, theme: th?.name || '', sig: th?.sig || '', last, raf: !!raf, parts: P.length, conf: P.filter(p => p.k === 'conf').length, saying, queue: q.length, idles, zz, skin, page: H.dataset.page || '' }),
};
const mount = () => {
let m = null;
try { m = typeof W.FX_MOUNT === 'string' && D.querySelector(W.FX_MOUNT); } catch (e) {}
const to = m || D.body;
if (btn.parentNode !== to) to.appendChild(btn);
btn.classList.toggle('fx-in', !!m);
for (const e of [bg, bud, ...cv, pgb]) if (e && !e.isConnected) D.body.appendChild(e);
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
})({"classic":{"k":1,"b":"stars"},"chloe":{"k":1.15,"b":"hearts","sh":"heart","c":"ff83ab b695ff ffd7e6 f85b91 fff1ac ffffff","i":"<svg aria-hidden=\"true\" viewBox=\"0 0 100 80\"><g fill=\"#fff\" stroke=\"#602854\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M11 30C9 7 15-3 34 15Q50 11 66 15C86-5 91 10 89 30C104 58 86 77 50 77S-4 58 11 30Z\"/><g stroke=\"none\"><path d=\"M9 49Q17 69 50 69T91 49Q90 75 50 75T9 49\" fill=\"#ffe5f3\"/><path d=\"M17 25Q15 7 28 18ZM83 25Q85 7 72 18Z\" fill=\"#ff9abe\"/><path fill=\"#ff8fad\" d=\"M23 63c-12-7-4-13 0-8c4-5 12 1 0 8M77 63c-12-7-4-13 0-8c4-5 12 1 0 8\"/><g class=\"rsBlink\"><ellipse cx=\"31\" cy=\"46\" rx=\"4.3\" ry=\"5.6\" fill=\"#421c48\"/><circle cx=\"30\" cy=\"44\" r=\"1.15\"/><ellipse cx=\"69\" cy=\"46\" rx=\"4.3\" ry=\"5.6\" fill=\"#421c48\"/><circle cx=\"68\" cy=\"44\" r=\"1.15\"/></g></g><path d=\"M50 54c-9-5-3-10 0-7c3-3 9 2 0 7Z\" fill=\"#ff729e\" stroke-width=\"1.5\"/><path d=\"M14 48 3 45m11 10L3 58M86 48l11-3M86 55l11 3\" stroke-width=\"2.5\"/><g transform=\"translate(73 20) rotate(19)\" stroke-width=\"2.5\"><path fill=\"#ff4592\" d=\"M0-2Q-19-20-19-5Q-25 13-9 9L0 5Q22 18 19 1Q20-17 0-2Z\"/><path d=\"M-15-4q0-5 6-1M10-4q5-4 5 1\" stroke=\"#ffb6d6\"/><path d=\"M-9 2l6-1m6 0 6 1\" stroke=\"#bc235d\"/><circle cy=\"1\" r=\"5.6\" fill=\"#ffd46a\"/><circle cy=\"-.4\" r=\"3.5\" stroke=\"none\"/></g></g></svg>"}},function cues(tone, noise, random) {
const keys = [[262, 392, 523, 659, 784, 1047], [262, 349, 523, 698, 880, 1047]];
const voice = { happy: [374, .077, 1.16], cheer: [443, .065, 1.24], think: [322, .094, 1.04], sleepy: [273, .12, .81], wow: [410, .074, 1.32] };
const wood = (f, t, d, v, pan = 0) => {
tone(f, t, d, { a: .003, v, pan });
tone(f * 2.98, t, d * .24, { a: .002, v: v * .16, pan });
};
const glass = (f, t, d, v, pan = 0) => {
tone(f, t, d, { a: .008, v, pan, sustain: .15 });
tone(f * 2.01, t, d * .58, { a: .005, v: v * .13, pan });
tone(f * 2.76, t, d * .25, { a: .003, v: v * .075, pan });
};
const brush = (t, d, v, f, to) => noise(t, d, v, 'bandpass', f, to);
const bubble = (f, to, t, d, v, pan = 0) => {
tone(f, t, d, { a: .01, v, to, pan, w: 'triangle', sustain: .1 });
tone(f * .51, t, d * .82, { a: .007, v: v * .24, to: to * .48, pan });
};
const phrase = (pink, notes, gap, d, v) => notes.forEach((n, i) =>
glass(keys[+pink][n], i * gap, d + i * .025, v, (i % 3 - 1) * .28));
const chord = (pink, t, d, v) => [0, 1, 2, 3].forEach((n, i) =>
tone(keys[+pink][n], t + i * .016, d, { a: .034, v: v * (i === 0 ? 1 : .68), pan: (i - 1.5) * .17, sustain: .2 }));
const lift = combo => [1, 1, 1.06, 1.12, 1.12, 1.26, 1.33, 1.41][combo] || 1;
const sfx = {
tap: pink => {
wood(random(300, 324), 0, .076, .075);
brush(0, .031, .045, pink ? 1420 : 970, 580);
},
tick: (pink, combo) => {
wood(keys[+pink][combo >= 6 ? 3 : combo >= 3 ? 2 : 1], 0, .12, .079);
wood(228, .015, .062, .043, .12);
brush(0, .037, .041, 1530, 690);
},
send: (pink, combo) => {
bubble(246, pink ? 510 : 420, 0, .17, .082, -.3);
brush(.018, .15, .043, 650, 1680);
glass(keys[+pink][combo >= 4 ? 4 : 2], .094, .26, .099, .27);
},
coin: (pink, combo) => {
wood(294, 0, .095, .076);
phrase(pink, combo >= 4 ? [2, 4, 5] : [1, 2, 3], .058, .2, .102);
},
win: pink => {
phrase(pink, [1, 2, 3, 5], .097, .26, .111);
chord(pink, .31, .54, .032);
brush(.29, .21, .044, 980, 1780);
},
level: pink => {
wood(196, 0, .23, .082);
phrase(pink, [1, 2, 3, 4], .085, .25, .102);
chord(pink, .39, .87, .034);
glass(keys[+pink][5], .415, .68, .098, .29);
glass(keys[+pink][4], .61, .46, .046, -.27);
brush(.36, .44, .035, 710, 1610);
},
whoosh: () => brush(0, .31, .11, 420, 1750),
error: () => {
bubble(318, 278, 0, .13, .086, -.13);
bubble(271, 222, .111, .19, .076, .13);
},
primary: pink => {
wood(pink ? 349 : 392, 0, .105, .079, -.12);
glass(523, .052, .18, .066, .13);
},
secondary: () => {
wood(342, 0, .088, .065);
brush(0, .053, .05, 1270, 580);
},
nav: pink => {
brush(0, .13, .063, 530, 1480);
bubble(268, pink ? 365 : 430, .032, .12, .055);
},
tab: pink => {
wood(pink ? 510 : 580, 0, .057, .059);
brush(0, .026, .035, 1620, 970);
},
on: pink => phrase(pink, [1, 2], .064, .14, .075),
off: pink => phrase(pink, [2, 1], .064, .13, .056),
open: pink => {
brush(0, .18, .065, 440, 1040);
glass(pink ? 349 : 392, .048, .22, .063, -.13);
glass(523, .119, .22, .046, .16);
},
close: () => {
brush(0, .102, .07, 980, 360);
wood(238, .043, .12, .082);
},
copy: () => {
brush(0, .045, .048, 1190, 1870);
wood(462, .019, .064, .074, -.17);
wood(601, .075, .085, .062, .2);
},
wa: (pink, combo) => {
brush(0, .17, .063, 620, 1530);
phrase(pink, combo >= 3 ? [1, 3, 4] : [0, 1, 3], .061, .19, .094);
},
done: (pink, combo) => {
wood(349, 0, .127, .092);
phrase(pink, combo >= 3 ? [2, 4] : [1, 3], .068, .22, .091);
},
undo: () => bubble(510, 312, 0, .21, .084),
hover: () => tone(random(500, 568), 0, .047, { a: .009, v: .014 }),
cnt: () => wood(random(350, 384), 0, .045, .025),
pop: pink => {
bubble(226, pink ? 410 : 460, 0, .128, .067);
brush(0, .037, .044, 880, 1490);
},
sparkle: pink => phrase(pink, [2, 4, 5], .053, .19, .071),
skin: pink => {
if (pink) sfx.mew(true);
phrase(pink, pink ? [1, 2, 3] : [1, 2], pink ? .103 : .07, .19, pink ? .057 : .083);
},
catch: (pink, combo) => {
const f = lift(combo);
bubble(227 * f, (pink ? 420 : 467) * f, 0, .102, .107, -.13);
wood(keys[+pink][combo >= 4 ? 3 : 2], .041, .16, .088, .15);
brush(0, .038, .064, 820, 1330);
},
rare: pink => {
bubble(204, pink ? 430 : 494, 0, .185, .113);
phrase(pink, [2, 3, 4, 5], .073, .26, .095);
chord(pink, .22, .48, .021);
},
miss: () => {
brush(0, .16, .062, 760, 410);
bubble(275, 194, .025, .19, .055);
},
streak: pink => {
phrase(pink, [2, 3, 4], .061, .2, .099);
wood(196, .125, .19, .054);
},
go: pink => {
phrase(pink, [0, 1, 3], .061, .21, .103);
chord(pink, .128, .37, .034);
},
countdown: pink => wood(pink ? 349 : 392, 0, .115, .09),
mew: pink => {
const f = random(352, 372) * (pink ? 1 : .91);
bubble(f * .75, f, 0, .104, .043);
tone(f, .069, .24, { a: .024, v: .064, to: f * 1.4, sustain: .26 });
tone(f * 2, .077, .144, { a: .024, v: .021, to: f * 2.67, w: 'triangle' });
tone(f * 1.34, .217, .178, { a: .024, v: .048, to: f * .76, w: 'triangle' });
brush(.233, .12, .027, 1120, 620);
},
};
const play = (name, pink = false, combo = 0) => {
if (Object.prototype.hasOwnProperty.call(sfx, name)) sfx[name](!!pink, combo);
};
const babble = (text, mood, pink) => {
if (!text) return 0;
const [base, gap, end] = Object.prototype.hasOwnProperty.call(voice, mood) ? voice[mood] : voice.happy;
const syllables = String(text).match(/[\u3040-\u30ff\u3400-\u9fff]|[aeiouy]+/gi) || ['a'];
const count = Math.min(syllables.length, 7);
for (let i = 0; i < count; i++) {
const s = syllables[count === 1 ? 0 : Math.round(i * (syllables.length - 1) / (count - 1))];
const f = base * (1 + ((s.charCodeAt(0) + i * 7) % 9 - 4) * .028);
const t = i * gap + (i % 2) * gap * .1;
const d = gap * (i === count - 1 ? 1.28 : .95);
bubble(f, f * (i === count - 1 ? end : 1.09), t, d, i % 2 ? .04 : .053);
tone(f * 2.04, t, d * .76, { a: .014, v: pink ? .013 : .008, to: f * 1.92 });
}
return (count + .4) * gap;
};
return { play, babble };
},async () => (await import('./music-a619e30e93.js')).default);;window.ThamuArcade = { async open(button) {
    if (button.hasAttribute('aria-busy')) return;
    button.setAttribute('aria-busy','true');
    try { await import('./arcade-621cafd498.js'); window.ThamuArcade.open(button); }
    catch { window.FX.say(['游戏加载失败，请再试一次。','Game could not load. Please try again.'], {at:button}); }
    finally { button.removeAttribute('aria-busy'); }
  }};;(function mount(scene, icons, catIcon) {
  const d=document, html=d.documentElement, root=d.getElementById('app');
  if(!root || !window.FX || !d.querySelector('header.top')) return;
  const page = root.querySelector('#hero.hero') ? 'partners' : html.dataset.page;
  if (!page) return;
  html.dataset.page=page;
  const poster=d.createElement('div');
  poster.className='hotelScene';
  poster.innerHTML=scene+'<button type="button" class="hotelHost" data-sfx="off"></button><button type="button" class="hotelPlay" data-sfx="sparkle"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M5 3Q5 1 8 3L21 11Q23 12 21 14L8 22Q5 24 5 21Z" fill="currentColor"/></svg><span></span></button>';
  const host=poster.querySelector('.hotelHost'), play=poster.querySelector('.hotelPlay');
  play.querySelector('svg').classList.add('catBase');
  play.insertAdjacentHTML('afterbegin','<svg class="catAlt" aria-hidden="true" viewBox="0 0 124 80" width="31" height="22"><use href="#rschloe"/><path d="M92 20v40l31-20z" fill="currentColor"/></svg>');
  FX.mountSound(poster);
  play.onclick=()=>window.ThamuArcade.open(play);
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  // Three discovery stars per room. These never mark work done or open an outgoing message.
  const trail={
    home:[['#tour','Start the hotel tour','开始酒店导览'],['.tile','Check a night on the chart','点一下图表中的某天']],
    desk:[['[data-tab]','Explore a guest group','查看一个客群'],['[data-game]','Check your streak','查看连胜']],
    owner:[['#b1 summary','Check tonight’s rooms','看看今晚的客房'],['#b2 summary','Look at price tips','查看房价建议']],
    grow:[['[data-lv]','Open a stage','打开一个关卡'],['[data-q]','Try the quick quiz','试试小测验']],
    hk:[['[data-day]','Choose a day on the chart','点一下图表选日期'],['[data-pl]','Pick a note language','选择排班文字的语言']],
    partners:[['[data-sf]','Filter by reply stage','按回复进度筛选'],['[data-go-card],.ph[data-open]','Explore a partner','看看合作伙伴']]
  };
  if(!trail[page])return;
  const quests=[['.hotelHost','Say hi to the host','和店长打招呼'],...trail[page]];
  const prefix='thamu.discover.'+(d.querySelector('.top .demo')?'demo.':'shift.');
  function read(k){try{return Number(localStorage.getItem(prefix+k))&7}catch{return 0}}
  let stars=read(page);
  const star=icons.out, medal=d.createElement('button');
  for(const k in icons) if(k!=='garden') icons[k]=catIcon(k,icons[k]);
  const house=catIcon('home',star);
  medal.className='hotelStars';
  medal.type='button';
  poster.append(medal);
  const word=(a,b)=>html.lang.startsWith('en')?a:b;
  function paintStars(){
    const n=quests.filter((_,i)=>stars&(1<<i)).length;
    medal.innerHTML=quests.map((_,i)=>'<i class="'+(stars&(1<<i)?'lit':'')+'">'+star+'</i>').join('');
    medal.title=word('Explore this room','探索这个房间')+' '+n+'/3';
    medal.setAttribute('aria-label',medal.title);
    poster.classList.toggle('allStars',stars===7);
  }
  medal.onclick=()=>{
    const sheet=d.createElement('dialog');
    sheet.className='hotelQuests';sheet.dataset.fx='';
    sheet.setAttribute('aria-labelledby','hotelQuestTitle');
    const tasks=quests.map(([s,en,zh],i)=>[d.querySelector(s),word(en,zh),stars&(1<<i)]);
    sheet.innerHTML='<form method="dialog"><button aria-label="'+word('Close','关闭')+'">×</button></form><h2 id="hotelQuestTitle">'+word('Room stars','房间星星')+'</h2><p>'+word('Explore to light up the stars.','完成探索，点亮星星。')+'</p>'+
      tasks.map(([target,label,got],i)=>'<button type="button" class="questJump '+(got?'lit':'')+'" '+(!target?'disabled':'')+'><i>'+star+'</i><span>'+label+'</span>'+(got?'✓':target?'›':'')+'</button>').join('');
    sheet.querySelectorAll('.questJump').forEach((btn,i)=>btn.onclick=()=>{
      sheet.close();
      const el=tasks[i][0];
      if(!el)return;
      el.focus({preventScroll:true});el.scrollIntoView({block:'center',behavior:reduce.matches?'instant':'smooth'});
      el.classList.add('questTarget');setTimeout(()=>el.classList.remove('questTarget'),2400);
    });
    sheet.onclose=()=>sheet.remove();
    sheet.onclick=e=>{if(e.target===sheet)sheet.close()};
    d.body.append(sheet);sheet.showModal();
  };
  d.addEventListener('click',e=>{
    const i=quests.findIndex(([s])=>e.target.closest(s));
    if(i<0||!poster.isConnected)return;
    const gain=!(stars&(1<<i));
    if(gain){
      stars|=1<<i;
      try{localStorage.setItem(prefix+page,String(stars))}catch{}
      paintStars();
      const prize=stars===7?'level':'coin';
      if(i===0) setTimeout(()=>FX.play(prize),html.dataset.skin==='chloe'?340:105);
      else FX.play(prize);
    }
    if(!reduce.matches){
      for(const land of poster.querySelectorAll('.rsLandmark'))land.animate([{scale:'1'},{scale:'1.06 .91'},{scale:'.98 1.07'},{scale:'1'}],{duration:540});
      if(gain){
        const pop=d.createElement('i'),r=e.target.getBoundingClientRect();
        pop.innerHTML=star;pop.className='questPop';pop.dataset.fx='';
        pop.style.left=Math.min(innerWidth-54,Math.max(4,r.left+r.width/2-24))+'px';
        pop.style.top=Math.max(65,r.top)+'px';d.body.append(pop);
        setTimeout(()=>pop.remove(),880);
      }
    }
  },true);
  addEventListener('storage',e=>{if(e.key===prefix+page){stars=read(page);paintStars()}});

  // Keep the same host when the room re-renders. A tap changes her outfit.
  let count=0,last=0,previous;
  const looks=[['Sweetheart','甜心裙'],['Tiny wheels','小小车'],['Zoom!','超跑！'],['Beach day','去海边'],['Fairy dust','小仙女']];
  let look=({desk:1,grow:4,partners:2})[page]||0;
  const dress=()=>{
    poster.dataset.look=look;
    const label=html.dataset.skin==='chloe' ? word('Chloe. Tap for a new outfit','点一下，给 Chloe 换装') : word('Say hi to the host','和店长打招呼');
    host.setAttribute('aria-label',label);
    host.title=label;
  };
  d.addEventListener('fx-skin',dress);
  host.onclick=()=>{
    count=performance.now()-last<1700 ? count%3+1 : 1;
    last=performance.now();
    FX.play(html.dataset.skin==='chloe' && count===1 ? 'mew' : ['pop','sparkle','win'][count-1]);
    if(!reduce.matches){
      FX.burst(host,html.dataset.skin==='chloe'?'hearts':'stars',count*6);
      poster.querySelector('.rsBounce')?.animate([{translate:'0 0'},{translate:'0 -10px',rotate:'-6deg'},{translate:'0 0'}],{duration:380,easing:'ease-out'});
    }
    const pink=html.dataset.skin==='chloe';
    if(pink){look=(look+1)%looks.length;dress()}
    FX.say(pink ? word(...looks[look]) : [['叮！','Ding!'],['叮叮！','Ding ding!'],['欢迎光临！','Welcome in!']][count-1],{inside:poster,mood:'cheer'});
  };
  // The actual garden has seven stages. The pot follows the team's saved work.
  function plant(level) {
    const blooms=[[27,11],[11,19],[43,19]].slice(0,Math.max(0,level-3)).map(([x,y])=>
      '<g transform="translate('+x+' '+y+')"><path d="M0 8V13" stroke-width="2"/><path fill="var(--gum)" stroke-width="2" d="M0-6C4-14 11-7 7-3C15 0 9 9 4 6C2 13-6 10-5 5C-14 6-12-4-7-4C-9-11-2-12 0-6Z"/><circle r="3" fill="#ffe457" stroke="none"/></g>').join('');
    const bud=level?'<path d="M26 30Q17 18 23 9q13 6 6 20z" fill="#54dea4"/>':'<ellipse cx="27" cy="23" rx="8" ry="6" fill="#ffd275"/>';
    return icons.garden.replace(/<path [^>]+>/,part=>(level>=2?part:'')+(level===1||level>=3||!level?bud:'')+blooms);
  }
  const maps=['desk','owner','grow','hk','partners'];
  function arrange(){
    const pl=root.querySelector('section.pl'), top=d.querySelector('header.top');
    const picks=root.querySelector(page==='home' ? '.daily-choices' : '.pr-links');
    if(!top || poster.isConnected) return;
    if(page==='desk'&&!pl) return; // Stay out of the one-at-a-time, game and payment screens.
    const en=html.lang.startsWith('en');
    dress();
    play.querySelector('span').textContent=en?'Play':'开玩';
    play.setAttribute('aria-label',en?'Play a 20 second game':'玩一局 20 秒小游戏');
    paintStars();
    const pot = catIcon('garden',plant(Number(pl?.dataset.garden)||0));
    const back=top.querySelector('a.hm');
    if(back && !back.querySelector('svg')) back.insertAdjacentHTML('afterbegin',house);
    // The owner page uses its original bell for each heading. Let Chloe take each job in pink.
    d.querySelectorAll('svg.bell:not([data-costume])').forEach((el,i)=>{
      el.dataset.costume='';
      const art=page==='home' ? house : icons[['owner','desk','grow','keep','care','partners','hk'][i]||'out'];
      el.innerHTML='<g class="catBase">'+el.innerHTML+'</g><g class="catAlt" transform="translate(2 2) scale(2.15)">'+art.slice(art.indexOf('>')+1,-6)+'</g>';
    });
    if(pl) {
      pl.prepend(poster);
      pl.querySelectorAll('.plc b').forEach((el,i)=>{
        const icon=['out','care','keep','garden'][i];
        if(icon) el.innerHTML=(i===3?pot:icons[icon])+'<span>'+ (el.textContent.match(/\d+$/)?.[0]||'')+'</span>';
      });
      const progress=pl.querySelector('progress');
      if(progress){
        if(!reduce.matches && previous!=null && previous<progress.value){
          const target=pl.querySelector('.plg');
          target.animate([{scale:'1'},{scale:'1.14',rotate:'5deg'},{scale:'1'}],{duration:480});
          FX.burst(target,progress.value===progress.max?'hearts':'stars',12);
        }
        previous=progress.value;
      }
    } else if(picks) picks.after(poster); // Keep prices and both money links first without a shift summary.
    else if(root.contains(top)) top.after(poster);
    else root.prepend(poster); // Home's header sits outside #app: the scene styles (size, bubble) only reach #app.
    if(page==='home'){
      const doors=root.querySelector('.doors'), garden=root.querySelector('.gd-e');
      if(doors){
        (pl||poster).after(doors);
        doors.querySelectorAll('.ic').forEach((s,i)=>s.innerHTML=icons[maps[i]]);
      }
      if(garden)garden.innerHTML=pot;
      const logo=root.querySelector('.ht');
      if(logo)root.querySelector('.dd')?.append(logo);
    }
  }
  arrange();
  new MutationObserver(arrange).observe(root,{childList:true});
})("<svg xmlns=\"http://www.w3.org/2000/svg\" class=\"resortView\" aria-hidden=\"true\" focusable=\"false\" viewBox=\"0 0 400 160\" preserveAspectRatio=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><defs><linearGradient id=\"rssky\" x2=\"0\" y2=\"100%\"><stop offset=\"0\" stop-color=\"var(--rs-sky)\"/><stop offset=\"1\" stop-color=\"var(--rs-mist)\"/></linearGradient><linearGradient id=\"rssea\" x2=\"0\" y2=\"100%\"><stop offset=\"0\" stop-color=\"var(--rs-sea)\"/><stop offset=\"1\" stop-color=\"var(--rs-foam)\"/></linearGradient><linearGradient id=\"rswall\" x2=\"0\" y2=\"100%\"><stop offset=\"0\" stop-color=\"#fff9e0\"/><stop offset=\"1\" stop-color=\"var(--rs-cake)\"/></linearGradient><linearGradient id=\"rsroof\" x2=\"0\" y2=\"100%\"><stop offset=\"0\" stop-color=\"var(--rs-roof)\"/><stop offset=\"1\" stop-color=\"var(--rs-tile)\"/></linearGradient><linearGradient id=\"rsglass\" x2=\"0\" y2=\"100%\"><stop offset=\"0\" stop-color=\"var(--rs-glass)\"/><stop offset=\"1\" stop-color=\"var(--rs-shine)\"/></linearGradient><linearGradient id=\"rsbell\" x2=\"0\" y2=\"100%\"><stop offset=\"0\" stop-color=\"#fff988\"/><stop offset=\"0.5\" stop-color=\"#ffda27\"/><stop offset=\"1\" stop-color=\"#ff9820\"/></linearGradient><linearGradient id=\"rsfur\" x2=\"0\" y2=\"100%\"><stop offset=\"0\" stop-color=\"#fff\"/><stop offset=\"0.5\" stop-color=\"#fff7e2\"/><stop offset=\"1\" stop-color=\"#ffc9b1\"/></linearGradient><g id=\"rsbadge\"><g class=\"rsSun\"><path d=\"M0-8L2-3L8-2L4 2L5 7L0 5L-5 7L-4 2L-8-2L-2-3Z\" fill=\"#ffdb35\" stroke=\"var(--rs-edge)\" stroke-width=\"1.6\"/></g><g class=\"rsPink\"><path d=\"M0 6C-17-5-4-10 0-5C4-10 17-5 0 6Z\" fill=\"#ff5772\" stroke=\"var(--rs-edge)\" stroke-width=\"1.6\"/></g></g><g id=\"rsheart\"><path d=\"M0 6C-17-5-4-10 0-5C4-10 17-5 0 6Z\" fill=\"#ff5772\" stroke=\"var(--rs-ink)\" stroke-width=\"1.3\"/><ellipse cx=\"-3\" cy=\"-3\" rx=\"1.5\" ry=\"1\" fill=\"#fff\"/></g><g id=\"rsglint\"><path d=\"M0-8Q1-1 6 0Q1 1 0 8Q-1 1-6 0Q-1-1 0-8\" fill=\"#fff\"/></g><g id=\"rscloud\"><path d=\"M-29 0Q-33-10-21-9C-24-20-10-25-4-20C3-36 24-25 21-12Q35-14 35 0Z\" fill=\"#fff\"/></g><g id=\"rsbud\"><ellipse cy=\"-3.3\" rx=\"2.6\" ry=\"3.3\" fill=\"#ff5772\" transform=\"rotate(0)\"/><ellipse cy=\"-3.3\" rx=\"2.6\" ry=\"3.3\" fill=\"#ff5772\" transform=\"rotate(72)\"/><ellipse cy=\"-3.3\" rx=\"2.6\" ry=\"3.3\" fill=\"#ff5772\" transform=\"rotate(144)\"/><ellipse cy=\"-3.3\" rx=\"2.6\" ry=\"3.3\" fill=\"#ff5772\" transform=\"rotate(216)\"/><ellipse cy=\"-3.3\" rx=\"2.6\" ry=\"3.3\" fill=\"#ff5772\" transform=\"rotate(288)\"/><ellipse cx=\"0\" cy=\"0\" rx=\"2.4\" ry=\"2.4\" fill=\"#ffdb35\"/></g><g id=\"rsbush\"><path d=\"M-29 0Q-31-13-19-14Q-19-26-8-24Q4-34 11-21Q25-22 23-10Q33-8 30 0Z\" fill=\"var(--rs-leaf)\" stroke=\"var(--rs-edge)\" stroke-width=\"1.2\"/><path d=\"M-26-5Q-28-14-17-12Q-18-25-8-22Q4-32 10-19Q19-22 21-12Q12-16 7-10Q0-17-7-8Q-18-12-26-5\" fill=\"var(--rs-lime)\"/><path d=\"M-12-18q4-3 6 1M9-15l3-1M-2-23l2-1\" fill=\"none\" stroke=\"var(--rs-tip)\" stroke-width=\"2.4\"/><use href=\"#rsbud\" transform=\"translate(-15 -8) rotate(0) scale(0.75)\"/><use href=\"#rsbud\" transform=\"translate(2 -12) rotate(0) scale(0.6)\"/><use href=\"#rsbud\" transform=\"translate(14 -6) rotate(0) scale(0.8)\"/></g><g id=\"rspalm\"><path d=\"M-3 1Q0-38 17-59L20-56Q7-36 6 1Z\" fill=\"#bb6439\" stroke=\"var(--rs-edge)\" stroke-width=\"2\"/><path d=\"M1-9l4 2M2-20l4 2M5-32l4 2M10-43l4 2\" fill=\"none\" stroke=\"var(--rs-cake)\" stroke-width=\"2\"/><g transform=\"translate(18 -55)\"><g transform=\"rotate(-115) scale(1)\"><path d=\"M0 0C5-17 33-15 39 5L26 0L28 5L19 2L20 6Q10 1 0 4Z\" fill=\"var(--rs-lime)\" stroke=\"var(--rs-ink)\" stroke-width=\"1.6\"/><path d=\"M2-1Q13-10 27-6Q12-6 2 2\" fill=\"var(--rs-tip)\"/></g><g transform=\"rotate(-68) scale(0.88)\"><path d=\"M0 0C5-17 33-15 39 5L26 0L28 5L19 2L20 6Q10 1 0 4Z\" fill=\"var(--rs-leaf)\" stroke=\"var(--rs-ink)\" stroke-width=\"1.6\"/><path d=\"M2-1Q13-10 27-6Q12-6 2 2\" fill=\"var(--rs-tip)\"/></g><g transform=\"rotate(-16) scale(1)\"><path d=\"M0 0C5-17 33-15 39 5L26 0L28 5L19 2L20 6Q10 1 0 4Z\" fill=\"var(--rs-lime)\" stroke=\"var(--rs-ink)\" stroke-width=\"1.6\"/><path d=\"M2-1Q13-10 27-6Q12-6 2 2\" fill=\"var(--rs-tip)\"/></g><g transform=\"rotate(32) scale(0.88)\"><path d=\"M0 0C5-17 33-15 39 5L26 0L28 5L19 2L20 6Q10 1 0 4Z\" fill=\"var(--rs-leaf)\" stroke=\"var(--rs-ink)\" stroke-width=\"1.6\"/><path d=\"M2-1Q13-10 27-6Q12-6 2 2\" fill=\"var(--rs-tip)\"/></g><g transform=\"rotate(84) scale(1)\"><path d=\"M0 0C5-17 33-15 39 5L26 0L28 5L19 2L20 6Q10 1 0 4Z\" fill=\"var(--rs-lime)\" stroke=\"var(--rs-ink)\" stroke-width=\"1.6\"/><path d=\"M2-1Q13-10 27-6Q12-6 2 2\" fill=\"var(--rs-tip)\"/></g><g transform=\"rotate(135) scale(0.88)\"><path d=\"M0 0C5-17 33-15 39 5L26 0L28 5L19 2L20 6Q10 1 0 4Z\" fill=\"var(--rs-leaf)\" stroke=\"var(--rs-ink)\" stroke-width=\"1.6\"/><path d=\"M2-1Q13-10 27-6Q12-6 2 2\" fill=\"var(--rs-tip)\"/></g><ellipse cx=\"-4\" cy=\"3\" rx=\"4\" ry=\"4\" fill=\"var(--rs-shade)\" stroke=\"var(--rs-edge)\" stroke-width=\"1.6\"/><ellipse cx=\"3\" cy=\"5\" rx=\"4\" ry=\"4\" fill=\"var(--rs-roof)\" stroke=\"var(--rs-edge)\" stroke-width=\"1.6\"/></g></g><g id=\"rspane\"><rect x=\"-7\" y=\"0\" width=\"14\" height=\"18\" rx=\"6\" fill=\"url(#rsglass)\" stroke=\"var(--rs-edge)\" stroke-width=\"1.6\"/><path d=\"M0 1V16M-6 7H6\" fill=\"none\" stroke=\"#fff9e0\" stroke-width=\"1.4\"/><rect x=\"-9\" y=\"15\" width=\"18\" height=\"4\" rx=\"2\" fill=\"#fff9e0\" stroke=\"var(--rs-edge)\" stroke-width=\"1\"/><path d=\"M-7 14q0-5 5-3q4-5 7 0q4-1 3 3\" fill=\"var(--rs-leaf)\"/><use href=\"#rsbud\" transform=\"translate(-3 12) rotate(0) scale(0.46)\"/><use href=\"#rsbud\" transform=\"translate(4 13) rotate(0) scale(0.4)\"/></g><g id=\"rswing\"><rect x=\"-32\" y=\"53\" width=\"64\" height=\"63\" rx=\"2\" fill=\"url(#rswall)\" stroke=\"var(--rs-edge)\" stroke-width=\"2\"/><rect x=\"-31\" y=\"78\" width=\"62\" height=\"4\" rx=\"0\" fill=\"var(--rs-shade)\"/><path d=\"M-35 55L-26 35H26L35 55Z\" fill=\"url(#rsroof)\" stroke=\"var(--rs-edge)\" stroke-width=\"2\"/><path d=\"M-22 38l-5 14\" fill=\"none\" stroke=\"var(--rs-roof)\" stroke-width=\"2.5\"/><path d=\"M-13 38l-3 14\" fill=\"none\" stroke=\"var(--rs-roof)\" stroke-width=\"2.5\"/><path d=\"M-4 38l-1 14\" fill=\"none\" stroke=\"var(--rs-roof)\" stroke-width=\"2.5\"/><path d=\"M5 38l1 14\" fill=\"none\" stroke=\"var(--rs-roof)\" stroke-width=\"2.5\"/><path d=\"M14 38l3 14\" fill=\"none\" stroke=\"var(--rs-roof)\" stroke-width=\"2.5\"/><path d=\"M23 38l5 14\" fill=\"none\" stroke=\"var(--rs-roof)\" stroke-width=\"2.5\"/><g class=\"rsPink\"><path d=\"M-27 35H26V43Q21 48 16 42Q11 46 7 42V47A4 4 0 0 1-1 47V43Q-6 47-11 42Q-16 46-19 42V45A4 4 0 0 1-27 45Z\" fill=\"#fff\" stroke=\"var(--rs-edge)\" stroke-width=\"1.3\"/><path d=\"M-27 35Q-18 25-11 33Q-5 23 3 33Q12 25 23 35\" fill=\"#fff\" stroke=\"var(--rs-edge)\" stroke-width=\"1.3\"/><path d=\"M-10 33C-16 25-8 20-3 23C2 18 9 23 5 31Q0 37-10 33Z\" fill=\"#ff5772\" stroke=\"var(--rs-edge)\" stroke-width=\"1.6\"/><path d=\"M-8 24l-4-5 7 1 4-5 1 6 4 2Z\" fill=\"#80df71\" stroke=\"var(--rs-edge)\" stroke-width=\"1.2\"/><ellipse cx=\"-6\" cy=\"28\" rx=\"1\" ry=\"1\" fill=\"#fff\"/><ellipse cx=\"1\" cy=\"26\" rx=\"1\" ry=\"1\" fill=\"#fff\"/><ellipse cx=\"-1\" cy=\"31\" rx=\"1\" ry=\"1\" fill=\"#fff\"/></g><rect x=\"-35\" y=\"52\" width=\"70\" height=\"6\" rx=\"3\" fill=\"#fff9e0\" stroke=\"var(--rs-edge)\" stroke-width=\"1.6\"/><use href=\"#rspane\" transform=\"translate(-20 61) rotate(0) scale(1)\"/><use href=\"#rspane\" transform=\"translate(0 61) rotate(0) scale(1)\"/><use href=\"#rspane\" transform=\"translate(20 61) rotate(0) scale(1)\"/><use href=\"#rspane\" transform=\"translate(-20 84) rotate(0) scale(1)\"/><use href=\"#rspane\" transform=\"translate(0 84) rotate(0) scale(1)\"/><use href=\"#rspane\" transform=\"translate(20 84) rotate(0) scale(1)\"/></g><g id=\"rseye\"><ellipse cx=\"0\" cy=\"0\" rx=\"5.3\" ry=\"7\" fill=\"var(--rs-ink)\"/><ellipse cx=\"-1.5\" cy=\"-2.5\" rx=\"2.2\" ry=\"2.2\" fill=\"#fff\"/><ellipse cx=\"2\" cy=\"2\" rx=\"1\" ry=\"1\" fill=\"#fff\"/></g><g id=\"rsblush\"><ellipse cx=\"0\" cy=\"0\" rx=\"7\" ry=\"3.8\" fill=\"#ff8480\"/><path d=\"M-3 1l1-2m3 2 1-2\" fill=\"none\" stroke=\"#ffcbad\" stroke-width=\"1.4\"/></g><g id=\"rsbow\"><path d=\"M0 0C-22-20-21 17 0 4C21 17 22-20 0 0Z\" fill=\"#ff5772\" stroke=\"var(--rs-ink)\" stroke-width=\"2.6\"/><path d=\"M-10-2l5 3m14-3-5 3\" fill=\"none\" stroke=\"#bb2456\" stroke-width=\"2\"/><ellipse cx=\"0\" cy=\"1\" rx=\"5\" ry=\"5\" fill=\"#ffdb35\" stroke=\"var(--rs-ink)\" stroke-width=\"2\"/></g><linearGradient id=\"rsdusk\" x2=\"0\" y2=\"100%\"><stop offset=\"0\" stop-color=\"#292675\"/><stop offset=\"0.5\" stop-color=\"var(--rs-glass)\"/><stop offset=\"1\" stop-color=\"#ffab85\"/></linearGradient><g id=\"rsbubble\"><ellipse cx=\"0\" cy=\"0\" rx=\"10\" ry=\"10\" fill=\"#ffffff55\" stroke=\"var(--rs-glass)\" stroke-width=\"1.2\"/><ellipse cx=\"0\" cy=\"0\" rx=\"9\" ry=\"9\" fill=\"none\" stroke=\"#fff\" stroke-width=\"1.6\"/><path d=\"M-6-2q1-4 5-4\" fill=\"none\" stroke=\"#fff\" stroke-width=\"2.4\"/><path d=\"M2 7q4-1 5-5\" fill=\"none\" stroke=\"#ffb8ff\" stroke-width=\"2\"/></g><g id=\"rsbag\"><rect x=\"-9\" y=\"-25\" width=\"18\" height=\"11\" rx=\"3\" fill=\"none\" stroke=\"var(--rs-ink)\" stroke-width=\"3\"/><rect x=\"-25\" y=\"-19\" width=\"50\" height=\"36\" rx=\"6\" fill=\"url(#rsroof)\" stroke=\"var(--rs-ink)\" stroke-width=\"2.5\"/><path d=\"M-16-18v34m32-34v34\" fill=\"none\" stroke=\"var(--rs-cake)\" stroke-width=\"4\"/><use href=\"#rsbadge\" transform=\"translate(0 0) rotate(-15) scale(1.2)\"/></g><g id=\"rskey\"><ellipse cx=\"0\" cy=\"1\" rx=\"3\" ry=\"3\" fill=\"var(--rs-ink)\"/><path d=\"M0 9v13h6m-6-5h4\" fill=\"none\" stroke=\"var(--rs-edge)\" stroke-width=\"6\"/><path d=\"M0 9v13h6m-6-5h4\" fill=\"none\" stroke=\"#ffdb35\" stroke-width=\"3\"/><ellipse cx=\"0\" cy=\"4\" rx=\"6\" ry=\"6\" fill=\"url(#rsbell)\" stroke=\"var(--rs-edge)\" stroke-width=\"1.6\"/><ellipse cx=\"0\" cy=\"3\" rx=\"2\" ry=\"2\" fill=\"var(--rs-edge)\"/></g><g id=\"rslamp\"><rect x=\"-3\" y=\"-74\" width=\"6\" height=\"74\" rx=\"3\" fill=\"var(--rs-glass)\" stroke=\"var(--rs-ink)\" stroke-width=\"2\"/><rect x=\"-7\" y=\"-12\" width=\"14\" height=\"12\" rx=\"3\" fill=\"var(--rs-glass)\" stroke=\"var(--rs-ink)\" stroke-width=\"2\"/><path d=\"M-8-69L-12-91H12L8-69Z\" fill=\"url(#rsbell)\" stroke=\"var(--rs-ink)\" stroke-width=\"2\"/><path d=\"M-5-86l1 9\" fill=\"none\" stroke=\"#fff\" stroke-width=\"3\"/><path d=\"M-14-91L0-103L14-91Z\" fill=\"var(--rs-glass)\" stroke=\"var(--rs-ink)\" stroke-width=\"2\"/><ellipse cx=\"0\" cy=\"-104\" rx=\"3\" ry=\"3\" fill=\"#ffdb35\" stroke=\"var(--rs-ink)\" stroke-width=\"1.6\"/></g></defs><g class=\"rsBeach\"><rect x=\"0\" y=\"0\" width=\"400\" height=\"102\" rx=\"0\" fill=\"url(#rssky)\"/><g class=\"rsSun\"><ellipse cx=\"111\" cy=\"24\" rx=\"19\" ry=\"19\" fill=\"#fffaa5\"/><ellipse cx=\"111\" cy=\"24\" rx=\"15\" ry=\"15\" fill=\"#ffdb35\"/></g><g class=\"rsPink\"><use href=\"#rsheart\" transform=\"translate(111 20) rotate(10) scale(1.5)\"/><use href=\"#rsheart\" transform=\"translate(94 31) rotate(-12) scale(0.7)\"/></g><g class=\"rsCloud\"><use href=\"#rscloud\" transform=\"translate(38 35) rotate(0) scale(1.3)\"/><use href=\"#rscloud\" transform=\"translate(119 48) rotate(0) scale(0.65)\"/><use href=\"#rscloud\" transform=\"translate(286 46) rotate(0) scale(1.2)\"/><use href=\"#rscloud\" transform=\"translate(390 60) rotate(0) scale(1.5)\"/></g><path d=\"M0 55Q21 39 45 63Q74 37 108 73L290 75Q311 53 331 70Q370 44 400 58V88H0\" fill=\"var(--rs-hill)\"/><path d=\"M145 21q6-2 9 4q2-6 8-7M270 13q4-1 7 4q0-4 6-6\" fill=\"none\" stroke=\"var(--rs-glass)\" stroke-width=\"2\"/><rect x=\"0\" y=\"80\" width=\"400\" height=\"42\" rx=\"0\" fill=\"url(#rssea)\"/><g class=\"rsWaves\"><path d=\"M-22 92h40m13 7h30m209-4h39m11-10h18m8 7h28m-5 6h20\" fill=\"none\" stroke=\"var(--rs-foam)\" stroke-width=\"2\"/><path d=\"M333 90h7m30-5h10M4 86h12\" fill=\"none\" stroke=\"#fff\" stroke-width=\"2\"/></g><path d=\"M0 113Q200 82 400 113V160H0\" fill=\"var(--rs-lawn)\"/><path d=\"M0 141Q178 123 400 138V160H0\" fill=\"#ffefbc\"/><use href=\"#rspalm\" transform=\"translate(22 126) rotate(0) scale(-1.42 1.42)\"/><use href=\"#rspalm\" transform=\"translate(301 116) rotate(0) scale(0.83)\"/><use href=\"#rsbush\" transform=\"translate(324 116) rotate(0) scale(0.88)\"/><use href=\"#rsbush\" transform=\"translate(385 121) rotate(0) scale(0.82)\"/><use href=\"#rsbush\" transform=\"translate(106 113) rotate(0) scale(1)\"/></g>"+document.getElementById("roomArt").textContent+"<ellipse cx=\"66\" cy=\"145\" rx=\"48\" ry=\"7\" fill=\"#aa4b344d\"/><g class=\"rsBounce\"><g class=\"rsSun\"><path d=\"M42 121Q33 135 41 140T60 126M77 126Q82 145 94 139Q102 133 94 120\" fill=\"var(--rs-glass)\" stroke=\"var(--rs-ink)\" stroke-width=\"4\"/><path d=\"M34 94Q22 94 17 106Q11 119 23 119Q31 119 34 110Z\" fill=\"url(#rsfur)\" stroke=\"var(--rs-ink)\" stroke-width=\"3.6\"/><g class=\"rsWave\"><path d=\"M101 94Q113 99 114 87Q113 72 120 76Q123 65 130 75Q141 76 136 89Q131 111 101 110Z\" fill=\"url(#rsfur)\" stroke=\"var(--rs-ink)\" stroke-width=\"3.6\"/><path d=\"M120 76l2 5m8-6-1 5\" fill=\"none\" stroke=\"var(--rs-ink)\" stroke-width=\"2.4\"/></g><path d=\"M22 114Q29 107 29 94C29 32 104 32 104 94Q104 107 112 114Z\" fill=\"url(#rsbell)\" stroke=\"var(--rs-ink)\" stroke-width=\"4\"/><path d=\"M39 79Q41 71 50 67\" fill=\"none\" stroke=\"#fff9e0\" stroke-width=\"6\"/><ellipse cx=\"37\" cy=\"87\" rx=\"2.5\" ry=\"2.5\" fill=\"#fff\"/><path d=\"M24 111Q66 117 109 111C118 110 120 122 111 124Q66 131 22 124C13 122 14 111 24 111Z\" fill=\"#1b6288\" stroke=\"var(--rs-ink)\" stroke-width=\"4\"/><path d=\"M24 116Q65 121 108 116\" fill=\"none\" stroke=\"#5febea\" stroke-width=\"2.5\"/><g class=\"rsBlink\"><use href=\"#rseye\" transform=\"translate(52 86) rotate(0) scale(1)\"/><use href=\"#rseye\" transform=\"translate(84 86) rotate(0) scale(1)\"/></g><use href=\"#rsblush\" transform=\"translate(43 94) rotate(0) scale(1)\"/><use href=\"#rsblush\" transform=\"translate(93 94) rotate(0) scale(1)\"/><path d=\"M61 90Q68 93 75 90Q74 102 68 102Q62 102 61 90\" fill=\"var(--rs-ink)\" stroke=\"var(--rs-ink)\" stroke-width=\"2\"/><ellipse cx=\"68\" cy=\"99\" rx=\"3.8\" ry=\"2.4\" fill=\"#ff5772\"/><g transform=\"rotate(-10 62 54)\"><path d=\"M43 52L40 36Q39 28 62 28Q85 28 84 36L81 52Z\" fill=\"url(#rsroof)\" stroke=\"var(--rs-ink)\" stroke-width=\"3.6\"/><path d=\"M46 36l7-2\" fill=\"none\" stroke=\"#fff9e0\" stroke-width=\"2.6\"/><path d=\"M44 44Q61 39 80 44\" fill=\"none\" stroke=\"#ffdb35\" stroke-width=\"3\"/><ellipse cx=\"62\" cy=\"52\" rx=\"21\" ry=\"6\" fill=\"var(--rs-ink)\" stroke=\"var(--rs-ink)\" stroke-width=\"2.5\"/><path d=\"M50 51Q65 48 78 51\" fill=\"none\" stroke=\"var(--rs-shine)\" stroke-width=\"2\"/><use href=\"#rsbadge\" transform=\"translate(62 39) rotate(0) scale(0.8)\"/></g></g><g class=\"rsPink\"><defs><g id=\"rschloe\"><g fill=\"#fff\" stroke=\"#602854\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M11 30C9 7 15-3 34 15Q50 11 66 15C86-5 91 10 89 30C104 58 86 77 50 77S-4 58 11 30Z\"/><g stroke=\"none\"><path d=\"M9 49Q17 69 50 69T91 49Q90 75 50 75T9 49\" fill=\"#ffe5f3\"/><path d=\"M17 25Q15 7 28 18ZM83 25Q85 7 72 18Z\" fill=\"#ff9abe\"/><path fill=\"#ff8fad\" d=\"M23 63c-12-7-4-13 0-8c4-5 12 1 0 8M77 63c-12-7-4-13 0-8c4-5 12 1 0 8\"/><g class=\"rsBlink\"><ellipse cx=\"31\" cy=\"46\" rx=\"4.3\" ry=\"5.6\" fill=\"#421c48\"/><circle cx=\"30\" cy=\"44\" r=\"1.15\"/><ellipse cx=\"69\" cy=\"46\" rx=\"4.3\" ry=\"5.6\" fill=\"#421c48\"/><circle cx=\"68\" cy=\"44\" r=\"1.15\"/></g></g><path d=\"M50 54c-9-5-3-10 0-7c3-3 9 2 0 7Z\" fill=\"#ff729e\" stroke-width=\"1.5\"/><path d=\"M14 48 3 45m11 10L3 58M86 48l11-3M86 55l11 3\" stroke-width=\"2.5\"/><g transform=\"translate(73 20) rotate(19)\" stroke-width=\"2.5\"><path fill=\"#ff4592\" d=\"M0-2Q-19-20-19-5Q-25 13-9 9L0 5Q22 18 19 1Q20-17 0-2Z\"/><path d=\"M-15-4q0-5 6-1M10-4q5-4 5 1\" stroke=\"#ffb6d6\"/><path d=\"M-9 2l6-1m6 0 6 1\" stroke=\"#bc235d\"/><circle cy=\"1\" r=\"5.6\" fill=\"#ffd46a\"/><circle cy=\"-.4\" r=\"3.5\" stroke=\"none\"/></g></g></g><g id=\"rsted\"><ellipse cx=\"-11\" cy=\"-9\" rx=\"6\" ry=\"6\" fill=\"#efa65a\" stroke=\"var(--rs-ink)\" stroke-width=\"2.4\"/><ellipse cx=\"11\" cy=\"-9\" rx=\"6\" ry=\"6\" fill=\"#efa65a\" stroke=\"var(--rs-ink)\" stroke-width=\"2.4\"/><ellipse cx=\"0\" cy=\"14\" rx=\"10\" ry=\"12\" fill=\"#efa65a\" stroke=\"var(--rs-ink)\" stroke-width=\"2.4\"/><ellipse cx=\"0\" cy=\"0\" rx=\"15\" ry=\"12\" fill=\"#ffc079\" stroke=\"var(--rs-ink)\" stroke-width=\"2.4\"/><ellipse cx=\"0\" cy=\"4\" rx=\"5\" ry=\"4\" fill=\"#fff9e0\"/><ellipse cx=\"0\" cy=\"2\" rx=\"2.4\" ry=\"1.8\" fill=\"var(--rs-ink)\"/><use href=\"#rsbow\" transform=\"translate(0 13) rotate(0) scale(0.54)\"/><ellipse cx=\"-6\" cy=\"-1\" rx=\"2\" ry=\"2\" fill=\"var(--rs-ink)\"/><ellipse cx=\"-8\" cy=\"22\" rx=\"4\" ry=\"4\" fill=\"#ffc079\" stroke=\"var(--rs-ink)\" stroke-width=\"2\"/><ellipse cx=\"-10\" cy=\"13\" rx=\"4\" ry=\"4\" fill=\"#ffc079\" stroke=\"var(--rs-ink)\" stroke-width=\"2\"/><ellipse cx=\"6\" cy=\"-1\" rx=\"2\" ry=\"2\" fill=\"var(--rs-ink)\"/><ellipse cx=\"8\" cy=\"22\" rx=\"4\" ry=\"4\" fill=\"#ffc079\" stroke=\"var(--rs-ink)\" stroke-width=\"2\"/><ellipse cx=\"10\" cy=\"13\" rx=\"4\" ry=\"4\" fill=\"#ffc079\" stroke=\"var(--rs-ink)\" stroke-width=\"2\"/></g><g id=\"rswheel\"><ellipse cx=\"0\" cy=\"0\" rx=\"12\" ry=\"12\" fill=\"#442653\" stroke=\"var(--rs-ink)\" stroke-width=\"2\"/><ellipse cx=\"0\" cy=\"0\" rx=\"8\" ry=\"8\" fill=\"var(--rs-shine)\"/><g class=\"rsSpin\"><path d=\"M0-8L2-3L8-2L4 2L5 7L0 5L-5 7L-4 2L-8-2L-2-3Z\" fill=\"#fff\"/><ellipse cx=\"0\" cy=\"0\" rx=\"3\" ry=\"3\" fill=\"var(--rs-mat)\"/></g></g><g id=\"rsstar\"><path d=\"M0-8L2-3L8-2L4 2L5 7L0 5L-5 7L-4 2L-8-2L-2-3Z\" fill=\"url(#rsbell)\" stroke=\"var(--rs-ink)\" stroke-width=\"1.6\"/></g><g id=\"rsdress\"><path d=\"M49 93L43 113L28 130Q30 140 42 136Q51 144 59 138Q66 145 74 138Q83 144 90 136Q102 139 104 130L88 113L82 93Z\" fill=\"#fff\" stroke=\"var(--rs-ink)\" stroke-width=\"3\"/><path d=\"M49 94L43 112L30 125Q36 133 47 127Q57 135 66 128Q75 135 85 127Q96 133 102 125L88 112L82 94Z\" fill=\"url(#rsroof)\" stroke=\"var(--rs-ink)\" stroke-width=\"2.5\"/><path d=\"M47 125l6-9m32 9-6-9M45 111H86\" fill=\"none\" stroke=\"var(--rs-cake)\" stroke-width=\"4\"/><ellipse cx=\"42\" cy=\"122\" rx=\"2\" ry=\"2\" fill=\"#fff\"/><ellipse cx=\"54\" cy=\"118\" rx=\"2\" ry=\"2\" fill=\"#fff\"/><ellipse cx=\"66\" cy=\"122\" rx=\"2\" ry=\"2\" fill=\"#fff\"/><ellipse cx=\"78\" cy=\"118\" rx=\"2\" ry=\"2\" fill=\"#fff\"/><ellipse cx=\"90\" cy=\"122\" rx=\"2\" ry=\"2\" fill=\"#fff\"/><use href=\"#rsbow\" transform=\"translate(66 107) rotate(0) scale(1.15)\"/><ellipse cx=\"39\" cy=\"108\" rx=\"8\" ry=\"11\" fill=\"#fff\" stroke=\"var(--rs-ink)\" stroke-width=\"3\"/><ellipse cx=\"92\" cy=\"108\" rx=\"8\" ry=\"11\" fill=\"#fff\" stroke=\"var(--rs-ink)\" stroke-width=\"3\"/></g><g id=\"rsfeet\"><g class=\"rsFoot\" style=\"animation-delay:-0s\"><ellipse cx=\"52\" cy=\"137\" rx=\"11\" ry=\"10\" fill=\"#fff\" stroke=\"var(--rs-ink)\" stroke-width=\"3\"/></g><g class=\"rsFoot\" style=\"animation-delay:-0.4s\"><ellipse cx=\"79\" cy=\"137\" rx=\"11\" ry=\"10\" fill=\"#fff\" stroke=\"var(--rs-ink)\" stroke-width=\"3\"/></g></g></defs><g class=\"rsWalk\"><g class=\"rsLook rsLook0\"><use href=\"#rsfeet\" transform=\"translate(0 0) rotate(0) scale(1)\"/><g class=\"rsStep\"><use href=\"#rsdress\" transform=\"translate(0 0) rotate(0) scale(1)\"/><use href=\"#rschloe\" transform=\"translate(11 17) rotate(0) scale(1.1)\"/><use href=\"#rsted\" transform=\"translate(105 112) rotate(13) scale(1.18)\"/></g></g><g class=\"rsLook rsLook1\"><g class=\"rsStep\"><rect x=\"43\" y=\"87\" width=\"46\" height=\"32\" rx=\"8\" fill=\"var(--rs-roof)\" stroke=\"var(--rs-ink)\" stroke-width=\"3\"/><ellipse cx=\"81\" cy=\"115\" rx=\"13\" ry=\"13\" fill=\"none\" stroke=\"var(--rs-ink)\" stroke-width=\"4\"/><use href=\"#rschloe\" transform=\"translate(11 17) rotate(0) scale(1.1)\"/><use href=\"#rsted\" transform=\"translate(106 92) rotate(14) scale(0.88)\"/><path d=\"M41 117L17 106M17 106a6 6 0 1 1-3-10Q23 97 17 106Q17 118 9 115Q0 110 17 106\" fill=\"none\" stroke=\"var(--rs-ink)\" stroke-width=\"4\"/><rect x=\"30\" y=\"111\" width=\"76\" height=\"28\" rx=\"12\" fill=\"url(#rsbell)\" stroke=\"var(--rs-ink)\" stroke-width=\"3\"/><rect x=\"32\" y=\"115\" width=\"70\" height=\"6\" rx=\"3\" fill=\"#fff9e0\"/><use href=\"#rsheart\" transform=\"translate(68 125) rotate(0) scale(1)\"/><ellipse cx=\"104\" cy=\"124\" rx=\"5\" ry=\"5\" fill=\"#fff\" stroke=\"var(--rs-ink)\" stroke-width=\"2\"/><use href=\"#rswheel\" transform=\"translate(45 139) rotate(0) scale(0.8)\"/><use href=\"#rswheel\" transform=\"translate(91 139) rotate(0) scale(0.8)\"/><ellipse cx=\"49\" cy=\"111\" rx=\"8\" ry=\"6\" fill=\"#fff\" stroke=\"var(--rs-ink)\" stroke-width=\"3\"/><ellipse cx=\"81\" cy=\"108\" rx=\"8\" ry=\"6\" fill=\"#fff\" stroke=\"var(--rs-ink)\" stroke-width=\"3\"/></g></g><g class=\"rsLook rsLook2\"><g class=\"rsStep\"><rect x=\"43\" y=\"87\" width=\"46\" height=\"32\" rx=\"8\" fill=\"var(--rs-roof)\" stroke=\"var(--rs-ink)\" stroke-width=\"3\"/><ellipse cx=\"81\" cy=\"115\" rx=\"13\" ry=\"13\" fill=\"none\" stroke=\"var(--rs-ink)\" stroke-width=\"4\"/><use href=\"#rschloe\" transform=\"translate(21 19) rotate(0) scale(1.05)\"/><use href=\"#rsted\" transform=\"translate(31 86) rotate(-10) scale(0.88)\"/><path d=\"M22 116L16 100H7V95H38L34 102H26L32 114M86 112L111 90L117 115\" fill=\"var(--rs-shine)\" stroke=\"var(--rs-ink)\" stroke-width=\"3\"/><path d=\"M9 115Q16 108 30 108H80L110 103L116 112Q130 113 131 137H8Z\" fill=\"url(#rsroof)\" stroke=\"var(--rs-ink)\" stroke-width=\"3\"/><path d=\"M19 114H63L47 121H20M103 115L124 119L126 124H115Z\" fill=\"#fff\"/><path d=\"M10 135H131M53 128L81 121L71 130Z\" fill=\"var(--rs-ink)\" stroke=\"var(--rs-ink)\" stroke-width=\"3\"/><use href=\"#rswheel\" transform=\"translate(33 135) rotate(0) scale(1.14)\"/><use href=\"#rswheel\" transform=\"translate(103 135) rotate(0) scale(1.14)\"/><use href=\"#rsglint\" transform=\"translate(86 115) rotate(0) scale(1.2)\"/><ellipse cx=\"49\" cy=\"111\" rx=\"8\" ry=\"6\" fill=\"#fff\" stroke=\"var(--rs-ink)\" stroke-width=\"3\"/><ellipse cx=\"81\" cy=\"108\" rx=\"8\" ry=\"6\" fill=\"#fff\" stroke=\"var(--rs-ink)\" stroke-width=\"3\"/></g></g><g class=\"rsLook rsLook3\"><use href=\"#rsfeet\" transform=\"translate(0 0) rotate(0) scale(1)\"/><g class=\"rsStep\"><path d=\"M92 117L137 15\" fill=\"none\" stroke=\"var(--rs-ink)\" stroke-width=\"4\"/><path d=\"M81 32Q142-5 159 69Q143 59 131 61Q117 48 105 48Q94 35 81 32Z\" fill=\"url(#rsroof)\" stroke=\"var(--rs-ink)\" stroke-width=\"3\"/><path d=\"M105 46Q118 26 133 24Q142 37 131 59Q119 47 105 46Z\" fill=\"#fff9e0\"/><ellipse cx=\"137\" cy=\"15\" rx=\"5\" ry=\"5\" fill=\"#ffdb35\" stroke=\"var(--rs-ink)\" stroke-width=\"2\"/><ellipse cx=\"66\" cy=\"51\" rx=\"60\" ry=\"17\" fill=\"url(#rsbell)\" stroke=\"var(--rs-ink)\" stroke-width=\"3\"/><path d=\"M25 42Q28 8 66 8Q104 8 107 42Z\" fill=\"url(#rsbell)\" stroke=\"var(--rs-ink)\" stroke-width=\"3\"/><path d=\"M28 34Q66 25 104 34\" fill=\"none\" stroke=\"var(--rs-mat)\" stroke-width=\"8\"/><use href=\"#rsbud\" transform=\"translate(35 26) rotate(0) scale(1.7)\"/><use href=\"#rschloe\" transform=\"translate(16 33) rotate(0) scale(1)\"/><ellipse cx=\"66\" cy=\"118\" rx=\"48\" ry=\"19\" fill=\"#56e6da\" stroke=\"var(--rs-ink)\" stroke-width=\"3\"/><path d=\"M28 117Q59 138 104 116\" fill=\"none\" stroke=\"#fff\" stroke-width=\"6\"/><path d=\"M45 105L39 130M86 105L92 130\" fill=\"none\" stroke=\"var(--rs-roof)\" stroke-width=\"10\"/><use href=\"#rsheart\" transform=\"translate(67 122) rotate(0) scale(1)\"/><use href=\"#rsted\" transform=\"translate(104 101) rotate(8) scale(0.83)\"/></g></g><g class=\"rsLook rsLook4\"><use href=\"#rsfeet\" transform=\"translate(0 0) rotate(0) scale(1)\"/><g class=\"rsStep\"><g transform=\"translate(66 120) scale(-1 1)\"><path d=\"M16 5C56 26 66 3 48-6C76-49 38-41 16-14Z\" fill=\"#82f3ef\" stroke=\"var(--rs-ink)\" stroke-width=\"3\"/><path d=\"M33-6L47-18M35 0L45 2\" fill=\"none\" stroke=\"#fff\" stroke-width=\"4\"/></g><g transform=\"translate(66 120) scale(1 1)\"><path d=\"M16 5C56 26 66 3 48-6C76-49 38-41 16-14Z\" fill=\"#82f3ef\" stroke=\"var(--rs-ink)\" stroke-width=\"3\"/><path d=\"M33-6L47-18M35 0L45 2\" fill=\"none\" stroke=\"#fff\" stroke-width=\"4\"/></g><use href=\"#rsdress\" transform=\"translate(0 0) rotate(0) scale(1)\"/><use href=\"#rschloe\" transform=\"translate(11 17) rotate(0) scale(1.1)\"/><path d=\"M96 109L125 65\" fill=\"none\" stroke=\"var(--rs-ink)\" stroke-width=\"5\"/><path d=\"M96 109L125 65\" fill=\"none\" stroke=\"#ffdb35\" stroke-width=\"2\"/><g class=\"rsTwinkle\"><use href=\"#rsstar\" transform=\"translate(125 65) rotate(13) scale(1.7)\"/></g><path d=\"M41 33L37 15L50 21L57 9L63 21L75 15L71 33Z\" fill=\"url(#rsbell)\" stroke=\"var(--rs-ink)\" stroke-width=\"2.6\"/><use href=\"#rsheart\" transform=\"translate(56 25) rotate(0) scale(0.62)\"/><use href=\"#rsted\" transform=\"translate(26 115) rotate(-15) scale(0.94)\"/></g></g></g></g></g><g class=\"rsTwinkle\" style=\"animation-delay:-0ms\"><use href=\"#rsglint\" transform=\"translate(30 28) rotate(0) scale(1)\"/></g><g class=\"rsTwinkle\" style=\"animation-delay:-600ms\"><use href=\"#rsglint\" transform=\"translate(108 51) rotate(0) scale(1.2)\"/></g><g class=\"rsTwinkle\" style=\"animation-delay:-1200ms\"><use href=\"#rsglint\" transform=\"translate(132 109) rotate(0) scale(0.9)\"/></g><g class=\"rsTwinkle\" style=\"animation-delay:-1800ms\"><use href=\"#rsglint\" transform=\"translate(18 131) rotate(0) scale(0.8)\"/></g><g class=\"rsTwinkle\" style=\"animation-delay:-2400ms\"><use href=\"#rsglint\" transform=\"translate(262 30) rotate(0) scale(0.8)\"/></g><g class=\"rsTwinkle\" style=\"animation-delay:-3000ms\"><use href=\"#rsglint\" transform=\"translate(286 83) rotate(0) scale(0.75)\"/></g></svg>",{"desk":"<svg aria-hidden=\"true\" viewBox=\"0 0 54 54\" stroke=\"currentColor\" stroke-width=\"3.3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"#ffc549\" d=\"M22 12v-2h10v5M6 38q0-24 21-24t21 24z\"/><path fill=\"#fff3a7\" stroke=\"none\" d=\"M11 31q2-12 15-13-8 4-9 13\"/><rect x=\"3\" y=\"36\" width=\"48\" height=\"9\" rx=\"4\" fill=\"#ff8956\"/><path d=\"M21 25v2m11-2v2m-9 3q4 4 7 0M5 9l5 4m34-1 5-6\" fill=\"none\"/></svg>","owner":"<svg aria-hidden=\"true\" viewBox=\"0 0 54 54\" stroke=\"currentColor\" stroke-width=\"3.3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"#ffca40\" d=\"M8 37 4 15l14 9L27 8l9 16 14-9-5 22z\"/><path fill=\"#fff5a4\" d=\"M9 35h36v8H9z\"/><path fill=\"#ff699d\" d=\"M27 21l5 6-5 6-5-6z\"/><g fill=\"#fff8b6\"><circle cx=\"5\" cy=\"14\" r=\"3\"/><circle cx=\"49\" cy=\"14\" r=\"3\"/><circle cx=\"27\" cy=\"7\" r=\"3\"/></g></svg>","grow":"<svg aria-hidden=\"true\" viewBox=\"0 0 54 54\" stroke=\"currentColor\" stroke-width=\"3.3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"#86e4db\" d=\"M5 40v-9h13v9m2 0V23h12v17m2 0V14h12v26\"/><path fill=\"#ffce3c\" d=\"m31 3 4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z\"/><path d=\"M4 43h46M6 20l5-6\" fill=\"none\"/></svg>","hk":"<svg aria-hidden=\"true\" viewBox=\"0 0 54 54\" stroke=\"currentColor\" stroke-width=\"3.3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><g transform=\"rotate(18 27 26)\"><path fill=\"#fffde8\" d=\"M24 25V6a3 3 0 0 1 6 0v19\"/><path fill=\"#ffc553\" d=\"M15 27h24l5 17H10z\"/><rect x=\"15\" y=\"22\" width=\"24\" height=\"8\" rx=\"4\" fill=\"#ff7f9e\"/><path d=\"m21 38-1 6m10-6 2 6\"/></g><path fill=\"#fff\" d=\"m10 5 2 6 5 2-5 2-2 6-2-6-5-2 5-2z\"/></svg>","partners":"<svg aria-hidden=\"true\" viewBox=\"0 0 54 54\" stroke=\"currentColor\" stroke-width=\"3.3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"#fffceb\" d=\"M7 21h40v24H7z\"/><path fill=\"#89ebf0\" d=\"M12 28h10v12H12zm16 0h12v17H28z\"/><path fill=\"#ff728f\" d=\"M9 8h36l6 12q-3 9-12 2-6 6-12 0-7 6-13 0-7 7-11-2z\"/><path stroke=\"#fff9cd\" stroke-width=\"6\" d=\"m19 12-2 7m17-7 2 7\"/></svg>","out":"<svg aria-hidden=\"true\" viewBox=\"0 0 54 54\" stroke=\"currentColor\" stroke-width=\"3.3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m28 4 7 13 15 3-11 11 2 16-14-8-15 8 3-16L4 20l16-3z\" fill=\"#ffd74c\"/><path d=\"M21 24v3m11-3v3m-9 4q4 4 7 0\" fill=\"none\"/></svg>","care":"<svg aria-hidden=\"true\" viewBox=\"0 0 54 54\" stroke=\"currentColor\" stroke-width=\"3.3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M27 47C-18 17 13 -4 27 15 40 -4 73 17 27 47Z\" fill=\"#ff7093\"/><path d=\"M12 21q0-6 6-6\" fill=\"none\" stroke=\"#fff3f4\" stroke-width=\"4\"/></svg>","keep":"<svg aria-hidden=\"true\" viewBox=\"0 0 54 54\" stroke=\"currentColor\" stroke-width=\"3.3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"4\" y=\"13\" width=\"46\" height=\"31\" rx=\"7\" fill=\"#9cecff\"/><path d=\"m7 16 20 15 20-15\" fill=\"#fff\"/><path d=\"M27 35Q10 19 27 23Q44 19 27 35Z\" fill=\"#fa7888\"/></svg>","garden":"<svg aria-hidden=\"true\" viewBox=\"0 0 54 54\" stroke=\"currentColor\" stroke-width=\"3.3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M26 27Q4 28 4 8q18-1 22 13Q30 4 50 6q0 18-21 21v8h-3z\" fill=\"#7be69c\"/><path d=\"M14 31h26l-4 17H18z\" fill=\"#ff9670\"/><rect x=\"10\" y=\"27\" width=\"34\" height=\"8\" rx=\"4\" fill=\"#ffe478\"/><path d=\"M23 41h.5m7 0h.5\"/></svg>"},function catIcon(k, svg) {
  const start = svg.indexOf('>') + 1, art = svg.slice(start, -6);
  const place = (x,y,s,body=art) => `<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`;
  const cat = (x,y,s) => place(x,y,s,'<use href="#rschloe"/>');
  const paw = (x,y) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="4.5"/>`;
  const hug = (prop,y=39) => cat(3,0,.48) + prop + paw(13,y) + paw(41,y);
  let pose;
  switch (k) {
    case 'home':
      pose = cat(4,11,.46) + '<path fill="#ff749d" d="M2 17 27 2l25 15-3 6-22-13L5 23Z"/><path fill="#ffcd69" d="M5 45h44v6H5z"/>' + paw(15,45) + paw(39,45);
      break;
    case 'owner':
      pose = cat(1,10,.52) + place(7,-1,.4);
      break;
    case 'partners':
      pose = cat(4,12,.46) + place(0,-5,1,art.split('/>').slice(2).join('/>')) + paw(15,46) + paw(39,46);
      break;
    case 'desk':
      pose = hug('<path fill="#ffce49" d="M23 38h24v11h-5v-5h-5v4h-5v-4h-9a9 9 0 1 1 0-6Z"/><circle cx="15" cy="41" r="3"/>',32);
      break;
    case 'garden': case 'hk':
      pose = cat(-1,4,.41) + place(20,18,.68) + paw(29,36);
      break;
    case 'grow':
      pose = hug(place(11,25,.6),41);
      break;
    case 'keep':
      pose = hug(place(7,19,.74),35);
      break;
    case 'care': case 'out':
      pose = hug(place(11,23,.59,k==='out' ? art.split('/>')[0]+'/>' : art));
      break;
    default: return svg;
  }
  return svg.slice(0,start) + `<g class="catBase">${art}</g><g class="catAlt" fill="#fff" stroke="#602854" stroke-width="2.2">${pose}</g></svg>`;
});