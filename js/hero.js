/* Hero: a car writes "Glide" across a night city, then scrolling climbs through cloud to a dawn causeway. */
(() => {
  document.documentElement.classList.add('js');
  const $ = id => document.getElementById(id);
  const hero = $('hero'), pin = $('pin'), cv = $('city'), g = cv.getContext('2d'), sky = $('sky');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  /* ---------- the word, as one drivable road ---------- */
  const WORD = 'M-1700 330 L-260 330 C-120 330 -40 250 30 160 C70 105 130 40 185 52 C225 62 215 112 180 108 C120 100 62 150 62 222 C62 285 110 312 155 292 C195 274 214 236 216 196 C220 250 214 330 188 372 C160 412 104 404 108 362 C114 316 210 306 268 262 C322 218 356 130 346 78 C338 42 308 48 300 92 C288 160 284 300 326 302 C362 302 382 250 396 190 C388 240 382 302 418 302 C446 302 458 282 474 256 C490 214 520 186 556 190 C580 193 590 206 594 216 C584 190 540 182 512 208 C480 240 484 302 526 302 C566 300 590 230 606 150 C614 108 618 76 620 48 C614 120 594 302 640 302 C684 302 748 262 754 222 C756 186 706 180 692 226 C678 276 706 306 752 302 C830 294 900 236 1160 200 C1450 160 1900 190 2600 190';
  const DOT = [408, 122];
  const probe = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  probe.setAttribute('d', WORD);
  const N = 2300, len = probe.getTotalLength();
  const raw = Array.from({ length: N }, (_, i) => { const p = probe.getPointAtLength(len * i / (N - 1)); return [p.x, p.y]; });
  // Slow for corners, as a chauffeur would
  const cost = raw.map((p, i) => {
    const a = raw[Math.max(0, i - 7)], b = raw[Math.min(N - 1, i + 7)];
    const t1 = Math.atan2(p[1] - a[1], p[0] - a[0]), t2 = Math.atan2(b[1] - p[1], b[0] - p[0]);
    return 1 + 1.5 * Math.min(1, Math.abs(Math.atan2(Math.sin(t2 - t1), Math.cos(t2 - t1))));
  });
  const cum = []; cost.reduce((s, c, i) => (cum[i] = s + c), 0);
  let i0 = 0, i1 = N - 1; // the stretch of road that is on screen
  const indexAt = u => { const want = cum[i0] + u * (cum[i1] - cum[i0]); let a = i0, b = i1; while (a < b) { const m = (a + b) >> 1; cum[m] < want ? a = m + 1 : b = m; } return a; };

  let W, H, vh, dpr, S, pts, strands, blds, ground, lanes, traffic, dot;
  let start = 0, prog = 0, p = 0, visible = true;
  const mouse = { x: 0, y: 0, tx: 0, ty: 0, px: -999, py: -999 };
  const DUR = 5200;

  function layout() {
    W = pin.clientWidth; H = pin.offsetHeight; vh = innerHeight; dpr = Math.min(devicePixelRatio || 1, 1.6);
    cv.width = W * dpr; cv.height = H * dpr;
    pin.style.setProperty('--pinTop', Math.min(0, vh - H) + 'px');
    hero.style.height = reduce ? '' : H + vh * 2.3 + 'px';
    const sp = $('wordSpace'), top = sp.offsetTop, room = sp.offsetHeight;
    S = Math.min(W * .9 / 800, (room - 34) / 365);
    const ox = W / 2 - 408 * S, oy = top + room / 2 - 8 - 222 * S;
    pts = raw.map(q => [q[0] * S + ox, q[1] * S + oy]);
    i0 = Math.max(0, pts.findIndex(q => q[0] > -70)); i1 = pts.findIndex(q => q[0] > W + 90); if (i1 < 0) i1 = N - 1;
    dot = [DOT[0] * S + ox, DOT[1] * S + oy];
    const nor = pts.map((q, i) => { const a = pts[Math.max(0, i - 4)], b = pts[Math.min(N - 1, i + 4)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / d, (b[0] - a[0]) / d]; });
    // Long exposure: many thin strands instead of a single stroke
    strands = [[-7, '#e23a1e', 2], [-5, '#ff5a2a', 1.3], [-2.4, '#ff8f2e', 2.2], [0, '#ffd08a', 2.6], [2.2, '#fff0d2', 1.7], [4.6, '#ffb347', 1.5], [6.6, '#ff8226', 1.1]].map(([o, col, w], k) => ({
      col, w: w * clamp(S, .55, 1.5),
      pts: pts.map((q, i) => { const off = (o + Math.sin(i * .021 + k * 1.9) * 1.7) * S * .95; return [q[0] + nor[i][0] * off, q[1] + nor[i][1] * off]; })
    }));
    seed = 7; buildCity(); drawGround();
  }

  function nearest(x, y) {
    let best = 1e9, at = 0;
    for (let i = 0; i < N; i += 6) { const d = Math.hypot(pts[i][0] - x, pts[i][1] - y); if (d < best) { best = d; at = i; } }
    return [Math.min(best, Math.hypot(dot[0] - x, dot[1] - y) + 6), at];
  }

  const ANG = -.21, ca = Math.cos(ANG), sa = Math.sin(ANG);
  const rot = (x, y) => [W / 2 + x * ca - y * sa, H * .4 + x * sa + y * ca];
  function buildCity() {
    const cell = W < 700 ? 46 : 66, street = cell * .24, R = Math.ceil(Math.hypot(W, H) / cell / 1.7) + 1;
    blds = []; lanes = [];
    const put = (x, y, w, h) => {
      const c = rot(x + w / 2, y + h / 2);
      if (c[0] < -90 || c[0] > W + 90 || c[1] < -90 || c[1] > H + 60) return;
      const [d, at] = nearest(c[0], c[1]), clear = d - Math.max(w, h) * .72;
      if (clear < 15 * S) return;
      const tall = rnd();
      blds.push({
        q: [rot(x, y), rot(x + w, y), rot(x + w, y + h), rot(x, y + h)], c, d, at,
        h: (.035 + (tall > .86 ? .24 : tall * .13)) * clamp(clear / (70 * S), .3, 1), lum: rnd(), tone: rnd(), lit: 0
      });
    };
    for (let i = -R; i <= R; i++) {
      lanes.push({ v: true, o: i * cell - street / 2 }, { v: false, o: i * cell - street / 2 });
      for (let j = -R; j <= R; j++) {
        const x = i * cell, y = j * cell, s = cell - street, k = rnd();
        if (k < .1) continue;
        if (k < .4) { put(x, y, s, s); }
        else if (k < .62) { put(x, y, s * .46, s); put(x + s * .54, y, s * .46, s); }
        else if (k < .82) { put(x, y, s, s * .46); put(x, y + s * .54, s, s * .46); }
        else for (const a of [0, .54]) for (const b of [0, .54]) put(x + a * s, y + b * s, s * .46, s * .46);
      }
    }
    traffic = Array.from({ length: W < 700 ? 34 : 80 }, () => ({ l: lanes[(rnd() * lanes.length) | 0], s: rnd() * 2 - 1, v: (.012 + rnd() * .025) * (rnd() < .5 ? -1 : 1) }));
  }

  function drawGround() {
    ground = document.createElement('canvas'); ground.width = cv.width; ground.height = cv.height;
    const c = ground.getContext('2d'); c.scale(dpr, dpr);
    c.fillStyle = '#0c0e13'; c.fillRect(0, 0, W, H);
    const L = Math.hypot(W, H);
    for (const l of lanes) {
      const a = l.v ? rot(l.o, -L) : rot(-L, l.o), b = l.v ? rot(l.o, L) : rot(L, l.o);
      c.strokeStyle = '#171a22'; c.lineWidth = W < 700 ? 8 : 12; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke();
      c.strokeStyle = 'rgba(255,190,110,.34)'; c.lineWidth = 1.5; c.setLineDash([1.5, 20]); c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); c.setLineDash([]);
    }
    const path = new Path2D(); pts.forEach((q, i) => i ? path.lineTo(...q) : path.moveTo(...q));
    c.lineJoin = c.lineCap = 'round';
    c.strokeStyle = '#0c0e13'; c.lineWidth = 52 * S; c.stroke(path);
    c.strokeStyle = '#1b1e27'; c.lineWidth = 27 * S; c.stroke(path);
    c.strokeStyle = 'rgba(243,236,224,.17)'; c.lineWidth = 1; c.setLineDash([7 * S, 10 * S]); c.stroke(path); c.setLineDash([]);
    c.fillStyle = '#1b1e27'; c.beginPath(); c.arc(dot[0], dot[1], 17 * S, 0, 7); c.fill();
  }

  function strokeTo(list, a, b) {
    g.beginPath(); g.moveTo(list[a][0], list[a][1]);
    for (let i = a + 1; i <= b; i++) g.lineTo(list[i][0], list[i][1]);
    g.stroke();
  }

  function drawCity(now) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.drawImage(ground, 0, 0, W, H);
    mouse.x += (mouse.tx - mouse.x) * .06; mouse.y += (mouse.ty - mouse.y) * .06;
    const vx = W / 2 - mouse.x * W * .32, vy = H * .4 - mouse.y * H * .32, lift = 1 + p * 3.2;
    const head = indexAt(prog), time = now / 1000, L = Math.hypot(W, H) / 1.6;

    g.lineCap = 'round';
    for (const t of traffic) {
      if (!reduce) { t.s += t.v * .016; if (t.s > 1) t.s = -1; if (t.s < -1) t.s = 1; }
      const along = t.s * L, a = t.l.v ? rot(t.l.o + Math.sign(t.v) * 2.5, along) : rot(along, t.l.o + Math.sign(t.v) * 2.5);
      const e = along - Math.sign(t.v) * 9, b = t.l.v ? rot(t.l.o + Math.sign(t.v) * 2.5, e) : rot(e, t.l.o + Math.sign(t.v) * 2.5);
      g.strokeStyle = t.v > 0 ? 'rgba(255,232,196,.75)' : 'rgba(255,72,40,.75)'; g.lineWidth = 1.7;
      g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke();
    }

    blds.sort((a, b) => ((b.c[0] - vx) ** 2 + (b.c[1] - vy) ** 2) - ((a.c[0] - vx) ** 2 + (a.c[1] - vy) ** 2));
    for (const b of blds) {
      const near = b.at <= head ? clamp(1 - (b.d - 22 * S) / (105 * S)) : 0;
      b.lit += (near * near - b.lit) * (reduce ? 1 : .07);
      const h = b.h * lift, top = b.q.map(q => [q[0] + (q[0] - vx) * h, q[1] + (q[1] - vy) * h]);
      const cur = clamp(1 - Math.hypot(b.c[0] - mouse.px, b.c[1] - mouse.py) / 190);
      for (let i = 0; i < 4; i++) {
        const q = b.q[i], r = b.q[(i + 1) % 4], tq = top[i], tr = top[(i + 1) % 4];
        const nx = r[1] - q[1], ny = -(r[0] - q[0]);
        if (nx * (q[0] - vx) + ny * (q[1] - vy) > 0) continue; // faces away from the camera
        const shade = 17 + (i % 2) * 7, a = b.lit;
        g.fillStyle = `rgb(${shade + a * 120},${shade + 3 + a * 58},${shade + 10 + a * 8})`;
        g.beginPath(); g.moveTo(...q); g.lineTo(...r); g.lineTo(...tr); g.lineTo(...tq); g.fill();
        if (b.h > .05) {
          const rows = b.h > .16 ? 5 : 2;
          g.strokeStyle = `rgba(255,${(196 + b.tone * 40) | 0},${(120 + b.tone * 90) | 0},${.16 + b.lum * .34 + cur * .5})`;
          g.lineWidth = 1.2; g.lineCap = 'butt'; g.setLineDash([2, 3 + b.lum * 6]);
          g.beginPath();
          for (let k = 1; k <= rows; k++) { const f = k / (rows + 1); g.moveTo(q[0] + (tq[0] - q[0]) * f, q[1] + (tq[1] - q[1]) * f); g.lineTo(r[0] + (tr[0] - r[0]) * f, r[1] + (tr[1] - r[1]) * f); }
          g.stroke(); g.setLineDash([]);
        }
      }
      const v = 24 + b.tone * 13;
      g.fillStyle = `rgb(${v + b.lit * 50 + cur * 16},${v + 3 + b.lit * 24 + cur * 13},${v + 11 + cur * 10})`;
      g.beginPath(); top.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.closePath(); g.fill();
      g.strokeStyle = `rgba(${150 + b.lit * 105},${155 + b.lit * 20},${175 - b.lit * 95},${.13 + b.lit * .5 + cur * .3})`; g.lineWidth = .8; g.stroke();
      if (b.h > .2) { g.fillStyle = `rgba(255,60,40,${.35 + .6 * (Math.sin(time * 2 + b.lum * 9) > .4)})`; g.beginPath(); g.arc(top[0][0], top[0][1], 1.6, 0, 7); g.fill(); }
    }

    // The trail
    g.globalCompositeOperation = 'lighter'; g.lineCap = g.lineJoin = 'round';
    if (head > i0 + 1) {
      for (const [w, col] of [[74, 'rgba(255,110,30,.05)'], [40, 'rgba(255,120,35,.09)'], [21, 'rgba(255,140,50,.16)']]) { g.strokeStyle = col; g.lineWidth = w * S; strokeTo(pts, i0, head); }
      for (const s of strands) { g.strokeStyle = s.col; g.lineWidth = s.w; strokeTo(s.pts, i0, head); }
      if (!reduce) for (let k = 0; k < 4; k++) { // traffic keeps flowing along the finished word
        const at = i0 + ((time * .07 + k / 4) % 1) * (i1 - i0) | 0; if (at > head) continue;
        const s = strands[k % 2 ? 1 : 4]; g.strokeStyle = k % 2 ? '#ff6a3a' : '#fff6e4'; g.lineWidth = s.w * 2.4; strokeTo(s.pts, Math.max(i0, at - 26), at);
      }
      const on = smooth(indexNear(DOT), indexNear(DOT) + 60, head);
      if (on) {
        const r = 52 * S, gr = g.createRadialGradient(dot[0], dot[1], 0, dot[0], dot[1], r);
        gr.addColorStop(0, `rgba(255,190,100,${.5 * on})`); gr.addColorStop(1, 'rgba(255,120,30,0)'); g.fillStyle = gr; g.fillRect(dot[0] - r, dot[1] - r, 2 * r, 2 * r);
        strands.forEach((s, k) => { g.strokeStyle = s.col; g.lineWidth = s.w; g.beginPath(); g.arc(dot[0], dot[1], (5 + k * 1.5) * S, -1.6, -1.6 + 6.29 * on); g.stroke(); });
      }
    }
    if (head < i1 - 1) drawCar(head);
  }
  const memo = {}; function indexNear(d) { if (memo.i) return memo.i; let b = 1e9; raw.forEach((q, i) => { const e = Math.hypot(q[0] - 396, q[1] - 192); if (e < b) { b = e; memo.i = i; } }); return memo.i; }

  function drawCar(i) {
    const a = pts[Math.max(0, i - 9)], b = pts[Math.min(N - 1, i + 9)], q = pts[i], L = clamp(44 * S, 24, 60);
    g.save(); g.translate(q[0], q[1]); g.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); g.scale(L / 44, L / 44);
    for (const y of [-6, 6]) {
      const gr = g.createRadialGradient(20, y, 0, 20, y, 135); gr.addColorStop(0, 'rgba(255,240,205,.6)'); gr.addColorStop(1, 'rgba(255,220,160,0)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(20, y); g.lineTo(150, y - 34 + y * 1.5); g.lineTo(150, y + 34 + y * 1.5); g.fill();
    }
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#e9e1d3'; g.beginPath(); g.roundRect(-22, -9.500, 44, 19, [6, 8, 8, 6]); g.fill();
    g.fillStyle = '#12141a'; g.beginPath(); g.roundRect(-14, -7.500, 23, 15, 5); g.fill();
    g.fillStyle = '#cfc6b6'; g.beginPath(); g.roundRect(-9, -6.500, 12, 13, 3); g.fill();
    g.fillStyle = '#fffbe8'; g.fillRect(19, -8, 3, 4); g.fillRect(19, 4, 3, 4);
    g.fillStyle = '#ff3a1c'; g.fillRect(-22, -8, 2.5, 5); g.fillRect(-22, 3, 2.5, 5);
    g.restore();
  }

  /* ---------- cloud and dawn, in one shader ---------- */
  const FRAG = `precision highp float;
uniform vec2 r;uniform float p,t,vh;
float h1(vec2 v){v=fract(v*vec2(123.34,345.45));v+=dot(v,v+34.345);return fract(v.x*v.y);}
vec2 h2(vec2 v){float n=h1(v);return vec2(n,h1(v+n+7.1));}
float vn(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 x){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(x);x=x*2.03+17.7;a*=.5;}return s;}
float wo(vec2 x){vec2 i=floor(x),f=fract(x);float d=1.;for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++){vec2 o=vec2(float(a),float(b));vec2 e=o+h2(i+o)-f;d=min(d,dot(e,e));}return 1.-sqrt(d);}
float den(vec2 q){q+=.16*vec2(fbm(q*2.1),fbm(q*2.1+9.));return .44*wo(q*1.5)+.27*wo(q*3.6+4.)+.17*wo(q*8.3+2.)+.36*fbm(q*1.1+3.);}
float fine(vec2 q){return .10*wo(q*17.)+.09*fbm(q*22.);}
float tanh2(float x){return x/(1.+abs(x))*1.25;}
void main(){
 vec2 uv=vec2((gl_FragCoord.x-.5*r.x)/vh,gl_FragCoord.y/vh);
 float y=uv.y,x=uv.x;
 float hz=mix(.12,.40,smoothstep(.36,.72,p));
 vec3 zen=vec3(.17,.22,.30),mid=vec3(.47,.45,.50),warm=vec3(.98,.68,.44);
 float s=clamp((y-hz)/.75,0.,1.);
 vec3 c=mix(warm,mid,smoothstep(0.,.22,s));c=mix(c,zen,smoothstep(.12,1.,s));
 c+=vec3(.42,.2,.05)*exp(-length(vec2(x*.7,(y-hz)*2.4))*4.5);
 c=mix(c,c*.86+.07,fbm(vec2(x*1.4+t*.01,s*9.))*smoothstep(0.,.1,s)*.6);
 float d=hz-y;
 if(d>0.){
  float z=.09/max(d,.0015);float roll=t*1.1+p*14.;
  float w=vn(vec2(x*z*26.,z*30.+t*.6))*.6+vn(vec2(x*z*60.+t,z*70.))*.4;
  vec3 sea=mix(vec3(.80,.56,.42),vec3(.10,.14,.19),smoothstep(0.,.26,d));
  sea*=.74+.52*w;sea+=vec3(.5,.26,.1)*exp(-abs(x)*2.6)*exp(-d*7.)*w;
  float rx=x/(d*1.9+.0025),ar=abs(rx);
  vec3 road=mix(vec3(.36,.29,.27),vec3(.075,.082,.10),smoothstep(0.,.13,d));
  road*=.93+.14*vn(vec2(rx*90.,z*160.+roll*20.));
  road+=vec3(.55,.27,.12)*exp(-ar*3.2)*exp(-d*9.)*.7;
  float dash=step(.55,fract(z*2.6+roll))*smoothstep(.016,.009,abs(ar-.36));
  float edge=smoothstep(.014,.006,abs(ar-.9));
  road=mix(road,vec3(.93,.86,.75),(dash*.75+edge*.7)*smoothstep(.004,.05,d));
  float wall=smoothstep(.985,.995,ar)*(1.-smoothstep(1.06,1.07,ar));
  c=mix(sea,road,1.-smoothstep(.995,1.005,ar));c=mix(c,vec3(.42,.36,.35)*(.5+d),wall);
 }
 float a=smoothstep(.15,.26,p);c*=a;
 // Banks of cumulus, nearest first, each lit along its crest
 vec3 cc=vec3(0.);float ca=0.;
 for(int j=0;j<6;j++){
  if(ca>.985)break;
  float k=5.-float(j);
  float U=-.16+(p-.02)*5.3-k*.29;
  float m=min(U-y,(y-U+.80)*1.3);
  if(m<-.42)continue;
  float sc=1.25+.13*k;
  vec2 q=vec2(x*sc+k*7.3+t*(.008+.004*k),(y-U)*sc*1.15+k*3.7);
  float n=den(q),fi=fine(q);
  float e=n+fi-.98+clamp(m*1.5,-1.,.9);
  float al=smoothstep(0.,.05,e);
  if(al<=0.)continue;
  float rel=(n-den(q+vec2(.055,.105)))*2.3+(fi-.095)*1.5;
  float li=.66-smoothstep(0.,1.25,e)*.46+rel;li=.5+.5*tanh2((li-.5)*1.7);
  float day=smoothstep(.08,.45,p);
  vec3 lo=mix(vec3(.10,.12,.17),vec3(.27,.32,.41),day),mi=mix(vec3(.36,.30,.33),vec3(.52,.53,.60),day),hi=mix(vec3(.90,.64,.48),vec3(.93,.80,.74),day);
  vec3 cl=mix(mix(lo,mi,smoothstep(.05,.55,li)),hi,smoothstep(.42,1.05,li));
  cl=mix(cl,mix(vec3(.13,.15,.20),vec3(.45,.47,.55),day),(5.-k)*.06);
  cc+=(1.-ca)*al*cl;ca+=(1.-ca)*al;
 }
 c=cc+(1.-ca)*c;a=ca+(1.-ca)*a;
 float fade=1.-smoothstep(.93,1.,p);c=mix(vec3(.043,.047,.059)*a,c,fade);
 c+=(h1(gl_FragCoord.xy+t)-.5)*.018*a;
 gl_FragColor=vec4(c,a);
}`;
  let gl, U = {};
  function initSky() {
    gl = sky.getContext('webgl', { premultipliedAlpha: true, antialias: false });
    if (!gl) return;
    const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(s)); return null; } return s; };
    const v = make(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'), f = make(gl.FRAGMENT_SHADER, FRAG);
    if (!v || !f) { gl = null; return; }
    const pr = gl.createProgram(); gl.attachShader(pr, v); gl.attachShader(pr, f); gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0);
    for (const n of ['r', 'p', 't', 'vh']) U[n] = gl.getUniformLocation(pr, n);
  }
  function drawSky(now) {
    const q = Math.min(1, 900 / W) * (W < 700 ? 1.1 : 1), w = Math.round(W * q), h = Math.round(H * q);
    if (sky.width !== w || sky.height !== h) { sky.width = w; sky.height = h; gl.viewport(0, 0, w, h); }
    gl.uniform2f(U.r, w, h); gl.uniform1f(U.p, p); gl.uniform1f(U.t, now / 1000 % 900); gl.uniform1f(U.vh, vh * q);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /* ---------- scroll choreography ---------- */
  const line = $('dawnLine'), content = $('heroContent'), dawn = $('dawn'), rear = $('rear');
  const text = line.textContent; line.textContent = ''; line.setAttribute('aria-label', text);
  const letters = [];
  text.split(' ').forEach((word, i, all) => {
    const w = document.createElement('b'); w.style.cssText = 'font-weight:inherit;white-space:nowrap'; w.setAttribute('aria-hidden', 'true');
    for (const ch of word) { const s = document.createElement('span'); s.textContent = ch; w.append(s); letters.push(s); }
    line.append(w, i < all.length - 1 ? ' ' : '');
  });
  function onScroll() {
    const travel = hero.offsetHeight - H, from = Math.max(0, H - vh);
    p = reduce || travel <= 0 ? 0 : clamp((scrollY - from) / travel);
    const out = smooth(.05, .2, p);
    content.style.opacity = 1 - out; content.style.transform = out ? `translateY(${-out * 70}px)` : '';
    content.inert = out > .9; content.style.visibility = out >= 1 ? 'hidden' : '';
    sky.style.visibility = p > .004 ? 'visible' : 'hidden';
    const s = smooth(.42, .7, p), gone = smooth(.93, .99, p);
    dawn.style.visibility = s > 0 ? 'visible' : 'hidden'; dawn.style.opacity = 1 - gone;
    rear.style.setProperty('--cy', (1 - s) * vh * .62 + 'px');
    const n = clamp((p - .66) / .13) * letters.length; letters.forEach((l, i) => l.classList.toggle('in', i < n));
  }

  let tick = 0;
  function frame(now) {
    tick = 0; if (!visible) return;
    if (!start) start = now;
    if (prog < 1) { const u = clamp((now - start - 250) / DUR); prog = u < .12 ? u * u / .24 : u > .88 ? 1 - (1 - u) ** 2 / .24 : u - .06; prog = clamp(u < .12 ? prog / .88 : u > .88 ? 1 - (1 - prog) / .88 : prog / .88); }
    if (p < .3) drawCity(now);
    if (p > .004 && gl) drawSky(now);
    tick = requestAnimationFrame(frame);
  }
  const wake = () => { if (!tick && visible && !reduce) tick = requestAnimationFrame(frame); };

  initSky(); layout();
  if (reduce) { prog = 1; drawCity(0); $('replay').hidden = true; }
  onScroll(); wake();
  addEventListener('scroll', onScroll, { passive: true });
  let last = [innerWidth, innerHeight], to;
  const relayout = () => { layout(); onScroll(); if (reduce) drawCity(0); };
  addEventListener('resize', () => { // ignore the height change from a phone's collapsing address bar
    if (innerWidth === last[0] && Math.abs(innerHeight - last[1]) < 120) return;
    last = [innerWidth, innerHeight]; clearTimeout(to); to = setTimeout(relayout, 120);
  });
  document.fonts?.ready.then(relayout);
  let hh = pin.offsetHeight; new ResizeObserver(() => { if (Math.abs(pin.offsetHeight - hh) > 2) { hh = pin.offsetHeight; relayout(); } }).observe(content);
  pin.addEventListener('pointermove', e => { const b = pin.getBoundingClientRect(); mouse.px = e.clientX - b.left; mouse.py = e.clientY - b.top; mouse.tx = mouse.px / W - .5; mouse.ty = mouse.py / H - .5; });
  pin.addEventListener('pointerleave', () => { mouse.tx = mouse.ty = 0; mouse.px = mouse.py = -999; });
  $('replay').addEventListener('click', () => { start = 0; prog = 0; blds.forEach(b => b.lit = 0); wake(); });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); }).observe(hero);
})();
