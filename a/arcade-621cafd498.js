;(function arcade(portrait) {
const D = document, root = D.documentElement, key = 'thamu.catch.v1'
function open(opener) {
if (D.getElementById('thamu-catch')) return
const pink = root.dataset.skin === 'chloe', t = (en, zh) => /^en/i.test(root.lang) ? en : zh
const sound = (name,combo) => window.FX?.play?.(name,combo), calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const [ink,sky,sea,deep,trim] = pink ? ['#552652','#ffd7e8','#dfa8f5','#aa7adb','#ff659e'] : ['#20315d','#86ebfa','#43d9db','#17a9c5','#ff8a41']
const host = D.createElement('div')
host.id = 'thamu-catch'
const game = host.attachShadow({mode:'open'})
D.body.append(host)
const $ = sel => game.querySelector(sel)
const face = `<g fill="${ink}" stroke="none"><ellipse cx="-11" rx="3.3" ry="5"/><ellipse cx="11" rx="3.3" ry="5"/>
<path d="M-5 4Q-4 8 0 5Q4 8 5 4" stroke="${ink}" fill="none" stroke-width="2"/>
<g fill="#ff9a9e"><ellipse cx="-18" cy="5" rx="5" ry="3"/><ellipse cx="18" cy="5" rx="5" ry="3"/></g>
<path d="M-12 -2h.5M10 -2h.5" stroke="white" stroke-width="2"/></g>`
const bell = `<rect x="-7" y="-25" width="14" height="9" rx="4" fill="${trim}"/>
<path fill="#ffcf39" d="M-25 9Q-25-18 0-18T25 9Z"/><path stroke="#fff9b0" stroke-width="4" d="M-17-4q3-6 10-7"/>
<rect x="-29" y="9" width="58" height="9" rx="4" fill="#ff9d39"/>${face}`
const bow = `<g fill="#ff598b"><path d="M0 0Q-25-20-20 1Q-23 21 0 6Q23 21 20 1Q25-20 0 0Z"/><circle cy="3" r="6" fill="#ffb5ce"/></g>`
const kitty = `<g transform="scale(.45) translate(-50 -40)">${portrait}</g>`
const star = `<path fill="#ffda38" d="M-5-10Q0-23 5-10L15-8Q21-6 10 3L12 14Q11 18 0 11Q-11 18-12 14L-10 3Q-21-6-15-8Z"/><g transform="scale(.5)">${face}</g>`
const berry = `<path d="M-15-3C-15-19 15-19 15-3Q14 10 0 17Q-14 10-15-3" fill="#ff6081"/>
<path d="M-10-10L-6-16L-2-14L3-18L5-14L11-13L9-8L2-9L-2-6L-5-10Z" fill="#73e991"/>
<path d="M-7-2v1M6-2v1M0 6v1" stroke="#fff3ac"/>`
const sleep = `<circle r="16" fill="#7a609c"/><path d="M-11-7l10 0-10 13h10M4-12h8L4-2h8" stroke="white"/>`
const gift = `<rect x="-16" y="-6" width="32" height="22" rx="4" fill="white"/><path d="M0-6V15" stroke="#ff638c" stroke-width="7"/><g transform="translate(0 -10) scale(.74)">${bow}</g>`
const wrap = art => `<g fill="none" stroke="${ink}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${art}</g>`
const icon = (art,size=22) => `<svg width="${size}" height="${size}" viewBox="-23 -23 46 46" aria-hidden="true">${wrap(art)}</svg>`
const stickers = [bell,berry,bow,star,gift,kitty], levels = [1,8,18,32,50,80]
let best = 0, total = 0
try {
const saved = JSON.parse(localStorage.getItem(key))
best = +saved?.best || 0
total = +saved?.total || 0
} catch {}
const title = t('Catch a Star','接星星'), good = pink ? berry : bell
game.innerHTML = `<style>
dialog{padding:0;border:4px solid;color:${ink};font:800 16px/1.3 system-ui,sans-serif;background:#fff9e6;border-radius:26px;box-shadow:0 6px ${ink};width:min(94vw - 8px,420px);max-height:94dvh;text-align:center;overscroll-behavior:contain;user-select:none;-webkit-user-select:none}
dialog::backdrop{background:#161632ae}
header,footer,section{display:flex;align-items:center;justify-content:space-evenly}
header{height:56px;font-size:clamp(13px,4vw,16px);font-variant-numeric:tabular-nums}
button{color:inherit;font:inherit;min-width:44px;min-height:44px;border:0;background:transparent;cursor:pointer;border-radius:16px;touch-action:manipulation}
button:focus-visible,main:focus-visible{outline:3px solid #0064ab;outline-offset:-4px}
button:hover{background:#ffe5cb}
main{position:relative;touch-action:none;overflow:hidden;border-block:3px solid;background:linear-gradient(${sky},#fff7da 78%);cursor:crosshair}
main>svg{display:block;width:100%;height:clamp(295px,min(117vw,100dvh - 196px),495px)}
article{position:absolute;inset:0;display:grid;place-items:center;padding-bottom:15%;cursor:auto}
[hidden]{display:none}
div{border:3px solid;border-radius:24px;padding:12px;background:#fffdf1;box-shadow:0 5px ${ink};width:78%}
h2,p{margin:0 0 6px}p,footer{font-size:14px}p svg{vertical-align:middle}
article button{padding:0 27px;background:#ffda46;border:3px solid;box-shadow:0 4px ${ink};margin:4px 0 7px}
article button:active{transform:translateY(3px);box-shadow:none}
footer{height:32px}section{padding:0 8px 10px}
section span{display:grid;place-items:center;border:2px solid;background:${sky};border-radius:16px;width:14%;height:42px}
.locked{background:#efe5dc;color:#847589;border-style:dashed}
</style><dialog aria-label="${title}">
<header><span></span><strong></strong><button id="pause" aria-label="${t('Pause','暂停')}">Ⅱ</button><button id="exit" aria-label="${t('Close','关闭')}">✕</button></header>
<main tabindex="-1" aria-label="${t('Tap or use arrow keys to move','点按或用方向键移动')}">
<svg viewBox="0 0 360 420" preserveAspectRatio="none" aria-hidden="true">
<circle cx="280" cy="88" r="48" fill="#ffe175" stroke="#fff8d5" stroke-width="9"/>
<path fill="#fffcf2" d="M0 100Q20 78 44 87C51 32 123 48 118 92Q152 83 165 111H0M360 156H201Q202 131 238 136Q280 80 310 134Q347 120 360 142"/>
<path fill="${sea}" d="M0 275Q45 194 108 276Q141 245 174 276H360V420H0"/>
<path fill="${deep}" d="M0 284H360V420H0"/>
<g stroke="${ink}" stroke-width="2.4" stroke-linejoin="round" opacity=".8">
<path d="M286 276v-46h56v46zm20-55v-25l21 6-21 7" fill="#fff5c3"/>
<path d="M278 234l18-20h36l18 20zM308 276v-17a6 6 0 0 1 12 0v17" fill="${trim}"/>
<path d="M292 242h9v12h-9zm35 0h9v12h-9z" fill="${sky}"/>
<path d="M360 277q-48-16-93 2h93" fill="#fff5c3"/>
<path d="M0 280Q24 253 28 212Q32 262 11 280" fill="#ffa362"/>
<path d="M28 211Q-9 206-11 236Q4 223 28 211Q43 222 55 245Q63 222 39 211Q53 204 79 218Q69 188 33 203Q62 191 61 174Q37 174 27 198Q16 174-7 184Q5 189 16 202Q-2 196-8 207Z" fill="${pink?'#ed9ed3':'#64e0a7'}"/>
</g>
<path stroke="#fff7df" stroke-width="5" stroke-linecap="round" d="M12 302h52m-22 10h34m115-18h48m-22 9h11m38 24h60"/>
<path fill="#fff1bc" d="M0 357Q90 335 175 358T360 347V420H0Z" stroke="#fffdf3" stroke-width="11"/>
<g id="player"><ellipse cy="64" rx="34" ry="6" fill="${ink}" opacity=".17"/>${wrap(`
${pink ? `<path fill="#fff" d="M-13 40Q-35 60-25 62Q-18 67-10 63Q0 68 10 63Q18 67 25 62Q35 60 13 40Z"/>
<path fill="${trim}" d="M-13 38Q-23 43-27 56Q-17 63-9 57Q0 63 9 57Q17 63 27 56Q23 43 13 38Z"/>
<path fill="#ffda38" stroke-width="1.6" d="M0 56C-14 47-4 44 0 49C4 44 14 47 0 56Z"/>`
: `<path fill="${trim}" d="M-23 61Q-21 27 0 30T23 61Z"/><path d="M0 46v13" stroke="white"/>`}
<path fill="${trim}" d="M-36 6q-8 43 19 47l3-10q-17-2-12-37ZM36 6q8 43-19 47l-3-10q17-2 12-37Z"/>
${pink ? `<g transform="translate(-26 5) scale(.52)">${portrait}</g>
<path fill="#ffda38" stroke-width="1.5" d="M-6 14L-8 8L-3 11L0 8L3 11L8 8L6 14Z"/>` : `<g transform="translate(0 26) scale(1.05)">${bell}</g>`}
<rect x="-42" y="-6" width="84" height="11" rx="5" fill="${trim}"/><path stroke="#fff5c3" d="M-34-2H28"/>
<g fill="white"><ellipse cx="-31" cy="5" rx="7" ry="5"/><ellipse cx="31" cy="5" rx="7" ry="5"/></g>`)}</g>
<g id="drops"></g><g id="sparks"></g><rect id="time" height="6" fill="${ink}"/></svg>
<article><div><h2></h2><p></p><button></button></div></article></main>
<footer></footer><section></section></dialog>`
const box = $('dialog'), panel = $('article'), start = $('article button'), pause = $('#pause'), field = $('main')
let mode, frame, last, elapsed, next, score, chain, x, direction, drops, sparks, count
const place = (el,a,b) => el.setAttribute('transform',`translate(${a} ${b})`)
const shelf = () => {
const n = levels.filter(v => total >= v).length
$('footer').textContent = t('Stickers','贴纸')+' '+n+'/6'+(n<6 ? t(' · Next in ',' · 再得 ')+(levels[n]-total)+t(levels[n]-total===1?' pt':' pts',' 分解锁') : ' ★')
$('section').innerHTML = stickers.map((art,i) => i<n ? `<span>${icon(art,i===0||i===5?28:40)}</span>` : '<span class="locked">?</span>').join('')
}
function hud() {
$('header span').textContent = t('Score ','得分 ')+score+(chain>=3?' ×'+Math.min(3,1+Math.floor(chain/3)):'')
$('strong').textContent = Math.ceil(20-elapsed)+t('s','秒')
}
function reset() {
elapsed = next = score = chain = direction = count = 0
x = 180
drops = []; sparks = []
$('#drops').replaceChildren(); $('#sparks').replaceChildren()
place($('#player'),x,341)
$('#time').setAttribute('width',360)
hud(); shelf()
}
function show(state) {
mode = state
cancelAnimationFrame(frame)
direction = 0
const idle = state==='intro', held = state==='paused', record = score>best
if (!idle) window.FX?.round?.(held?'paused':'room')
if (!idle && !held) {
best = Math.max(best,score)
total += score
try { localStorage.setItem(key,JSON.stringify({best,total})) } catch {}
shelf()
sound(record?'level':score?'win':'close')
}
pause.disabled = true
$('h2').textContent = idle ? title : held ? t('Paused','暂停中') : (record?t('New best! ','新纪录！'):t('Score ','得分 '))+score
$('p').innerHTML = (idle||held ? t('Tap, drag or use ← →','点按、拖动或用 ← →')+'<br>'+icon(good,26)+' +1 '+icon(star,26)+' +3 '+icon(sleep,26)+' −2<br>' : '')+t('Best ','最高分 ')+best
start.textContent = held?t('Resume','继续'):idle?t('Play 20s','玩 20 秒'):t('Play again','再玩一次')
panel.hidden = false
start.focus()
}
const node = (group,html) => {
const g = D.createElementNS('http://www.w3.org/2000/svg','g')
g.innerHTML = html
$(group).append(g)
return g
}
function catchDrop(d) {
chain = d.bad ? 0 : chain+1
const gain = d.bad ? -2 : (d.rare?3:1)*Math.min(3,1+Math.floor(chain/3))
score = Math.max(0,score+gain)
sound(d.bad?'miss':d.rare?'rare':chain%3?'catch':'streak',chain)
hud()
const stars = calm?'':Array.from({length:7},(_,i)=>`<path fill="${i%2?'#ffeb49':'white'}" transform="rotate(${i*51}) translate(0 -26)" d="M0-8L3-1L0 5L-3-1Z"/>`).join('')
const el = node('#sparks',stars+`<text text-anchor="middle" fill="${d.bad?'#ab1654':ink}" stroke="white" stroke-width="5" paint-order="stroke" font-size="24">${gain>0?'+':''}${gain}</text>`)
sparks.push({el,x:d.x,age:0})
}
function tick(now) {
const dt = Math.max(0,(now-last)/1000)
last = now
const second = Math.floor(elapsed)
elapsed += dt
if (elapsed>=20) {elapsed=20; hud(); show('end'); return}
if (Math.floor(elapsed)!==second) {
hud()
if (elapsed>=17) sound('countdown')
}
$('#time').setAttribute('width',360-18*elapsed)
if (direction) move(x+direction*370*dt)
if (elapsed>=next && elapsed<18.9) {
const bad = ++count%4===0, rare = !bad && count%5===0
const prev = drops.at(-1)?.x ?? 180
const pos = count===1 ? 180 : 25+(prev+65+Math.random()*110)%310
drops.push({x:pos,y:-24,bad,rare,el:node('#drops',wrap(bad?sleep:rare?star:good))})
next = elapsed+.79-.019*elapsed
}
drops = drops.filter(d => {
const before = d.y
d.y += dt*(185+elapsed*8)
if (before<=353 && d.y>=319 && Math.abs(x-d.x)<51) catchDrop(d)
else if (d.y<444) {
place(d.el,d.x,d.y)
return true
} else if (!d.bad) {chain=0; hud()}
d.el.remove()
})
sparks = sparks.filter(s => {
s.age += dt
if (s.age>.46) {s.el.remove(); return false}
place(s.el,s.x,303-(calm?0:s.age*110))
s.el.setAttribute('opacity',Math.min(1,3-s.age*6))
return true
})
frame = requestAnimationFrame(tick)
}
function move(a) { x=Math.max(42,Math.min(318,a)); place($('#player'),x,341) }
function point(e) {
if (mode!=='play' || !e.isPrimary || !e.buttons) return
const rect = field.getBoundingClientRect()
move((e.clientX-rect.left)*360/rect.width)
}
field.onpointerdown = e => {
if (mode==='play') {field.setPointerCapture(e.pointerId); point(e)}
}
field.onpointermove = point
box.onfocusout = () => { direction = 0 }
start.onclick = () => {
if (mode!=='paused') reset()
window.FX?.round?.('game',elapsed)
sound(elapsed?'on':'go')
panel.hidden = true
pause.disabled = false
mode = 'play'
field.focus()
last = performance.now()
frame = requestAnimationFrame(tick)
}
pause.onclick = () => show('paused')
box.onkeydown = e => {
e.stopPropagation()
if (mode!=='play') return
if (e.key==='ArrowLeft'||e.key==='ArrowRight') {
e.preventDefault()
direction = e.key==='ArrowRight'?1:-1
if (!e.repeat) move(x+direction*20)
} else if (e.key===' ' && game.activeElement===field) { e.preventDefault(); show('paused') }
}
box.onkeyup = e => {e.stopPropagation(); if (e.key.startsWith('Arrow')) direction=0}
box.onclick = e => e.stopPropagation()
const hide = () => {if (D.hidden && mode==='play') show('paused')}
D.addEventListener('visibilitychange',hide)
$('#exit').onclick = () => box.close()
box.onclose = () => {
cancelAnimationFrame(frame)
window.FX?.round?.('room')
D.removeEventListener('visibilitychange',hide)
host.remove()
opener?.focus({preventScroll:true})
}
reset()
box.showModal()
show('intro')
}
window.ThamuArcade = {open}
})("<g fill=\"#fff\" stroke=\"#602854\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M11 30C9 7 15-3 34 15Q50 11 66 15C86-5 91 10 89 30C104 58 86 77 50 77S-4 58 11 30Z\"/><g stroke=\"none\"><path d=\"M9 49Q17 69 50 69T91 49Q90 75 50 75T9 49\" fill=\"#ffe5f3\"/><path d=\"M17 25Q15 7 28 18ZM83 25Q85 7 72 18Z\" fill=\"#ff9abe\"/><path fill=\"#ff8fad\" d=\"M23 63c-12-7-4-13 0-8c4-5 12 1 0 8M77 63c-12-7-4-13 0-8c4-5 12 1 0 8\"/><g class=\"rsBlink\"><ellipse cx=\"31\" cy=\"46\" rx=\"4.3\" ry=\"5.6\" fill=\"#421c48\"/><circle cx=\"30\" cy=\"44\" r=\"1.15\"/><ellipse cx=\"69\" cy=\"46\" rx=\"4.3\" ry=\"5.6\" fill=\"#421c48\"/><circle cx=\"68\" cy=\"44\" r=\"1.15\"/></g></g><path d=\"M50 54c-9-5-3-10 0-7c3-3 9 2 0 7Z\" fill=\"#ff729e\" stroke-width=\"1.5\"/><path d=\"M14 48 3 45m11 10L3 58M86 48l11-3M86 55l11 3\" stroke-width=\"2.5\"/><g transform=\"translate(73 20) rotate(19)\" stroke-width=\"2.5\"><path fill=\"#ff4592\" d=\"M0-2Q-19-20-19-5Q-25 13-9 9L0 5Q22 18 19 1Q20-17 0-2Z\"/><path d=\"M-15-4q0-5 6-1M10-4q5-4 5 1\" stroke=\"#ffb6d6\"/><path d=\"M-9 2l6-1m6 0 6 1\" stroke=\"#bc235d\"/><circle cy=\"1\" r=\"5.6\" fill=\"#ffd46a\"/><circle cy=\"-.4\" r=\"3.5\" stroke=\"none\"/></g></g>");