// Motor de imagem: WebGL. Tudo roda no aparelho, nenhuma foto sai dele.
const VS = `attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}`;
const FS_BLUR = `precision highp float;varying vec2 v;uniform sampler2D t;uniform vec2 d;uniform float corte;
void main(){vec3 s=vec3(0.);float w=0.;
 for(int i=-12;i<=12;i++){float f=float(i);float g=exp(-f*f/60.);vec3 c=texture2D(t,v+d*f).rgb;
  if(corte>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(corte,1.,l);}
  s+=c*g;w+=g;}
 gl_FragColor=vec4(s/w,1.);}`;
const FS = `precision highp float;varying vec2 v;
uniform sampler2D src,fino,largo;uniform vec4 rect;uniform vec2 px;
uniform float forca,contraste,pivo,preto,branco,sat,teal,oliva,luzEv,temp,grao,haze,hal,vin;
uniform vec3 sombra,luz;uniform sampler2D lut;uniform float lutN;
uniform float led,barro,ambar,denso,ceu,nit,asp,suave,gN;uniform sampler2D tGrao;uniform vec2 sem;
float L(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
// LUT 3D guardado como fatias de azul lado a lado
vec3 fatia(vec3 c,float b){return texture2D(lut,vec2((b*lutN+c.r*(lutN-1.)+.5)/(lutN*lutN),(c.g*(lutN-1.)+.5)/lutN)).rgb;}
vec3 cubo(vec3 c){c=clamp(c,0.,1.);float b=c.b*(lutN-1.),k=min(floor(b),lutN-2.);return mix(fatia(c,k),fatia(c,k+1.),b-k);}
void main(){
 vec2 t=vec2(v.x,1.-v.y),p=rect.xy+t*rect.zw,u=vec2(p.x,1.-p.y);
 vec3 s0=texture2D(src,u).rgb;
 if(suave>0.){vec2 e=suave*(asp>1.?vec2(1.,asp):vec2(1./asp,1.));vec3 s=s0*1.2;float w=1.2;
  for(int i=0;i<12;i++){float f=float(i),r=i<6?1.:2.,a=f*1.0472+(i<6?0.:.5236),k=i<6?.8:.28;s+=texture2D(src,u+vec2(cos(a),sin(a))*e*r).rgb*k;w+=k;}s0=s/w;}
 if(nit>0.){vec2 e=vec2(1.,asp)*.0011;vec3 md=(texture2D(src,u+vec2(e.x,0.)).rgb+texture2D(src,u-vec2(e.x,0.)).rgb+texture2D(src,u+vec2(0.,e.y)).rgb+texture2D(src,u-vec2(0.,e.y)).rgb)*.25;s0=clamp(s0+(s0-md)*nit,0.,1.);}
 vec3 c=lin(s0),bl=lin(texture2D(largo,u).rgb),bf=lin(texture2D(fino,u).rgb);
 // haze: difusão larga, como filtro de névoa na lente
 c=mix(c,bl,haze*.34)+bl*haze*.16;
 // halation: sangra vermelho em volta das luzes, não dentro delas
 c+=vec3(1.,.22,.05)*L(bf)*hal*1.5*(1.-smoothstep(.35,.95,L(c)));
 c*=pow(2.,luzEv);c*=vec3(1.+temp*.22,1.+temp*.02,1.-temp*.24);
 // ombro suave: altas não estouram
 vec3 x=pow(max(c,0.),vec3(1./2.2));
 x=mix(x,.8+.2*(1.-exp(-(x-.8)/.2)),step(.8,x)*min(1.,haze+hal+abs(luzEv)+abs(temp)));
 vec3 g=x;
 float az=max(0.,g.b-g.r);g.g+=teal*az*.22;g.b-=teal*az*.2;
 float vd=max(0.,g.g-max(g.r,g.b));g.r+=oliva*vd*.6;g.g-=oliva*vd*.22;
 float l=L(g);float cr=max(g.r,max(g.g,g.b))-min(g.r,min(g.g,g.b));float fri=smoothstep(-.05,.2,g.b-g.r)+smoothstep(.0,.2,g.g-g.r);
 g=mix(g,mix(vec3(l),g,.62),led*smoothstep(.3,.85,cr)*(.45+.55*min(1.,fri)));
 float qt=max(0.,g.r-max(g.g,g.b));g.r-=barro*qt*.28;g.g+=barro*qt*.06;g.b-=barro*max(0.,g.g-g.b)*.18;
 l=L(g);g=mix(vec3(l),g,sat);
 g+=sombra*(1.-l)*(1.-l)*2.+luz*l*l*1.4;
 // curva em S em volta do pivô, sem cortar as pontas
 g=clamp(g,0.,1.);
 vec3 lo=pivo*pow(g/pivo,vec3(contraste)),hi=1.-(1.-pivo)*pow((1.-g)/(1.-pivo),vec3(contraste));
 g=mix(lo,hi,step(pivo,g));
 g=preto+g*(branco-preto);
 // ceu: tira o azul e leva para verde-água pálido
 if(ceu>0.){float az2=max(0.,g.b-g.r);float ll=L(g);vec3 pal=vec3(ll)+vec3(-.36,.035,.21)*az2;g=mix(g,pal,ceu*smoothstep(.02,.22,az2));}
 // denso: cor saturada escurece em vez de brilhar, como corante de filme
 if(denso>0.){float mx=max(g.r,max(g.g,g.b)),mn=min(g.r,min(g.g,g.b)),s=(mx-mn)/max(mx,.04);g*=1.-denso*.34*s*s;}
 // ambar: sombra neutra e fria; o amarelo cresce com a luz e alivia no branco
 if(ambar>0.){float q1=L(g);float k=smoothstep(.1,.62,q1)*(1.-.42*smoothstep(.78,1.,q1));g*=mix(vec3(1.),vec3(1.055,.975,.8),k*ambar);g+=vec3(-.012,.003,.008)*ambar*(1.-smoothstep(0.,.32,q1))*smoothstep(0.,.05,q1);}
 if(lutN>0.)g=cubo(x);
 x=mix(x,g,forca);
 vec2 q=(t-.5)*1.42;x*=1.-vin*.75*smoothstep(.25,1.15,dot(q,q));
 // grão de filme: duas leituras da textura em ângulos diferentes, para não repetir desenho
 if(grao>0.){vec2 gp=v*px/max(px.x,px.y)*gN/512.;
  vec4 g1=texture2D(tGrao,gp+sem)-.5,g2=texture2D(tGrao,vec2(gp.x*.61-gp.y*.79,gp.x*.79+gp.y*.61)+sem.yx+.37)-.5;vec4 gr=(g1+g2)*4.42;
  float a=pow(clamp(L(x),0.,1.),.85);vec3 cor=vec3(gr.a)*.95+gr.rgb*vec3(.15,.12,.2)*step(.01,sat);
  x+=cor*grao*(.12+3.1*a*(1.-a))*.115;}
 gl_FragColor=vec4(clamp(x,0.,1.),1.);}`;

