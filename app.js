{
const $ = i => document.getElementById(i);
const AJ = [
  ['flash','Flash',0,100],['arr','Arrasto',0,100],['luz','Luz',-100,100],['temp','Temperatura',-100,100],['grao','Grão',0,100],
  ['haze','Haze',0,100],['hal','Halation',0,100],['vin','Vinheta',0,100]];
const FORMATOS = [['original','Original',0],['4x5','4:5',4/5],['3x4','3:4',3/4],['9x16','9:16',9/16],['1x1','1:1',1],['16x9','16:9',16/9]];
const MOLDURAS = [['sem','Sem moldura'],['branca','Moldura branca'],['preta','Moldura preta'],['marca','41Filmes'],['cam','41cam']];
const tela = $('tela'), ctx = tela.getContext('2d');
const logo = new Image(); logo.src = 'img/logo-41filmes.png';
const nome41 = new Image(); nome41.src = 'img/nome-41cam.png';
let motor, editor, visor = null, vivo = null, look = LOOKS[1], sel = 'luz', aba = 'looks', formato = FORMATOS[0], moldura = 'sem', data = false, quando = null, ox = .5, oy = .5, antes = false, pedido = 0, blob = null, nomeArq = '';
const aj = { forca:100, luz:0, temp:0, ...look.fx };
const NEUTRO = { forca:0, luz:0, temp:0, flash:0, arr:0, grao:0, haze:0, hal:0, vin:0 };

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
// acha a pessoa na foto, no próprio aparelho; sem isso o flash vale pelo ponto tocado
const MP = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
let seg = null, vez = 0, feita = -1;
const segmentador = () => seg ??= (async () => { const { ImageSegmenter, FilesetResolver } = await import(MP + '/vision_bundle.mjs'); return ImageSegmenter.createFromOptions(await FilesetResolver.forVisionTasks(MP + '/wasm'), { baseOptions:{ modelAssetPath:'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite', delegate:'CPU' }, runningMode:'IMAGE', outputConfidenceMasks:true, outputCategoryMask:false }); })().catch(e => { seg = null; throw e; });
// máscara da imagem que está no motor; null quando não há ninguém
function mascara(s, m0, lado) {
  const e = lado / Math.max(m0.w, m0.h), c = mascara.c ??= document.createElement('canvas'); c.width = Math.round(m0.w * e); c.height = Math.round(m0.h * e); c.getContext('2d').drawImage(m0.fonte, 0, 0, c.width, c.height);
  const r = s.segment(c), m = r.confidenceMasks.at(-1), a = m.getAsFloat32Array(), w = m.width, h = m.height, d = new Uint8Array(a.length); let n = 0, sx = 0, topo = h;
  for (let i = 0; i < a.length; i++) { d[i] = a[i] * 255; if (a[i] > .75) { n++; sx += i % w; topo = Math.min(topo, i / w | 0); } }
  r.close();
  return n > a.length * .015 ? { d, w, h, alvo:[sx / n / w, Math.min(.9, topo / h + .12)] } : null;
}
async function acharPessoa() {
  if (vivo) return pessoaAoVivo();
  if (feita === vez || !motor?.fonte) return; const v = feita = vez;
  try {
    avisa('Acertando o flash…', 0);
    const s = await segmentador(); if (v !== vez || vivo) return;
    const m = mascara(s, motor, 512);
    if (m) { motor.porMascara(m); if (!motor.tocado) motor.alvo = m.alvo; miniaturas(); }
    avisa(m ? 'Toque na foto para mirar o flash' : 'Não achei ninguém. Toque onde o flash deve bater', 3500);
  } catch { if (v === vez) feita = -1; avisa('Toque na foto para mirar o flash', 3500); }
  pede();
}
function pinta() {
  pedido = 0; if (!motor?.fonte || motor.morto) return;
  const P = $('palco').getBoundingClientRect(), d = Math.min(3, devicePixelRatio || 1);
  compor(tela, ctx, Math.min(vivo ? vivo.lado : 1600, Math.max(P.width, P.height) * d));
  const e = Math.min(P.width / tela.width, P.height / tela.height);
  tela.style.width = tela.width * e + 'px'; tela.style.height = tela.height * e + 'px';
}
const pede = () => { if (!pedido && !vivo) pedido = requestAnimationFrame(pinta); };

function miniaturas() {
  const r = motor.w / motor.h, a = 68 / 80, w = a < r ? a / r : 1, h = a < r ? 1 : r / a;
  LOOKS.forEach((l, i) => {
    const g = motor.desenhar(l, { ...NEUTRO, forca:100, flash:l.fx.flash, arr:l.fx.arr, haze:l.fx.haze, hal:l.fx.hal, vin:l.fx.vin }, [(1 - w) / 2, (1 - h) / 2, w, h], 204, 240);
    $('looks').children[i].firstChild.getContext('2d').drawImage(g, 0, 0);
  });
}
function regua() {
  const f = aba === 'looks' ? ['forca','Intensidade',0,100] : AJ.find(a => a[0] === sel);
  $('regua').style.visibility = aba === 'formato' || (aba === 'looks' && look.id === 'original') ? 'hidden' : '';
  $('nome').textContent = f[1]; const v = $('valor'); v.min = f[2]; v.max = f[3]; v.value = aj[f[0]]; v.dataset.k = f[0]; $('num').textContent = aj[f[0]];
}
function marca() {
  const p = (id, f) => [...$(id).children].forEach((b, i) => b.setAttribute('aria-pressed', f(i)));
  p('looks', i => LOOKS[i] === look); p('ajustes', i => AJ[i][0] === sel); p('formatos', i => FORMATOS[i] === formato); p('molduras', i => MOLDURAS[i][0] === moldura);
  document.querySelectorAll('.aba').forEach(b => { b.setAttribute('aria-pressed', b.dataset.p === aba); $('p-' + b.dataset.p).hidden = b.dataset.p !== aba; });
  $('tirar').hidden = !(look.lut && aba === 'looks');
  if (aj.flash || aj.arr) acharPessoa();
  $('data').setAttribute('aria-pressed', data);
  regua(); pede();
}
const botoes = (id, lista, nome, ao) => lista.forEach(it => { const b = document.createElement('button'); b.textContent = nome(it); b.onclick = () => { ao(it); b.scrollIntoView({ inline:'center', block:'nearest', behavior:'smooth' }); marca(); }; $(id).append(b); });
function montaLooks() {
  $('looks').replaceChildren();
  botoes('looks', LOOKS, l => l.nome, l => { look = l; Object.assign(aj, l.fx, { forca:100 }); });
  [...$('looks').children].forEach(b => { const c = document.createElement('canvas'); c.width = 204; c.height = 240; b.prepend(c); });
  const mais = document.createElement('label'); mais.className = 'mais'; mais.innerHTML = '<i>+</i>Seu LUT<input id="cube" type="file" multiple>';
  mais.querySelector("input").onchange = e => { const fs = [...e.target.files]; e.target.value = ''; poeLuts(fs); };
  $('looks').append(mais);
}
// LUTs do usuário: ficam só neste aparelho (IndexedDB)
const banco = (modo, f) => new Promise((ok, no) => { const a = indexedDB.open('41cam', 1); a.onupgradeneeded = () => a.result.createObjectStore('luts', { keyPath:'id' }); a.onerror = () => no(a.error); a.onsuccess = () => { const t = a.result.transaction('luts', modo), r = f(t.objectStore('luts')); t.oncomplete = () => { a.result.close(); ok(r.result); }; t.onerror = t.onabort = () => no(t.error); }; });
const lookDe = r => ({ ...LOOKS[0], id:r.id, nome:r.nome, lut:{ n:r.n, d:r.d }, fx:{ flash:0, arr:0, grao:0, haze:0, hal:0, vin:0 } });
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
  if (ult) { look = ult; Object.assign(aj, ult.fx, { forca:100 }); montaLooks(); miniaturas(); marca(); $('looks').children[LOOKS.indexOf(ult)].scrollIntoView({ inline:'center', block:'nearest' }); }
  avisa(ruins ? 'Não consegui ler esse arquivo. Escolha um LUT .cube 3D.' : solto ? 'LUT aberto, mas o iPhone não deixou guardar.' : ult ? 'LUT guardado neste aparelho' : '', 4000);
}
$('tirar').onclick = async () => {
  if (!look.lut) return; const id = look.id;
  try { await banco('readwrite', s => s.delete(id)); } catch { return avisa('Não deu para remover. Tente de novo.', 4000); }
  LOOKS.splice(LOOKS.findIndex(l => l.id === id), 1); editor.luts.delete(id); visor?.luts.delete(id); look = LOOKS[1]; Object.assign(aj, look.fx, { forca:100 });
  montaLooks(); miniaturas(); marca(); avisa('LUT removido');
};
montaLooks();
botoes('ajustes', AJ, a => a[1], a => sel = a[0]);
botoes('formatos', FORMATOS, f => f[1], f => { formato = f; ox = oy = .5; if (f[2]) avisa('Arraste a foto para enquadrar'); });
botoes('molduras', MOLDURAS, m => m[1], m => moldura = m[0]);
document.querySelectorAll('.aba').forEach(b => b.onclick = () => { aba = b.dataset.p; avisa(''); marca(); });

