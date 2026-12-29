{
const $ = i => document.getElementById(i);
const AJ = [
  ['luz','Luz',-100,100],['temp','Temperatura',-100,100],
  ['haze','Haze',0,100],['hal','Halation',0,100],['vin','Vinheta',0,100]];
const FORMATOS = [['original','Original',0],['4x5','4:5',4/5],['3x4','3:4',3/4],['9x16','9:16',9/16],['1x1','1:1',1],['16x9','16:9',16/9]];
const MOLDURAS = [['sem','Sem moldura'],['branca','Moldura branca'],['preta','Moldura preta'],['marca','41Filmes'],['cam','41cam']];
const tela = $('tela'), ctx = tela.getContext('2d');
const logo = new Image(); logo.src = 'img/logo-41filmes.png';
const nome41 = new Image(); nome41.src = 'img/nome-41cam.png';
let luzReal = false, motor, editor, visor = null, vivo = null, look = LOOKS[1], sel = 'luz', aba = 'looks', formato = FORMATOS[0], moldura = 'sem', data = false, quando = null, ox = .5, oy = .5, antes = false, pedido = 0, blob = null, nomeArq = '';
const aj = { forca:100, luz:0, temp:0, ...look.fx };
const NEUTRO = { filme:'limpo', forca:0, luz:0, temp:0, grao:0, haze:0, hal:0, vin:0 };

// filme escolhido à mão fica quando o look muda; até lá, vale o filme do look
let filmeFixo = false;
const usaLook = l => { const { filme, grao } = aj; look = l; Object.assign(aj, l.fx, { forca:100 }); if (filmeFixo) Object.assign(aj, { filme, grao }); };
const avisa = (t, ms = 2600) => { $('aviso').textContent = t; clearTimeout(avisa.t); if (ms) avisa.t = setTimeout(() => $('aviso').textContent = '', ms); };

function corte() {
  const r = motor.w / motor.h, a = formato[2] || r;
  const w = a < r ? a / r : 1, h = a < r ? 1 : r / a;
  return [(1 - w) * ox, (1 - h) * oy, w, h];
}
function logoCor(cor, w, im) {
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(w * im.naturalHeight / im.naturalWidth));
  const x = c.getContext('2d'); x.drawImage(im, 0, 0, c.width, c.height); x.globalCompositeOperation = 'source-in'; x.fillStyle = cor; x.fillRect(0, 0, c.width, c.height); return c;
}
// desenha a peça final (foto + moldura + assinatura) com o lado maior da foto em `lado`
function compor(alvo, x, lado) {
  const r = corte(), W = r[2] * motor.w, H = r[3] * motor.h, e = Math.min(1, lado / Math.max(W, H));
  let w = Math.max(1, Math.round(W * e)), h = Math.max(1, Math.round(H * e));
  const temB = moldura === 'branca' || moldura === 'preta';
  let b = temB ? Math.round(Math.min(w, h) * .055) : 0;
  const area = (w + 2 * b) * (h + 2 * b);
  if (area > 16.5e6) { const k = Math.sqrt(16.5e6 / area); w = Math.floor(w * k); h = Math.floor(h * k); b = Math.floor(b * k); }
  const g = antes ? motor.desenhar(LOOKS[0], NEUTRO, r, w, h) : motor.desenhar(look, aj, r, w, h);
  alvo.width = w + 2 * b; alvo.height = h + 2 * b;
  if (b) { x.fillStyle = moldura === 'branca' ? '#fff' : '#000'; x.fillRect(0, 0, alvo.width, alvo.height); }
  x.drawImage(g, b, b);
  if (data && !antes) carimbo(x, b, b, w, h);
  const im = moldura === 'marca' ? logo : moldura === 'cam' ? nome41 : null;
  if (im?.complete && im.naturalWidth) {
    const lw = Math.min(w, h) * .2, m = Math.min(w, h) * .05, l = logoCor('#fff', lw, im);
    x.globalAlpha = .85; x.drawImage(l, w - l.width - m, h - l.height - m); x.globalAlpha = 1;
  }
}
// data de câmera digital: 7 segmentos laranja, canto inferior esquerdo
const SEG = { 0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcdfg' };
const LIN = { a:[0,0,1,0],b:[1,0,1,1],c:[1,1,1,2],d:[0,2,1,2],e:[0,1,0,2],f:[0,0,0,1],g:[0,1,1,1] };
function carimbo(x, bx, by, w, h) {
  const d = quando || new Date(), z = n => String(n).padStart(2, '0'), t = `${z(d.getDate())} ${z(d.getMonth() + 1)} '${z(d.getFullYear() % 100)}`;
  const a = Math.min(w, h) * .034, l = a * .5, g = a * .13, m = Math.min(w, h) * .06; let px = bx + m; const py = by + h - m - a;
  x.save(); x.strokeStyle = '#ffa63d'; x.lineWidth = g; x.lineCap = 'round'; x.shadowColor = '#ff4a00'; x.shadowBlur = a * .35;
  for (const c of t) {
    if (c === ' ') { px += l * .9; continue; }
    x.beginPath();
    if (c === "'") { x.moveTo(px, py); x.lineTo(px, py + a * .25); x.stroke(); px += l * .5; continue; }
    for (const s of SEG[c]) { const [p, q, r, u] = LIN[s], e = g * .35, hz = q === u; x.moveTo(px + p * l + (hz ? e : 0), py + q * a / 2 + (hz ? 0 : e)); x.lineTo(px + r * l - (hz ? e : 0), py + u * a / 2 - (hz ? 0 : e)); }
    x.stroke(); px += l * 1.6;
  }
  x.restore();
}
// data em que a foto foi feita, lida do EXIF
async function dataDaFoto(f) {
  try {
    const t = new TextDecoder('latin1').decode(await f.slice(0, 131072).arrayBuffer()), m = [...t.matchAll(/(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/g)].map(m => new Date(+m[1], m[2] - 1, +m[3])).filter(d => d.getFullYear() > 1990);
    if (m.length) return new Date(Math.min(...m));
  } catch {}
  return new Date(f.lastModified || Date.now());
}
function pinta() {
  pedido = 0; if (!motor?.fonte || motor.morto) return;
  const P = $('palco').getBoundingClientRect(), d = Math.min(3, devicePixelRatio || 1);
  compor(tela, ctx, Math.min(vivo ? vivo.lado : 1600, Math.max(P.width, P.height) * d));
  const e = Math.min(P.width / tela.width, P.height / tela.height);
  const th = tela.height * e, livre = P.height - (vivo ? $('painel').offsetHeight : 0), folga = livre - th;
  // foto em pé cola no topo da tela; o resto fica centralizado
  tela.style.marginTop = (folga <= 0 || (!vivo && tela.height > tela.width && folga < 70) ? 0 : folga / 2) + 'px';
  $('palco').style.setProperty('--fim', Math.max(vivo ? $('painel').offsetHeight : 0, P.height - th - parseFloat(tela.style.marginTop)) + 'px');
  tela.style.width = tela.width * e + 'px'; tela.style.height = tela.height * e + 'px';
}
const pede = () => { if (!pedido && !vivo) pedido = requestAnimationFrame(pinta); };

function miniaturas() {
  if (!motor?.fonte) return;
  const r = motor.w / motor.h, a = 68 / 80, w = a < r ? a / r : 1, h = a < r ? 1 : r / a;
  // filmes: recorte ampliado da própria foto, para o grão aparecer
  if (aba === 'filme') { const z = .42; return FILMES.forEach((f, i) => {
    const g = motor.desenhar(look, { ...aj, filme:f.id, grao:f.id === aj.filme ? aj.grao : 50, zoom:z }, [(1 - w * z) / 2, (1 - h * z) * .36, w * z, h * z], 204, 240);
    $('filmes').children[i].firstChild.getContext('2d').drawImage(g, 0, 0);
  }); }
  lista.forEach((l, i) => {
    const g = motor.desenhar(l, { ...NEUTRO, forca:100, haze:l.fx.haze, hal:l.fx.hal, vin:l.fx.vin }, [(1 - w) / 2, (1 - h) / 2, w, h], 204, 240);
    $('looks').children[i].firstChild.getContext('2d').drawImage(g, 0, 0);
  });
}
const PX = 3, padrao = k => k === 'forca' ? 100 : k === 'grao' && filmeFixo ? 50 : look.fx[k] ?? 0;
function ponteiro() {
  const v = $('valor'), k = v.dataset.k; $('num').textContent = aj[k]; $('escala').style.transform = `translateX(${-(aj[k] - v.min) * PX}px)`;
  AJ.forEach((x, i) => { const b = $('ajustes').children[i]; b.firstChild.textContent = aj[x[0]]; b.classList.toggle('mudou', aj[x[0]] !== 0); });
}
function regua() {
  const f = aba === 'looks' ? ['forca','Intensidade',0,100] : aba === 'filme' ? ['grao','Grão',0,100] : AJ.find(a => a[0] === sel);
  $('regua').style.visibility = aba === 'formato' || (aba === 'looks' && look.id === 'original') || (aba === 'filme' && aj.filme === 'limpo') ? 'hidden' : '';
  $('nome').textContent = f[1]; const v = $('valor'); v.min = f[2]; v.max = f[3]; v.value = aj[f[0]]; v.dataset.k = f[0];
  $('regua').classList.toggle('so', aba === 'ajustes'); $('escala').style.width = (f[3] - f[2]) * PX + 'px'; $('zero').style.left = (padrao(f[0]) - f[2]) * PX + 'px'; ponteiro();
}
function marca() {
  const p = (id, f) => [...$(id).children].forEach((b, i) => b.setAttribute('aria-pressed', f(i)));
  p('looks', i => lista[i] === look); p('familias', i => FAMILIAS[i][0] === fam); $('estrela').hidden = look.id === 'original'; $('estrela').setAttribute('aria-pressed', favs.includes(look.id)); p('filmes', i => FILMES[i].id === aj.filme); p('ajustes', i => AJ[i][0] === sel); p('formatos', i => FORMATOS[i] === formato); p('molduras', i => MOLDURAS[i][0] === moldura);
  document.querySelectorAll('.aba').forEach(b => { b.setAttribute('aria-pressed', b.dataset.p === aba); $('p-' + b.dataset.p).hidden = b.dataset.p !== aba; });
  $('tirar').hidden = !(look.lut && aba === 'looks');
  $('data').setAttribute('aria-pressed', data);
  $('prop').textContent = formato[1];
  regua(); pede();
}
const botoes = (id, lista, nome, ao) => lista.forEach(it => { const b = document.createElement('button'); b.textContent = nome(it); b.onclick = () => { ao(it); b.scrollIntoView({ inline:'center', block:'nearest', behavior:'smooth' }); marca(); }; $(id).append(b); });
// famílias: o Original abre todas; os LUTs do usuário ficam no fim de Da casa
let fam = 'casa', lista = [], favs = [];
try { favs = JSON.parse(localStorage.favs || '[]'); } catch {}
if (!Array.isArray(favs)) favs = [];
function montaLooks() {
  $('looks').replaceChildren();
  lista = LOOKS.filter(l => fam === 'fav' ? favs.includes(l.id) : l.id === 'original' || l.fam === fam);
  if (!lista.length) { const p = document.createElement('p'); p.className = 'nada'; p.textContent = 'Escolha um look e toque na estrela para guardar aqui.'; return $('looks').append(p); }
  botoes('looks', lista, l => l.nome, l => { usaLook(l); titulo(l.nome); });
  [...$('looks').children].forEach(b => { const c = document.createElement('canvas'); c.width = 204; c.height = 240; b.prepend(c); });
  if (fam !== 'casa') return;
  const mais = document.createElement('label'); mais.className = 'mais'; mais.innerHTML = '<i>+</i>Seu LUT<input id="cube" type="file" multiple>';
  mais.querySelector("input").onchange = e => { const fs = [...e.target.files]; e.target.value = ''; poeLuts(fs); };
  $('looks').append(mais);
}
// LUTs do usuário: ficam só neste aparelho (IndexedDB)
const banco = (modo, f) => new Promise((ok, no) => { const a = indexedDB.open('41cam', 1); a.onupgradeneeded = () => a.result.createObjectStore('luts', { keyPath:'id' }); a.onerror = () => no(a.error); a.onsuccess = () => { const t = a.result.transaction('luts', modo), r = f(t.objectStore('luts')); t.oncomplete = () => { a.result.close(); ok(r.result); }; t.onerror = t.onabort = () => no(t.error); }; });
const lookDe = r => ({ ...LOOKS[0], id:r.id, fam:'casa', nome:r.nome, lut:{ n:r.n, d:r.d }, fx:{ filme:'limpo', grao:0, haze:0, hal:0, vin:0 } });
async function poeLuts(fs) {
  let ult = null, ruins = 0, solto = false;
  for (const f of fs) {
    try {
      const nome = f.name.replace(/\.cube$/i, ''), r = { id:'lut:' + nome, nome, ...lerCube(await f.text()) };
      await banco('readwrite', s => s.put(r)).catch(() => solto = true);
      ult = lookDe(r); const i = LOOKS.findIndex(l => l.id === r.id);
      if (i < 0) LOOKS.push(ult); else { LOOKS[i] = ult; editor.luts.delete(r.id); visor?.luts.delete(r.id); }
    } catch { ruins++; }
  }
  if (ult) { fam = 'casa'; usaLook(ult); montaLooks(); miniaturas(); marca(); $('looks').children[lista.indexOf(ult)].scrollIntoView({ inline:'center', block:'nearest' }); }
  avisa(ruins ? 'Não consegui ler esse arquivo. Escolha um LUT .cube 3D.' : solto ? 'LUT aberto, mas o iPhone não deixou guardar.' : ult ? 'LUT guardado neste aparelho' : '', 4000);
}
$('tirar').onclick = async () => {
  if (!look.lut) return; const id = look.id;
  try { await banco('readwrite', s => s.delete(id)); } catch { return avisa('Não deu para remover. Tente de novo.', 4000); }
  LOOKS.splice(LOOKS.findIndex(l => l.id === id), 1); editor.luts.delete(id); visor?.luts.delete(id); if (favs.includes(id)) guardaFavs(favs.filter(f => f !== id)); usaLook(LOOKS[1]);
  montaLooks(); miniaturas(); marca(); avisa('LUT removido');
};
const guardaFavs = f => { favs = f; try { localStorage.favs = JSON.stringify(f); } catch {} };
function abreFamilia(f) {
  fam = f; montaLooks(); miniaturas(); marca();
  const i = lista.indexOf(look); $('looks').scrollLeft = 0; if (i > 0) $('looks').children[i].scrollIntoView({ inline:'center', block:'nearest' });
}
FAMILIAS.forEach(([id, nome]) => { const b = document.createElement('button'); b.textContent = nome; b.onclick = () => abreFamilia(id); $('familias').append(b); });
$('estrela').onclick = () => {
  const tem = favs.includes(look.id); guardaFavs(tem ? favs.filter(f => f !== look.id) : [...favs, look.id]);
  if (fam === 'fav') abreFamilia('fav'); else marca();
  avisa(tem ? look.nome + ' saiu dos Favoritos' : look.nome + ' está nos Favoritos');
};
montaLooks();
botoes('filmes', FILMES, f => f.nome, f => { filmeFixo = true; aj.filme = f.id; aj.grao = f.mm ? 50 : 0; titulo(f.nome); });
[...$('filmes').children].forEach(b => { const c = document.createElement('canvas'); c.width = 204; c.height = 240; b.prepend(c); });
botoes('ajustes', AJ, a => a[1], a => sel = a[0]);
[...$('ajustes').children].forEach(b => b.prepend(document.createElement('b')));
botoes('formatos', FORMATOS, f => f[1], f => { formato = f; ox = oy = .5; if (f[2]) avisa('Arraste a foto para enquadrar'); });
[...$('formatos').children].forEach((b, i) => { const r = FORMATOS[i][2] || .75, q = document.createElement('i'); q.style.cssText = r > 1 ? `width:26px;height:${26 / r}px` : `height:26px;width:${26 * r}px`; if (!FORMATOS[i][2]) q.style.borderStyle = 'dashed'; b.prepend(q); });
botoes('molduras', MOLDURAS, m => m[1], m => moldura = m[0]);
document.querySelectorAll('.aba').forEach(b => b.onclick = () => { aba = b.dataset.p; avisa(''); marca(); miniaturas(); });

const poe = v => { const r = $('valor'), k = r.dataset.k; aj[k] = Math.round(Math.min(+r.max, Math.max(+r.min, v))); r.value = aj[k]; ponteiro(); pede(); };
$('valor').oninput = e => poe(+e.target.value);
// dial: arrasta a escala; toque duplo volta ao ponto do look
let gd = null, td = 0;
$('dial').onpointerdown = e => { gd = [e.clientX, aj[$('valor').dataset.k], false]; $('dial').setPointerCapture(e.pointerId); };
$('dial').onpointermove = e => { if (!gd) return; const d = e.clientX - gd[0]; if (Math.abs(d) > 3) gd[2] = true; if (gd[2]) poe(gd[1] - d / PX); };
$('dial').onpointerup = e => { if (gd && !gd[2]) { if (e.timeStamp - td < 350) { poe(padrao($('valor').dataset.k)); td = 0; } else td = e.timeStamp; } gd = null; };
$('dial').onpointercancel = () => gd = null;

const ver = v => () => { if (antes !== v) { antes = v; document.body.classList.toggle('original', v); pede(); } };
$('antes').onpointerdown = ver(true);
for (const e of ['pointerup','pointercancel','pointerleave']) $('antes').addEventListener(e, ver(false));
$('antes').oncontextmenu = e => e.preventDefault();

// na foto: segurar mostra o original, passar o dedo troca o look; com corte, arrastar enquadra
let ini = null, espera = 0;
tela.onpointerdown = e => {
  ini = [e.clientX, e.clientY, ox, oy, false]; tela.setPointerCapture(e.pointerId); clearTimeout(espera);
  if (!vivo) espera = setTimeout(() => { if (ini && !ini[4]) { ver(true)(); ini[4] = true; ini[5] = true; } }, 260);
};
tela.onpointermove = e => {
  if (!ini || ini[5]) return; const r = corte(), lim = v => Math.min(1, Math.max(0, v));
  if (Math.hypot(e.clientX - ini[0], e.clientY - ini[1]) > 8) { ini[4] = true; clearTimeout(espera); }
  if (!formato[2] || !ini[4]) return;
  if (r[2] < .999) ox = lim(ini[2] - (e.clientX - ini[0]) / tela.clientWidth * r[2] / (1 - r[2]));
  if (r[3] < .999) oy = lim(ini[3] - (e.clientY - ini[1]) / tela.clientHeight * r[3] / (1 - r[3]));
  pede();
};
const solta = e => {
  clearTimeout(espera); const g = ini; ini = null; if (!g) return; if (g[5]) return ver(false)();
  const dx = e.clientX - g[0]; if (e.type !== 'pointerup' || formato[2] || Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(e.clientY - g[1]) * 1.5) return;
  const d = dx < 0 ? 1 : -1;
  if (aba === 'filme') return FILMES[FILMES.findIndex(f => f.id === aj.filme) + d] && $('filmes').children[FILMES.findIndex(f => f.id === aj.filme) + d].click();
  let n = lista.indexOf(look) + d;
  // no fim da família, segue para a vizinha
  if (!lista[n] && fam !== 'fav') { const v = FAMILIAS[FAMILIAS.findIndex(f => f[0] === fam) + d]; if (!v || v[0] === 'fav') return; abreFamilia(v[0]); n = d > 0 ? 1 : lista.length - 1; }
  if (lista[n]) $('looks').children[n].click();
};
tela.onpointerup = tela.onpointercancel = solta;

function titulo(t) { const p = $('titulo'); p.textContent = t; p.classList.remove('vai'); void p.offsetWidth; p.classList.add('vai'); }
// a imagem aparece em grão, como no papel dentro do revelador
function revela(id, cor, sobre) {
  const v = $(id), q = sobre.getBoundingClientRect(), base = v.parentElement.getBoundingClientRect();
  if (!q.width || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  v.width = Math.ceil(q.width); v.height = Math.ceil(q.height); v.style.cssText = `left:${q.x - base.x}px;top:${q.y - base.y}px;display:block`;
  const x = v.getContext('2d'), n = v.width * v.height, o = new Uint32Array(n);
  for (let i = 0; i < n; i++) { const j = Math.random() * (i + 1) | 0; o[i] = o[j]; o[j] = i; }
  x.fillStyle = cor; x.fillRect(0, 0, v.width, v.height);
  const d = x.getImageData(0, 0, v.width, v.height), px = new Uint32Array(d.data.buffer), t0 = performance.now(), eu = revela[id] = {}; let f = 0;
  requestAnimationFrame(function passo(t) {
    if (revela[id] !== eu) return; const k = Math.min(1, Math.max(0, (t - t0) / 1000)), ate = n * k * k * (3 - 2 * k) | 0;
    while (f < ate) px[o[f++]] = 0;
    x.putImageData(d, 0, 0);
    k < 1 ? requestAnimationFrame(passo) : v.style.display = 'none';
  });
}

// dica mostrada uma vez só por aparelho
function dica(k, t) { avisa(''); try { if (localStorage['dica-' + k]) return; localStorage['dica-' + k] = 1; } catch {} avisa(t, 5000); }
function abre(url, ok) {
  const im = new Image();
  im.onload = () => { try { editor.carregar(im); fechaVisor(); ox = oy = .5; miniaturas(); marca(); ok?.(); } catch (e) { avisa('Não deu para abrir essa foto. Tente outra.', 5000); } finally { if (url.startsWith('blob:')) URL.revokeObjectURL(url); } };
  im.onerror = () => avisa('Não deu para abrir essa foto. Tente outra.', 5000);
  im.src = url;
}
for (const id of ['rolo','rolo2','nativa']) $(id).onchange = e => { const f = e.target.files[0]; e.target.value = ''; voltar = false; if (f) { avisa('Abrindo…', 0); dataDaFoto(f).then(d => { quando = d; pede(); }); abre(URL.createObjectURL(f), () => dica('segurar', 'Segure a foto para ver o original')); } };
$('prop').onclick = () => { formato = FORMATOS[(FORMATOS.indexOf(formato) + 1) % FORMATOS.length]; ox = oy = .5; marca(); };
$('data').onclick = () => { data = !data; marca(); };

async function manda() {
  const f = new File([blob], nomeArq, { type:'image/jpeg' });
  if (navigator.canShare?.({ files:[f] })) { await navigator.share({ files:[f] }); return; }
  const a = document.createElement('a'); a.href = $('pronta').src; a.download = nomeArq; a.click();
}
$('salvar').onclick = () => {
  if (!motor?.fonte) return; const b = $('salvar'); b.disabled = true; b.textContent = 'Revelando…';
  const fim = () => { b.disabled = false; b.textContent = 'Salvar'; };
  setTimeout(() => {
    try {
      const c = document.createElement('canvas'); antes = false; compor(c, c.getContext('2d'), 4096);
      const tam = c.width + ' × ' + c.height;
      c.toBlob(r => {
        fim(); c.width = c.height = 0; pede(); if (!r) return avisa('Não deu para salvar. Tente de novo.', 5000);
        blob = r; const d = new Date(), z = n => String(n).padStart(2, '0');
        nomeArq = `41_${look.id.replace(/[^\w-]+/g, '-')}_${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}_${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}.jpg`;
        URL.revokeObjectURL($('pronta').src); $('pronta').src = URL.createObjectURL(r);
        const comp = navigator.canShare?.({ files:[new File([r], nomeArq, { type:'image/jpeg' })] });
        $('feito').textContent = look.nome; $('dica').textContent = (aj.filme === 'limpo' ? '' : FILMES.find(f => f.id === aj.filme).nome + ', ') + tam + (comp ? '. Toque em Salvar e escolha “Salvar Imagem”.' : '. Segure o dedo na foto e escolha “Salvar em Fotos”.');
        $('enviar').textContent = comp ? 'Salvar no iPhone' : 'Baixar arquivo'; $('folha').hidden = false;
        $('pronta').decode().catch(() => {}).then(() => revela('veu2', '#d8d0c2', $('pronta')));
      }, 'image/jpeg', .95);
    } catch (e) { fim(); avisa('Não deu para salvar. Tente de novo.', 5000); }
  }, 30);
};
$('enviar').onclick = () => manda().catch(e => { if (e.name !== 'AbortError') $('dica').textContent = 'Segure o dedo na foto e escolha “Salvar em Fotos”.'; });
$('fechar').onclick = () => $('folha').hidden = true;

// ---- visor: câmera ao vivo com o look aplicado antes do clique ----
const VF = 'requestVideoFrameCallback' in HTMLVideoElement.prototype;
let lente = 'environment', abrindo = false, naNativa = false, vez = 0, voltar = false, estreia = true;
async function abreVisor() {
  if (abrindo) return; abrindo = true; naNativa = luzReal = false; avisa('Abrindo a câmera…', 0); let fluxo = null; const minha = ++vez;
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error(), { name:'SemCamera' });
    paraFluxo();
    fluxo = await navigator.mediaDevices.getUserMedia({ audio:false, video:{ facingMode:{ ideal:lente }, width:{ ideal:3840 }, height:{ ideal:2160 }, frameRate:{ ideal:30 } } });
    const v = $('video'); if (minha === vez) { v.srcObject = fluxo; await v.play(); }
    if (minha !== vez) { fluxo.getTracks().forEach(t => t.stop()); return; }
    visor ??= new Motor();
    const faixa = fluxo.getVideoTracks()[0], cap = faixa.getCapabilities?.() || {};
    vivo = { v, fluxo, faixa, lado:1200, t:0, n:0, mini:0, torch:!!cap.torch, espelho:lente === 'user' };
    motor = visor; antes = false; aba = aba === 'filme' ? aba : 'looks'; document.body.classList.remove('vazio'); document.body.classList.add('vivo'); $('sair').hidden = !editor.fonte; $('disparo').setAttribute('aria-label', 'Fotografar'); $('luz').hidden = !vivo.torch; $('luz').setAttribute('aria-pressed', luzReal);
    faixa.onended = () => { if (vivo?.faixa === faixa) { fechaVisor(); avisa('A câmera foi interrompida. Toque em Câmera para voltar.', 5000); } };
    dica('passar', 'Passe o dedo na tela para trocar o look'); marca(); gira(vivo);
  } catch (e) {
    fluxo?.getTracks().forEach(t => t.stop()); if (minha !== vez) return; fechaVisor();
    const t = e.name === 'NotAllowedError' ? 'A câmera está sem acesso. Toque em Abrir a câmera e permita, ou libere em Ajustes do iPhone.' : 'Não consegui abrir a câmera. Tente de novo ou escolha uma foto.';
    $('motivo').textContent = t; avisa(editor.fonte ? t : '', 7000);
  } finally { abrindo = false; }
}
function paraFluxo() { if (vivo) { vivo.fluxo.getTracks().forEach(t => { t.onended = null; t.stop(); }); vivo.v.srcObject = null; vivo = null; } }
function fechaVisor() {
  vez++; paraFluxo(); motor = editor; document.body.classList.remove('vivo'); $('disparo').setAttribute('aria-label', 'Abrir a câmera');
  document.body.classList.toggle('vazio', !editor.fonte); if (editor.fonte) { miniaturas(); marca(); }
}
function gira(eu) {
  if (vivo !== eu) return;
  const t0 = performance.now();
  if (eu.v.readyState >= 2 && visor.quadro(eu.v, eu.espelho)) {
    pinta(); if (estreia) { estreia = false; revela('veu', '#0b0b0b', tela); }
    if (t0 - eu.mini > 2500) { eu.mini = t0; miniaturas(); }
    // se o aparelho não acompanhar, baixa a resolução do visor (a foto sai cheia do mesmo jeito)
    eu.t += performance.now() - t0; if (++eu.n === 30) { if (eu.t / 30 > 24 && eu.lado > 720) eu.lado -= 160; eu.media = eu.t / 30; eu.t = eu.n = 0; }
  }
  VF ? eu.v.requestVideoFrameCallback(() => gira(eu)) : requestAnimationFrame(() => gira(eu));
}
let clicando = false;
// a luz fica acesa: a exposição assenta e a tela mostra o que vai sair na foto
$('luz').onclick = () => {
  const eu = vivo, l = !luzReal; if (!eu) return;
  eu.faixa.applyConstraints({ advanced:[{ torch:l }] }).then(() => { if (vivo === eu) { luzReal = l; $('luz').setAttribute('aria-pressed', l); } }).catch(() => avisa('O iPhone não liberou a luz. Use o botão Flash.', 4000));
};
// flash de verdade só a câmera do iPhone dispara; ao voltar, a foto abre com o look
$('nativa').onclick = () => { naNativa = true; setTimeout(() => naNativa && paraFluxo(), 400); };
$('nativa').addEventListener('cancel', () => abreVisor());
$('tenta').onclick = () => abreVisor();
$('disparo').onclick = () => {
  if (!vivo) return abreVisor();
  const eu = vivo; if (clicando || !eu.v.videoWidth) return; clicando = true;
  try {
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = eu.v.videoWidth; c.height = eu.v.videoHeight;
    if (eu.espelho) { x.translate(c.width, 0); x.scale(-1, 1); } x.drawImage(eu.v, 0, 0);
    const p = $('pisca'); p.classList.remove('vai'); void p.offsetWidth; p.classList.add('vai');
    const fx = ox, fy = oy;
    editor.carregar(c); quando = new Date();
    fechaVisor(); ox = fx; oy = fy; pede(); dica('segurar', 'Segure a foto para ver o original');
  } catch { avisa('Não deu para fotografar. Tente de novo.', 4000); } finally { clicando = false; }
};
$('sair').onclick = () => { fechaVisor(); avisa(''); };
$('virar').onclick = () => { lente = lente === 'user' ? 'environment' : 'user'; abreVisor(); };
document.addEventListener('visibilitychange', () => {
  if (document.hidden && vivo) { voltar = !naNativa; paraFluxo(); } else if (!document.hidden && voltar) { voltar = false; abreVisor(); }
});

try {
  motor = editor = new Motor(); editor.aoVoltar = () => { miniaturas(); pede(); };
  const ro = new ResizeObserver(pede); ro.observe($('palco'));
  logo.onload = nome41.onload = pede; marca();
  banco('readonly', s => s.getAll()).then(rs => { if (rs.length) { LOOKS.push(...rs.filter(r => !LOOKS.some(l => l.id === r.id)).map(lookDe)); montaLooks(); if (motor.fonte) miniaturas(); marca(); } }).catch(() => {});
abreVisor();
} catch (e) { avisa('Este navegador não abriu o motor de imagem. Atualize o iOS e abra no Safari.', 0); }
if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {});
}