// textura de grão: ruído gaussiano com leve aglomeração, sem emenda. RGB: camadas de cor; A: comum às três
let grao512 = null;
function texturaGrao() {
  if (grao512) return grao512;
  const N = 512, K = [-2,-1,0,1,2].map(i => Math.exp(-i * i / 1.5)), d = grao512 = new Uint8Array(N * N * 4); let a = new Float32Array(N * N), b = new Float32Array(N * N);
  for (let c = 0; c < 4; c++) {
    for (let i = 0; i < a.length; i++) a[i] = Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.2831853 * Math.random());
    for (const eixo of [0, 1]) {
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let s = 0; for (let k = -2; k <= 2; k++) s += K[k + 2] * (eixo ? a[(y + k & 511) * N + x] : a[y * N + (x + k & 511)]); b[y * N + x] = s; }
      [a, b] = [b, a];
    }
    let v = 0; for (const x of a) v += x * x; v = .16 / Math.sqrt(v / a.length);
    for (let i = 0; i < a.length; i++) d[i * 4 + c] = Math.max(0, Math.min(255, 127.5 + a[i] * v * 255));
  }
  return d;
}

class Motor {
  constructor() {
    this.cv = document.createElement('canvas');
    this.fonte = null;
    this.cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.morto = true; });
    this.cv.addEventListener('webglcontextrestored', () => { this.iniciar(); if (this.fonte) this.subir(); this.aoVoltar?.(); });
    this.iniciar();
  }
  iniciar() {
    const gl = this.gl = this.cv.getContext('webgl', { alpha:false, antialias:false, preserveDrawingBuffer:true });
    if (!gl) throw new Error('sem webgl');
    this.morto = false;
    this.max = Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE));
    const prog = fs => {
      const p = gl.createProgram();
      for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) {
        const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o);
        if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
        gl.attachShader(p, o);
      }
      gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
      return { p, u };
    };
    this.pBlur = prog(FS_BLUR); this.pCor = prog(FS);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.tGrao = this.tex(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 512, 512, 0, gl.RGBA, gl.UNSIGNED_BYTE, texturaGrao());
    gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT); this.sem = [.2, .6];
    this.tSrc = this.tex(); this.tBase = this.tex(); this.alvos = null; this.luts = new Map();
  }
  tex(w, h) {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    if (w) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    return t;
  }
  carregar(img) {
    const W = img.naturalWidth || img.width, H = img.naturalHeight || img.height;
    const e = Math.min(1, this.max / Math.max(W, H), Math.sqrt(16e6 / (W * H)));
    const c = document.createElement('canvas'); c.width = Math.round(W * e); c.height = Math.round(H * e);
    const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height);
    if (this.fonte) this.fonte.width = this.fonte.height = 0;
    this.fonte = c; this.w = c.width; this.h = c.height; this.sem = [Math.random(), Math.random()]; this.subir();
  }
  subir() {
    const gl = this.gl;
    // base reduzida em passos, pra o desfoque não cintilar
    let m = this.fonte;
    const alvo = 420 / Math.max(this.w, this.h), bw = Math.max(1, Math.round(this.w * alvo)), bh = Math.max(1, Math.round(this.h * alvo));
    while (m.width > bw * 2) { const c = document.createElement('canvas'); c.width = m.width >> 1; c.height = Math.max(1, m.height >> 1); c.getContext('2d').drawImage(m, 0, 0, c.width, c.height); m = c; }
    this.desfocar(m, bw, bh);
  }
  // sobe foto e base e calcula os dois desfoques; reaproveita as texturas quando o tamanho não muda
  desfocar(m, bw, bh) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    const poe = (t, c) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); };
    poe(this.tSrc, this.fonte); poe(this.tBase, m);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    if (!this.alvos || this.bw !== bw || this.bh !== bh) {
      this.alvos?.forEach(a => { gl.deleteTexture(a.t); gl.deleteFramebuffer(a.f); });
      this.alvos = [0,1,2].map(() => { const t = this.tex(bw, bh), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f }; });
      this.bw = bw; this.bh = bh;
    }
    gl.useProgram(this.pBlur.p); gl.viewport(0, 0, bw, bh); gl.uniform1i(this.pBlur.u.t, 0);
    const passa = (de, para, dx, dy, corte) => { gl.bindFramebuffer(gl.FRAMEBUFFER, para.f); gl.bindTexture(gl.TEXTURE_2D, de); gl.uniform2f(this.pBlur.u.d, dx / bw, dy / bh); gl.uniform1f(this.pBlur.u.corte, corte); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    // passos proporcionais: o mesmo desfoque na foto e no visor, que usa base menor
    const [tmp, fino, largo] = this.alvos, k = Math.max(bw, bh) / 420;
    passa(this.tBase, tmp, .55 * k, 0, .72); passa(tmp.t, fino, 0, .55 * k, 0);
    passa(this.tBase, tmp, 2.6 * k, 0, 0); passa(tmp.t, largo, 0, 2.6 * k, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  // quadro ao vivo da câmera
  quadro(v, espelho) {
    const W = v.videoWidth, H = v.videoHeight; if (!W || this.morto) return false;
    const e = Math.min(1, 1280 / Math.max(W, H)), w = Math.round(W * e), h = Math.round(H * e), b = 280 / Math.max(w, h), bw = Math.round(w * b), bh = Math.round(h * b);
    const c = this.vc ??= document.createElement('canvas'), p = this.vb ??= document.createElement('canvas');
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; p.width = bw; p.height = bh; }
    const x = c.getContext('2d'); x.setTransform(espelho ? -1 : 1, 0, 0, 1, espelho ? w : 0, 0); x.drawImage(v, 0, 0, w, h);
    p.getContext('2d').drawImage(c, 0, 0, bw, bh);
    this.fonte = c; this.w = w; this.h = h; this.sem = [Math.random(), Math.random()]; this.desfocar(p, bw, bh); return true;
  }
  texLut(l) {
    if (!this.luts.has(l.id)) {
      const gl = this.gl, n = l.lut.n, t = this.tex(); this.luts.set(l.id, t);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, n * n, n, 0, gl.RGB, gl.UNSIGNED_BYTE, l.lut.d);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    }
    return this.luts.get(l.id);
  }
  desenhar(look, aj, rect, w, h) {
    const gl = this.gl, u = this.pCor.u;
    if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; }
    gl.viewport(0, 0, w, h); gl.useProgram(this.pCor.p);
    [this.tSrc, this.alvos[1].t, this.alvos[2].t].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); });
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, look.lut ? this.texLut(look) : this.tSrc);
    gl.uniform1i(u.lut, 3); gl.uniform1f(u.lutN, look.lut ? look.lut.n : 0);
    gl.uniform1f(u.nit, (look.nit || 0) * aj.forca / 100); gl.uniform1f(u.asp, this.w / this.h);
    gl.uniform1i(u.src, 0); gl.uniform1i(u.fino, 1); gl.uniform1i(u.largo, 2);
    gl.uniform4f(u.rect, ...rect); gl.uniform2f(u.px, w, h);
    for (const k of ['contraste','pivo','preto','branco','sat','teal','oliva']) gl.uniform1f(u[k], look[k]);
    gl.uniform3f(u.sombra, ...look.sombra); gl.uniform3f(u.luz, ...look.luz);
    gl.uniform1f(u.forca, aj.forca / 100); gl.uniform1f(u.luzEv, aj.luz / 60 + (look.ev || 0) * aj.forca / 100); gl.uniform1f(u.temp, aj.temp / 100);
    const f = FILMES.find(x => x.id === aj.filme) || FILMES[0];
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, this.tGrao); gl.uniform1i(u.tGrao, 4);
    for (const k of ['ambar','denso','ceu']) gl.uniform1f(u[k], look[k] || 0); gl.uniform1f(u.led, look.led || 0); gl.uniform1f(u.barro, look.barro || 0);
    gl.uniform1f(u.suave, f.suave); gl.uniform1f(u.gN, f.mm * 225 * (aj.zoom || 1)); gl.uniform2f(u.sem, ...this.sem); gl.uniform1f(u.grao, f.amp * aj.grao / 50);
    for (const k of ['haze','hal','vin']) gl.uniform1f(u[k], aj[k] / 100);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return this.cv;
  }
}