$('valor').oninput = e => { aj[e.target.dataset.k] = +e.target.value; $('num').textContent = e.target.value; if (aj.flash || aj.arr) acharPessoa(); pede(); };
$('valor').ondblclick = e => { const k = e.target.dataset.k; aj[k] = k === 'forca' ? 100 : look.fx[k] ?? 0; regua(); pede(); };

const ver = v => () => { if (antes !== v) { antes = v; pede(); } };
$('antes').onpointerdown = ver(true);
for (const e of ['pointerup','pointercancel','pointerleave']) $('antes').addEventListener(e, ver(false));
$('antes').oncontextmenu = e => e.preventDefault();

let ini = null;
let toque = null;
tela.onpointerdown = e => { toque = [e.clientX, e.clientY]; if (formato[2]) { ini = [e.clientX, e.clientY, ox, oy]; tela.setPointerCapture(e.pointerId); } };
tela.onpointermove = e => {
  if (!ini) return; const r = corte(), lim = v => Math.min(1, Math.max(0, v));
  if (r[2] < .999) ox = lim(ini[2] - (e.clientX - ini[0]) / tela.clientWidth * r[2] / (1 - r[2]));
  if (r[3] < .999) oy = lim(ini[3] - (e.clientY - ini[1]) / tela.clientHeight * r[3] / (1 - r[3]));
  pede();
};
tela.onpointercancel = () => ini = toque = null;
tela.onpointerup = e => {
  ini = null; if (!toque || Math.hypot(e.clientX - toque[0], e.clientY - toque[1]) > 8 || !aj.flash) return;
  const q = tela.getBoundingClientRect(), r = corte(); motor.tocado = true;
  motor.alvo = [r[0] + (e.clientX - q.x) / q.width * r[2], r[1] + (e.clientY - q.y) / q.height * r[3]]; pede();
};

