export default (function orchestra(score) {
return function band(ac) {
const voices = {
felt:    [.15,.009,1.05,.26,[1,.38,.16,.09,.04,.03], 2.01,.22],
rhodes:  [.14,.012,1.25,.25,[1,.18,.12,.028,.05], 4.01,.24],
bell:    [.105,.006,.78,.39,[1,.18,.048], 2.76,.29],
marimba: [.16,.004,.39,.16,[1,.065,.028,.07], 4.03,.32],
pluck:   [.14,.004,.52,.13,[1,.51,.17,.14,.12,.04,.055], 2.02,.37],
flute:   [.105,.044,2.4,.15,[1,.19,.09,.025], 0,0],
bass:    [.2,.009,.68,.09,[1,.58,.21,.08,.04], 3,.16],
pad:     [.092,.135,3,.44,[1,.35,.21,.11,.08,.04], 0,0]
};
for (const v of Object.values(voices)) {
const partials = [0,...v[4]];
v[4] = ac.createPeriodicWave(new Float32Array(partials.length), new Float32Array(partials));
}
const air = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
const data = air.getChannelData(0);
for (let i=0;i<data.length;i++) data[i] = Math.random()*2-1;
return (page, pink, game, bus) => {
const stage = ac.createGain(), velvet = ac.createBiquadFilter();
velvet.type = 'lowpass'; velvet.frequency.value = 5600; velvet.Q.value = -.5;
stage.connect(velvet); velvet.connect(bus);
function pan(dest, p) {
if (!p || !ac.createStereoPanner) return dest;
const node = ac.createStereoPanner();
node.pan.value = p; node.connect(dest);
return node;
}
for (const [time,side,vol] of [[.039,-.62,.105],[.066,.67,.085],[.143,-.35,.052],[.219,.26,.034]]) {
const delay = ac.createDelay(.25), gain = ac.createGain();
delay.delayTime.value = time; gain.gain.value = vol;
velvet.connect(delay); delay.connect(gain); gain.connect(pan(bus,side));
}
function voice(src, dest, at, vol, attack, decay, length, release) {
const env = ac.createGain(), g = env.gain;
const off = at + Math.max(attack+.012, length);
g.setValueAtTime(0,at);
g.linearRampToValueAtTime(vol,at+attack);
g.exponentialRampToValueAtTime(Math.max(.0001,vol*Math.exp(-(off-at-attack)/decay)),off);
g.exponentialRampToValueAtTime(.00001,off+release);
src.connect(env); env.connect(dest); src.start(at); src.stop(off+release);
}
function note(kind, midi, offset, length, velocity, side) {
const [gain,attack,decay,release,wave,ratio,strike] = voices[kind];
const f = 440 * 2 ** ((midi-69)/12), at = ac.currentTime + offset;
const dest = pan(stage,side), vol = gain*velocity * Math.min(1, (740/f)**.45);
const body = ac.createOscillator();
body.setPeriodicWave(wave);
body.frequency.value = f;
if (kind==='flute' || kind==='pad') {
body.detune.setValueAtTime(-9,at); body.detune.linearRampToValueAtTime(0,at+.08);
for (let t=.14;t<length;t+=.1) body.detune.linearRampToValueAtTime(3.5*Math.sin(t*31),at+t);
const pair = ac.createOscillator();
pair.setPeriodicWave(wave); pair.frequency.value = f*1.004;
voice(pair,pan(stage,-(side||.28)),at+.013,vol*.38,attack,decay,length,release);
} else if (strike) {
const edge = ac.createOscillator(), ring = kind==='bell';
edge.frequency.value = f*ratio;
voice(edge,dest,at,vol*strike*velocity,.003,ring ? .13 : .028,ring ? .36 : .105,.06);
}
voice(body,dest,at,vol,Math.min(attack,length*.6),decay,length,release);
}
function drum(kind, offset, velocity, side) {
const at = ac.currentTime + offset, dest = pan(bus,side);
if (kind==='kick' || kind==='rim') {
const skin = ac.createOscillator(), kick = kind==='kick';
skin.frequency.setValueAtTime(kick?168:920,at);
skin.frequency.exponentialRampToValueAtTime(kick?58:510,at+(kick ? .065 : .018));
voice(skin,dest,at,velocity*(kick ? .24 : .067),.002,kick ? .065 : .016,kick ? .195 : .058,.04);
if (kick) return;
}
const [freq,v,a,d] = kind==='brush' ? [2050,.19,.022,.18] : kind==='hat' ? [7400,.085,.002,.058] :
kind==='rim' ? [3100,.15,.002,.072] : [5650,.108,.011,.094];
const src = ac.createBufferSource(), filter = ac.createBiquadFilter();
src.buffer = air; src.playbackRate.value = .95 + Math.random()*.1;
filter.type = 'bandpass'; filter.frequency.value = freq; filter.Q.value = .88;
filter.connect(dest);
voice(src,filter,at,velocity*v,a,d*.3,d,.03);
}
return score(page,pink,game,note,drum);
};
};
})(function score(key, pink, arcade, note, drum) {
const keyboard = 'c.d.efxgzaHbC.D.EF.G';
const chords = {
C: [36,52,57,62], E: [35,52,56,62], Am: [45,55,60,64], C7: [43,52,58,62],
F: [41,53,57,64], Fm: [41,53,56,62], Em: [40,55,59,62], G: [43,53,59,64],
D: [38,54,60,64], Dm: [38,53,57,60], Bb: [46,53,55,62], Fa: [45,53,60,64],
Gm: [43,53,58,62], V: [36,52,58,62], I: [41,53,57,60], end: [36,52,55,60]
};
const lobby = `
C:e-g.C--a E:b--.az-e Am:c-e.a--g C7:ge--d-.c
F:f-a.C-E- Fm:D--C.z-g Em:b-g.e--d G:d--..deg
C:e-g.C--a E:b--.CED- Am:C-a.e--g D:x-a.D--C
Dm:a-f.aC-D G:b-d.g--f C:e--dc--. G:...g.abD
F:E--D.C-a G:b-.g.a-b Em:D--C.b-g Am:a---.e-g
Dm:a--.f-aC D:D-.Cx-a- G:b-ag.d-g G:f---.deg
C:e-g.C--a E:b--.a-zb Am:C-e.a-C- C7:E--D.C-g
F:a-C.F--E G:D--.b-gd end:c----... G:...de-ga`;
const chloe = `
F:a--.Cg Am:e-ga-- Bb:d--fH- V:g---.a
Fa:C-a.DC D:x-a.D- Gm:H-ag-- V:...ceg
Dm:f--.Da Am:e-ga-- Bb:d--fH- V:g-.aHC
Fa:D-C.a- Gm:H-ag-f I:f---.. V:..c-eg
Dm:D--CED Am:C--a.g Bb:H-C.D- Fa:a--..g
Gm:g-aH-D D:x-a.C- Gm:H---ag V:e--.cg
F:a--.Cg Am:e-ga-C Bb:D--fHD V:E-D.Cg
Fa:a-CD-F V:E--D-C I:a-f--- V:...ceg`;
const chase = pink ? `
I:.aC.a-fg V:.gC.g-ec Dm:.fa.f-Da Am:C-e.g-a-
Bb:.Hd.f-HD Fa:.aC.a-fc Gm:dgH.D-Hg V:e--.g.CE
Bb:DfH.D-FD V:E-C.ge-c I:faC.F-Ca I:f--.a-f-` : `
C:eegg.C-a G:b.g.bg-d Am:aaCE.C-a G:b-g...dg
F:acfa-C.a C:e.g.C-eg Dm:ffaaD.Ca G:b..D.g-b
F:a.C.E-F- G:D.b.g-ab C:C-ge.ceg end:C--.g-c-`;
const rooms = {
home:     [[102,0,'marimba','rhodes','*..*..3.'], [132,0,'felt','pluck','123.32']],
desk:     [[110,8,'pluck','felt','.*..3.*.'],     [141,24,'bell','rhodes','*..*3.']],
grow:     [[96,4,'flute','pluck','1.23.2.3'],    [123,8,'flute','felt','1.32.3']],
owner:    [[86,16,'felt','pad','*.......'],      [108,16,'rhodes','pad','*.....']],
clean:    [[116,24,'rhodes','pluck','.2.*.3.*'], [147,4,'marimba','pluck','.2*..3']],
partners: [[106,12,'felt','rhodes','*..2.*..'],  [135,20,'pluck','felt','1.*.3.']]
};
const [bpm,start,lead,back,pattern] = arcade
? [144,0,pink ? 'pluck' : 'marimba',pink ? 'felt' : 'rhodes','.*.*.*.*']
: (rooms[key] || rooms.home)[pink ? 1 : 0];
const bars = (arcade ? chase : pink ? chloe : lobby).trim().split(/\s+/).map(bar => bar.split(':'));
const step = 30 / bpm, size = pattern.length, lilting = size === 6;
const swing = lilting ? 0 : arcade ? (pink ? .23 : .04) : .13;
const sig = [key,pink,arcade].join('/');
function play(index, offset, intensity = .3) {
const bar = (start + Math.floor(index / size)) % bars.length, i = index % size;
const [name, line] = bars[bar], ch = chords[name], t = offset + step * swing * (i % 2);
const bridge = !arcade && bar >= 16 && bar < 24;
const turn = bar % 8 === 7, last = arcade && bar === 11;
const accent = i === 0 || i === size / 2;
const level = .65 + intensity * .7;
const pitch = keyboard.indexOf(line[i]);
if (pitch >= 0 && line[i] !== '.') {
let n = 1;
while (line[i+n] === '-') n++;
const duration = step * (n - (n > 1 ? .23 : arcade ? .4 : .18) - (i % 2) * swing);
const voice = bridge ? (lead === 'flute' ? 'felt' : 'flute') : lead;
note(voice,60+pitch,t,duration,accent ? .76 : n > 1 ? .71 : .62,-.06);
if ((n > 2 && !bridge) || (intensity > .7 && accent && pitch < 11))
note('bell',72+pitch,t+.018,.12,.12+.12*intensity,.28);
}
const pick = bridge && back !== 'pad' ? '*..2..3.'[i] : pattern[i];
if (pick !== '.' && !(last && i > 4)) {
const sustain = back === 'pad' ? size-.55 : pick !== '*' ? 1.55 : arcade ? .6 : 1.8;
for (let j = 1; j <= 3; j++) if (pick === '*' || +pick === j)
note(back,ch[j],t+.009*j,sustain*step,pick === '*' ? .26 : .38,.12*j-.08);
}
if ((turn || line[i] === '.' && bar % 2) && i >= size-3 && !last)
note(pink ? 'bell' : 'pluck',ch[size-i]+12,t+.017,step*.8,.24,-.34);
const pickup = i === size-1 && bar % 2 && !turn && !last;
if (accent || pickup) {
const next = chords[bars[(bar+1) % bars.length][0]][0];
const fifth = name === 'Fa' ? 8 : 7;
const low = pickup ? next-1 : !i || bridge ? ch[0] : ch[0]+(bar % 2 ? 12 : fifth);
note('bass',low,t,step*(pickup ? .61 : i ? 1.42 : arcade ? 1.7 : 2.4),
(pickup ? .36 : i ? .53 : .65)*(.86+.14*intensity),0);
}
if (last && i > 3) return;
if (!i || !bridge && (arcade ? i % 2 === 0 : i === (pink ? 3 : 5)))
drum('kick',t,.5*level,0);
if (!bridge && (lilting ? i === 3 : i % 4 === 2))
drum(pink ? 'brush' : 'rim',t+.012,.44*level,-.14);
if (!turn && (!bridge || intensity > .5) && (lilting ? i % 3 === 2 : i % 2))
drum(arcade ? 'hat' : 'shaker',t+.006,(i < 3 ? .23 : .32)*level,.28);
if (turn && i >= size-2) drum('brush',t,(i === size-1 ? .4 : .23)*level,.18);
}
return {step,length:bars.length*size,play,sig};
});