// lê um .cube 3D e devolve { n, d } em 8 bits, no formato de fatias
function lerCube(txt) {
  let n = 0, min = [0,0,0], max = [1,1,1]; const v = [];
  for (const l of txt.split(/\r\n|\r|\n/)) {
    const p = l.trim().split(/\s+/);
    if (p[0] === 'LUT_3D_SIZE') n = +p[1];
    else if (p[0] === 'DOMAIN_MIN') min = p.slice(1, 4).map(Number);
    else if (p[0] === 'DOMAIN_MAX') max = p.slice(1, 4).map(Number);
    else if (/^[-+.\d]/.test(p[0]) && p.length >= 3) v.push(+p[0], +p[1], +p[2]);
  }
  if (!(n >= 2 && n <= 64) || v.length !== n * n * n * 3 || v.some(Number.isNaN) || min.some(x => x !== 0) || max.some(x => x !== 1)) throw new Error('cube');
  const d = new Uint8Array(n * n * n * 3);
  for (let b = 0, i = 0; b < n; b++) for (let g = 0; g < n; g++) for (let r = 0; r < n; r++)
    for (let c = 0; c < 3; c++) d[(g * n * n + b * n + r) * 3 + c] = Math.round(Math.min(1, Math.max(0, v[i++])) * 255);
  return { n, d };
}