function abre(url, ok) {
  const im = new Image();
  im.onload = () => { try { fechaVisor(); editor.carregar(im); vez++; editor.tocado = false; ox = oy = .5; miniaturas(); marca(); ok?.(); } catch (e) { avisa('Não deu para abrir essa foto. Tente outra.', 5000); } finally { if (url.startsWith('blob:')) URL.revokeObjectURL(url); } };
  im.onerror = () => avisa('Não deu para abrir essa foto. Tente outra.', 5000);
  im.src = url;
}
for (const id of ['rolo','nativa']) $(id).onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) { avisa('Abrindo…', 0); dataDaFoto(f).then(d => { quando = d; pede(); }); abre(URL.createObjectURL(f), () => { if (!aj.flash && !aj.arr) avisa(''); }); } };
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
        $('dica').textContent = tam + (comp ? '. Toque em Salvar e escolha “Salvar Imagem”.' : '. Segure o dedo na foto e escolha “Salvar em Fotos”.');
        $('enviar').textContent = comp ? 'Salvar no iPhone' : 'Baixar arquivo'; $('folha').hidden = false;
      }, 'image/jpeg', .95);
    } catch (e) { fim(); avisa('Não deu para salvar. Tente de novo.', 5000); }
  }, 30);
};
$('enviar').onclick = () => manda().catch(e => { if (e.name !== 'AbortError') $('dica').textContent = 'Segure o dedo na foto e escolha “Salvar em Fotos”.'; });
$('fechar').onclick = () => $('folha').hidden = true;

// ---- visor: câmera ao vivo com o look aplicado antes do clique ----
const VF = 'requestVideoFrameCallback' in HTMLVideoElement.prototype;
let lente = 'environment', abrindo = false;
async function abreVisor() {
  if (abrindo) return; abrindo = true; avisa('Abrindo a câmera…', 0); let fluxo = null;
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error(), { name:'SemCamera' });
    paraFluxo();
    fluxo = await navigator.mediaDevices.getUserMedia({ audio:false, video:{ facingMode:{ ideal:lente }, width:{ ideal:3840 }, height:{ ideal:2160 }, frameRate:{ ideal:30 } } });
    const v = $('video'); v.srcObject = fluxo; await v.play();
    visor ??= new Motor(); visor.masc = null; visor.tocado = false; visor.alvo = [.5, .42];
    const faixa = fluxo.getVideoTracks()[0], cap = faixa.getCapabilities?.() || {};
    vivo = { v, fluxo, faixa, lado:1200, t:0, n:0, seg:false, mini:0, torch:!!cap.torch, espelho:lente === 'user' };
    motor = visor; antes = false; document.body.classList.add('vivo'); $('luz').hidden = !vivo.torch; $('luz').setAttribute('aria-pressed', luzReal);
    faixa.onended = () => { if (vivo?.faixa === faixa) { fechaVisor(); avisa('A câmera foi interrompida. Toque em Câmera para voltar.', 5000); } };
    avisa(''); marca(); gira(vivo);
  } catch (e) {
    fluxo?.getTracks().forEach(t => t.stop()); fechaVisor();
    avisa(e.name === 'NotAllowedError' ? 'Sem acesso à câmera. Libere em Ajustes do iPhone, no Safari ou na 41Cam.' : 'Não consegui abrir a câmera ao vivo. Toque em Fotos e escolha Tirar Foto.', 7000);
  }
  abrindo = false;
}
function paraFluxo() { if (vivo) { vivo.fluxo.getTracks().forEach(t => { t.onended = null; t.stop(); }); vivo.v.srcObject = null; vivo = null; } }
function fechaVisor() {
  if (!vivo && motor === editor) return;
  paraFluxo(); motor = editor; document.body.classList.remove('vivo'); if (editor.fonte) { miniaturas(); marca(); }
}
function gira(eu) {
  if (vivo !== eu) return;
  const t0 = performance.now();
  if (eu.v.readyState >= 2 && visor.quadro(eu.v, eu.espelho)) {
    pinta();
    if (t0 - eu.mini > 2500) { eu.mini = t0; miniaturas(); }
    // se o aparelho não acompanhar, baixa a resolução do visor (a foto sai cheia do mesmo jeito)
    eu.t += performance.now() - t0; if (++eu.n === 30) { if (eu.t / 30 > 24 && eu.lado > 720) eu.lado -= 160; eu.media = eu.t / 30; eu.t = eu.n = 0; }
    if (aj.flash || aj.arr) pessoaAoVivo();
  }
  VF ? eu.v.requestVideoFrameCallback(() => gira(eu)) : requestAnimationFrame(() => gira(eu));
}
async function pessoaAoVivo() {
  const eu = vivo; if (!eu || eu.seg || !visor.fonte) return; eu.seg = true;
  try {
    const s = await segmentador(); if (vivo !== eu) return;
    const m = mascara(s, visor, 256);
    if (m) { visor.porMascara(m); if (!visor.tocado) visor.alvo = visor.alvo.map((a, i) => a + (m.alvo[i] - a) * .35); } else visor.masc = null;
    setTimeout(() => eu.seg = false, 90);
  } catch { visor.masc = null; setTimeout(() => eu.seg = false, 8000); }
}
let luzReal = false, clicando = false;
$('luz').onclick = () => { luzReal = !luzReal; $('luz').setAttribute('aria-pressed', luzReal); };
$('disparo').onclick = async () => {
  const eu = vivo; if (!eu || clicando || !eu.v.videoWidth) return; clicando = true;
  const lanterna = l => eu.faixa.applyConstraints({ advanced:[{ torch:l }] }).catch(() => {});
  try {
    if (luzReal && eu.torch) { await lanterna(true); await new Promise(r => setTimeout(r, 450)); }
    if (vivo !== eu) return;
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = eu.v.videoWidth; c.height = eu.v.videoHeight;
    if (eu.espelho) { x.translate(c.width, 0); x.scale(-1, 1); } x.drawImage(eu.v, 0, 0);
    const mira = visor.tocado ? visor.alvo : null;
    if (luzReal && eu.torch) await lanterna(false);
    const p = $('pisca'); p.classList.remove('vai'); void p.offsetWidth; p.classList.add('vai');
    const fx = ox, fy = oy;
    editor.carregar(c); vez++; quando = new Date(); editor.tocado = !!mira; if (mira) editor.alvo = mira;
    fechaVisor(); ox = fx; oy = fy; pede();
  } catch { avisa('Não deu para fotografar. Tente de novo.', 4000); } finally { clicando = false; }
};
$('camera').onclick = abreVisor;
$('sair').onclick = () => { fechaVisor(); avisa(''); };
$('virar').onclick = () => { lente = lente === 'user' ? 'environment' : 'user'; abreVisor(); };
let voltar = false;
document.addEventListener('visibilitychange', () => {
  if (document.hidden && vivo) { voltar = true; fechaVisor(); } else if (!document.hidden && voltar) { voltar = false; abreVisor(); }
});

try {
  motor = editor = new Motor(); editor.aoVoltar = () => { miniaturas(); pede(); };
  const ro = new ResizeObserver(pede); ro.observe($('palco'));
  logo.onload = nome41.onload = pede; marca();
  banco('readonly', s => s.getAll()).then(rs => { if (rs.length) { LOOKS.push(...rs.filter(r => !LOOKS.some(l => l.id === r.id)).map(lookDe)); montaLooks(); if (motor.fonte) miniaturas(); marca(); } }).catch(() => {});
  abre('img/exemplo.jpg', () => avisa('Foto de exemplo. Toque em Fotos ou Câmera para usar a sua.', 6000));
} catch (e) { avisa('Este navegador não abriu o motor de imagem. Atualize o iOS e abra no Safari.', 0); }
if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {});
}
