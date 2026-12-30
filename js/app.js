(() => {
  const $ = id => document.getElementById(id), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const { cars, svg } = GlideCars;
  const aed = n => 'AED ' + n.toLocaleString('en-US');
  const opt = (v, t) => new Option(t, v);

  /* ---------- sample places and fares ---------- */
  const CITY = { 'Abu Dhabi': [24.45, 54.38], Dubai: [25.2, 55.27], Sharjah: [25.33, 55.42], Ajman: [25.42, 55.52], 'Umm Al Quwain': [25.54, 55.6], 'Ras Al Khaimah': [25.78, 55.95], Fujairah: [25.13, 56.33], 'Al Ain': [24.21, 55.74] };
  const PORT = { 'Dubai International (DXB)': [25.253, 55.365], 'Al Maktoum (DWC)': [24.896, 55.161], 'Zayed International (AUH)': [24.443, 54.651], 'Sharjah (SHJ)': [25.329, 55.517] };
  const AREA = { 'Downtown Dubai': [25.195, 55.274], 'Dubai Marina': [25.08, 55.14], 'Palm Jumeirah': [25.112, 55.139], 'Business Bay': [25.185, 55.265], 'Abu Dhabi Corniche': [24.47, 54.34], 'Yas Island': [24.49, 54.6], 'Sharjah city': [25.33, 55.42], 'Ras Al Khaimah city': [25.78, 55.95] };
  const km = (a, b) => { const r = Math.PI / 180, x = (b[1] - a[1]) * r * Math.cos((a[0] + b[0]) / 2 * r), y = (b[0] - a[0]) * r; return Math.max(5, Math.round(Math.hypot(x, y) * 6371 * 1.22)); };
  const r5 = n => Math.round(n / 5) * 5;
  const fareFor = {
    airport: c => r5((95 + 2.3 * km(PORT[s.port], AREA[s.area])) * c.rate),
    intercity: c => r5((110 + 2.2 * km(CITY[s.from], CITY[s.to])) * c.rate),
    hourly: c => r5(110 * s.hours * (s.hours >= 8 ? .92 : 1) * c.rate)
  };
  const s = { tab: 'airport', dir: 'from', port: Object.keys(PORT)[0], area: 'Downtown Dubai', from: 'Dubai', to: 'Abu Dhabi', city: 'Dubai', hours: 6, car: 'sedan' };
  const car = () => cars.find(c => c.id === s.car);

  /* ---------- booking ---------- */
  Object.keys(PORT).forEach(k => $('aPort').add(opt(k, k)));
  Object.keys(AREA).forEach(k => $('aArea').add(opt(k, k)));
  Object.keys(CITY).forEach(k => { $('iFrom').add(opt(k, k)); $('iTo').add(opt(k, k)); $('hCity').add(opt(k, k)); });
  for (let h = 3; h <= 12; h++) $('hHours').add(opt(h, h + ' hours'));
  cars.forEach(c => $('car').add(opt(c.id, c.name)));
  const local = d => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
  const tmr = new Date(); tmr.setDate(tmr.getDate() + 1); tmr.setHours(10, 0, 0, 0);
  $('when').value = local(tmr); $('when').min = local(new Date());

  const bind = (id, key, num) => $(id).addEventListener('change', e => {
    const old = s[key]; s[key] = num ? +e.target.value : e.target.value;
    if (s.from === s.to) { if (key === 'from') s.to = old; if (key === 'to') s.from = old; }
    render();
  });
  bind('aDir', 'dir'); bind('aPort', 'port'); bind('aArea', 'area'); bind('iFrom', 'from'); bind('iTo', 'to'); bind('hCity', 'city'); bind('hHours', 'hours', true);
  $('car').addEventListener('change', e => { s.car = e.target.value; showCar(s.car); render(); });

  const tabs = $$('.tabs [role=tab]');
  function setTab(t) {
    s.tab = t;
    tabs.forEach(b => { const on = b.dataset.tab === t; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; $('panel-' + b.dataset.tab).hidden = !on; });
    ink(); render();
  }
  function ink() { const b = tabs.find(b => b.dataset.tab === s.tab), i = document.querySelector('.tab-ink'); i.style.setProperty('--x', b.offsetLeft + 'px'); i.style.setProperty('--w', b.offsetWidth + 'px'); }
  tabs.forEach((b, i) => {
    b.addEventListener('click', () => setTab(b.dataset.tab));
    b.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const n = tabs[(i + d + 3) % 3]; setTab(n.dataset.tab); n.focus(); } });
  });
  addEventListener('resize', ink); document.fonts?.ready.then(ink);
  $$('[data-book]').forEach(b => b.addEventListener('click', () => { setTab(b.dataset.book); goBook(); }));
  function goBook() { 
    const top = Math.max(0, $('pin').offsetHeight - innerHeight), t0 = performance.now(); scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
    const wait = setInterval(() => { // the form can only take focus once it has faded back in
      const there = Math.abs(scrollY - top) < 4; if (there) tabs.find(b => b.dataset.tab === s.tab).focus({ preventScroll: true });
      if (there || performance.now() - t0 > 4000) clearInterval(wait);
    }, 80);
  }
  $$('a[href="#book"]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); goBook(); }));

  const shown = {};
  function count(el, to) { // fares roll to their new value
    const from = shown[el.id] ?? to; shown[el.id] = to;
    if (reduce || from === to) { el.textContent = aed(to); return; }
    const t0 = performance.now(), run = n => { if (shown[el.id] !== to) return; const u = Math.min(1, (n - t0) / 450); el.textContent = aed(Math.round(from + (to - from) * (1 - (1 - u) ** 3))); if (u < 1) requestAnimationFrame(run); };
    requestAnimationFrame(run); setTimeout(() => { if (shown[el.id] === to) el.textContent = aed(to); }, 520);
  }

  function render() {
    $('aAreaLabel').textContent = s.dir === 'from' ? 'Drop-off' : 'Pickup';
    $('iFrom').value = s.from; $('iTo').value = s.to; $('hHours').value = s.hours; $('car').value = s.car;
    count($('fare'), fareFor[s.tab](car()));
    renderMap(); renderDial();
  }

  /* ---------- arrivals board ---------- */
  const CH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  function flap(el, text) {
    const old = el.dataset.now || ''; if (old === text) return; el.dataset.now = text; el.setAttribute('aria-label', text);
    while (el.children.length < text.length) el.append(document.createElement('i')); while (el.children.length > text.length) el.lastChild.remove();
    [...el.children].forEach((c, i) => {
      clearInterval(c._t); const goal = text[i]; if (c.textContent === goal) return; if (reduce) { c.textContent = goal; return; }
      let n = 3 + (i % 5); c._t = setInterval(() => { c.textContent = n-- > 0 ? CH[Math.random() * CH.length | 0] : goal; c.classList.remove('flip'); void c.offsetWidth; c.classList.add('flip'); if (n < 0) clearInterval(c._t); }, 50);
    });
  }
  const clock = m => String((m / 60 | 0) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  const flPath = $('flPath'), flLen = flPath.getTotalLength(); $('flDone').style.strokeDasharray = flLen;
  let planeAt = 0, planeTo = .84, planeTick = 0;
  function movePlane() {
    planeTick = 0; planeAt += (planeTo - planeAt) * (reduce ? 1 : .09);
    const a = flPath.getPointAtLength(flLen * planeAt), b = flPath.getPointAtLength(Math.min(flLen, flLen * planeAt + 3)), a0 = flPath.getPointAtLength(Math.max(0, flLen * planeAt - 3));
    $('plane').setAttribute('transform', `translate(${a.x} ${a.y - 8}) rotate(${Math.atan2(b.y - a0.y, b.x - a0.x) * 57.3})`);
    $('flDone').style.strokeDashoffset = flLen * (1 - planeAt);
    if (Math.abs(planeTo - planeAt) > .0005) planeTick = requestAnimationFrame(movePlane);
  }
  function setDelay() {
    const d = +$('delay').value, land = 860 + d;
    $('delay').style.setProperty('--v', d / 1.8 + '%');
    const words = d ? (d >= 60 ? `${d / 60 | 0} h ${d % 60 ? d % 60 + ' min' : ''}`.trim() : d + ' min') + ' late' : 'On time';
    $('delayOut').textContent = words; $('delay').setAttribute('aria-valuetext', words);
    flap($('fLand'), clock(land)); flap($('fStatus'), d ? 'DELAYED' : 'ON TIME');
    $('mLand').textContent = clock(land); $('mChauf').textContent = clock(land + 20); $('mWait').textContent = clock(land + 60);
    planeTo = .84 - d / 180 * .68; if (!planeTick) movePlane();
  }
  $('delay').addEventListener('input', setDelay);
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); $$('.flap').forEach(f => flap(f, f.dataset.now || f.dataset.flap)); setDelay(); } }, { threshold: .4 }).observe(document.querySelector('.board'));

  $('signName').addEventListener('input', e => {
    const v = e.target.value.trim(); $('signText').textContent = v || 'Your name'; $('dlgName').value = v;
    $('signText').style.setProperty('--fs', (v.length > 14 ? 3.2 : v.length > 9 ? 4 : 5) + 'vw');
  });
  const sign = document.querySelector('.sign');
  document.querySelector('.signage').addEventListener('pointermove', e => { const b = sign.getBoundingClientRect(); sign.style.setProperty('--ry', ((e.clientX - b.left) / b.width - .5) * 18 + 'deg'); sign.style.setProperty('--rx', -((e.clientY - b.top) / b.height - .5) * 12 + 'deg'); });

  /* ---------- intercity map ---------- */
  const P = ([la, lo]) => [(lo - 53.75) * 270 + 30, (26.2 - la) * 298 + 20];
  const COAST = [[24.12, 53.75], [24.2, 54.05], [24.42, 54.25], [24.5, 54.45], [24.62, 54.68], [24.83, 54.86], [25.02, 55.03], [25.16, 55.19], [25.3, 55.32], [25.43, 55.45], [25.57, 55.56], [25.68, 55.76], [25.84, 55.98], [26.04, 56.09], [25.9, 56.17], [25.62, 56.27], [25.35, 56.37], [25.0, 56.38], [24.95, 56.15], [24.7, 56.03], [24.42, 55.8], [24.2, 55.83], [24.03, 55.95], [23.98, 55.5], [23.98, 53.75]];
  const place = Object.fromEntries(Object.entries(CITY).map(([k, v]) => [k, P(v)]));
  const label = { 'Abu Dhabi': [16, 28], Dubai: [-14, -12, 'end'], Sharjah: [18, 14], Ajman: [-14, -8, 'end'], 'Umm Al Quwain': [-14, -8, 'end'], 'Ras Al Khaimah': [-14, -10, 'end'], Fujairah: [-16, 32, 'end'], 'Al Ain': [-16, -14, 'end'] };
  $('map').innerHTML = `<defs><pattern id="dots" width="11" height="11" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.700" fill="#575c69"/></pattern><linearGradient id="rg" gradientUnits="userSpaceOnUse"><stop stop-color="#e23a1e"/><stop offset=".5" stop-color="#ffae3b"/><stop offset="1" stop-color="#fff0d2"/></linearGradient></defs>
    <linearGradient id="mf" x2=".42"><stop stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient><mask id="mk"><rect width="820" height="720" fill="url(#mf)"/></mask><path class="land" mask="url(#mk)" d="M${COAST.map(c => P(c).map(n => n.toFixed(1)).join(' ')).join('L')}Z" stroke-linejoin="round"/><text class="sea" x="90" y="250">Arabian Gulf</text>
    <path class="rt-base" id="rtB"/><path class="rt" id="rt"/><g id="rtCar"><circle r="16" fill="#ffae3b" opacity=".25"/><circle r="6" fill="#fff6e4"/></g>
    ${Object.entries(place).map(([k, [x, y]]) => `<g class="city" tabindex="0" role="button" data-c="${k}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle class="hit" r="21"/><circle class="dot" r="7"/><text x="${label[k][0]}" y="${label[k][1]}" text-anchor="${label[k][2] || 'start'}">${k}</text></g>`).join('')}`;
  let picking = null, routeKey = '', routeRun = 0;
  const pick = c => {
      const k = c.dataset.c;
      if (picking === null) { picking = k; $$('.city').forEach(o => { o.classList.toggle('on', o === c); o.setAttribute('aria-pressed', o === c); }); $('rFrom').textContent = k; $('rTo').textContent = 'Choose a city'; ['rKm', 'rTime', 'rFare'].forEach(i => $(i).textContent = '\u2013'); delete shown.rFare; cancelAnimationFrame(routeRun);['rt', 'rtB', 'rtCar'].forEach(i => $(i).style.opacity = 0); routeKey = ''; }
      else if (picking !== k) { s.from = picking; s.to = k; picking = null; render(); }
  };
  $$('.city').forEach(c => c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(c); } }));
  $('map').addEventListener('click', e => { // nearest city wins, so small screens are easy to tap
    const named = e.target.closest('text')?.closest('.city'); if (named) return pick(named);
    const b = $('map').getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 820, y = (e.clientY - b.top) / b.height * 720;
    const [k, d] = Object.entries(place).map(([k, p]) => [k, Math.hypot(p[0] - x, p[1] - y)]).sort((a, b) => a[1] - b[1])[0];
    if (d < Math.max(30, 26 * 820 / b.width)) pick($$('.city').find(c => c.dataset.c === k));
  });
  $('swap').addEventListener('click', () => { picking = null; [s.from, s.to] = [s.to, s.from]; render(); });
  let mapSeen = false;
  function renderMap() {
    if (picking !== null) picking = null;
    const d = km(CITY[s.from], CITY[s.to]), min = Math.round((d / 92 * 60 + 8) / 5) * 5;
    $('rFrom').textContent = s.from; $('rTo').textContent = s.to; $('rKm').textContent = d + ' km';
    $('rTime').textContent = (min >= 60 ? (min / 60 | 0) + ' h ' : '') + (min % 60 ? min % 60 + ' min' : ''); count($('rFare'), fareFor.intercity(car()));
    $$('.city').forEach(c => { const on = c.dataset.c === s.from || c.dataset.c === s.to; c.classList.toggle('on', on); c.setAttribute('aria-pressed', on); });
    const key = s.from + s.to; if (key === routeKey || !mapSeen) return; routeKey = key;
    const a = place[s.from], b = place[s.to], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L; if (nx * .7 + ny * .7 < 0) { nx = -nx; ny = -ny; } // bow inland
    const bow = L * .17, path = `M${a}C${a[0] + (b[0] - a[0]) * .3 + nx * bow} ${a[1] + (b[1] - a[1]) * .3 + ny * bow} ${a[0] + (b[0] - a[0]) * .7 + nx * bow} ${a[1] + (b[1] - a[1]) * .7 + ny * bow} ${b}`;
    const rt = $('rt'), g = $('rg'); rt.setAttribute('d', path); $('rtB').setAttribute('d', path);['rt', 'rtB', 'rtCar'].forEach(i => $(i).style.opacity = 1);
    g.setAttribute('x1', a[0]); g.setAttribute('y1', a[1]); g.setAttribute('x2', b[0]); g.setAttribute('y2', b[1]);
    const len = rt.getTotalLength(), t0 = performance.now(), dur = reduce ? 1 : 700 + len * 2.2; rt.style.strokeDasharray = len; cancelAnimationFrame(routeRun);
    (function run(n) { const u = Math.min(1, Math.max(0, (n - t0) / dur)), e = u < .5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2, q = rt.getPointAtLength(len * e); rt.style.strokeDashoffset = len * (1 - e); $('rtCar').setAttribute('transform', `translate(${q.x} ${q.y})`); if (u < 1) routeRun = requestAnimationFrame(run); })(t0);
  }
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { mapSeen = true; o.disconnect(); if (picking === null) renderMap(); } }, { threshold: .3 }).observe($('map'));

  /* ---------- hourly dial ---------- */
  const PLAN = [[0, 'Hotel pickup, Downtown Dubai'], [1, 'Meeting in the financial district'], [3, 'Lunch in Jumeirah'], [4, 'Gallery stop in Al Quoz'], [6, 'Back to the hotel to change'], [8, 'Sunset on the Palm'], [10, 'Dinner at the Marina'], [12, 'Home, door to door']];
  $('plan').innerHTML = PLAN.map(([h, t]) => `<li data-h="${h}"><time>${clock(600 + h * 60)}</time><span>${t}</span></li>`).join('');
  const A0 = -210, SPAN = 240, pol = (deg, r) => [260 + r * Math.cos(deg * Math.PI / 180), 260 + r * Math.sin(deg * Math.PI / 180)], ang = h => A0 + (h - 3) / 9 * SPAN;
  document.querySelector('.d-track').outerHTML = `<path class="d-track" stroke-linecap="round" d="M${pol(A0, 205)}A205 205 0 1 1 ${pol(A0 + SPAN, 205)}"/>`;
  $('dTicks').innerHTML = Array.from({ length: 10 }, (_, i) => { const [x, y] = pol(ang(i + 3), 158); return `<text x="${x}" y="${y}">${i + 3}</text>`; }).join('');
  let dialAt = 6, dialTick = 0;
  function paintDial() {
    dialTick = 0; dialAt += (s.hours - dialAt) * (reduce ? 1 : .22); if (Math.abs(s.hours - dialAt) < .004) dialAt = s.hours;
    const a = ang(dialAt), [x, y] = pol(a, 205);
    $('dArc').setAttribute('d', `M${pol(A0, 205)}A205 205 0 ${a - A0 > 180 ? 1 : 0} 1 ${x} ${y}`); $('dKnob').setAttribute('transform', `translate(${x} ${y}) rotate(${a})`);
    if (dialAt !== s.hours) dialTick = requestAnimationFrame(paintDial);
  }
  function renderDial() {
    $('dHours').textContent = s.hours; $('dBtn').textContent = `Book ${s.hours} hours`; count($('dFare'), fareFor.hourly(car()));
    $('dKnob').setAttribute('aria-valuenow', s.hours); $('dKnob').setAttribute('aria-valuetext', s.hours + ' hours');
    $$('#plan li').forEach(l => l.classList.toggle('off', +l.dataset.h > s.hours)); if (!dialTick) paintDial();
  }
  const setHours = h => { h = Math.min(12, Math.max(3, Math.round(h))); if (h !== s.hours) { s.hours = h; render(); } };
  const dial = $('dial'), knob = $('dKnob');
  const fromPointer = e => { const b = dial.getBoundingClientRect(); let d = Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2) * 180 / Math.PI - A0; d = ((d % 360) + 360) % 360; if (d > SPAN) d = d > (360 + SPAN) / 2 ? 0 : SPAN; setHours(3 + d / SPAN * 9); };
  knob.addEventListener('pointerdown', e => { knob.setPointerCapture(e.pointerId); e.preventDefault(); knob.focus({ preventScroll: true }); });
  knob.addEventListener('pointermove', e => { if (knob.hasPointerCapture(e.pointerId)) fromPointer(e); });
  dial.addEventListener('click', fromPointer);
  knob.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, Home: -20, End: 20 }[e.key]; if (d) { e.preventDefault(); setHours(s.hours + d); } });

  /* ---------- fleet ---------- */
  const PAINT = [['Obsidian', '#17191e'], ['Pearl', '#e9e4da'], ['Gulf blue', '#234a6b'], ['Date brown', '#5b3225'], ['Silver', '#959ba1']];
  const slot = $('carSlot'), fleet = $('fleet'); let onShow = '';
  $('carTabs').innerHTML = cars.map(c => `<button type="button" data-id="${c.id}">${c.name}</button>`).join('');
  $('swatches').innerHTML = PAINT.map(([n, c], i) => `<button type="button" style="--c:${c}" aria-label="${n}" title="${n}" aria-pressed="${!i}"></button>`).join('');
  fleet.style.setProperty('--paint', PAINT[0][1]);
  const ease = 'cubic-bezier(.2,.8,.2,1)';
  function showCar(id) {
    if (id === onShow) return; const c = cars.find(c => c.id === id), old = slot.querySelector('div:not(.out)'), first = !onShow; onShow = id;
    $$('.out', slot).forEach(o => o.remove());
    const el = document.createElement('div'); el.innerHTML = svg(c); slot.append(el);
    const spin = (n, turns, e) => $$('.wheel', n).forEach(w => w.animate([{ transform: 'rotate(0)' }, { transform: `rotate(${turns * 360}deg)` }], { duration: 1200, easing: e }));
    if (old) { if (reduce) old.remove(); else { old.className = 'out'; spin(old, 3, 'ease-in'); old.animate([{ transform: 'none' }, { transform: 'translateX(135vw)' }], { duration: 750, easing: 'cubic-bezier(.6,0,.9,.5)', fill: 'forwards' }).onfinish = () => old.remove(); } }
    if (!first && !reduce) { spin(el, 3, ease); el.animate([{ transform: 'translateX(-135vw)' }, { transform: 'none' }], { duration: 1200, delay: 180, easing: ease, fill: 'backwards' }); }
    $$('#carTabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === id));
    $('cName').textContent = c.name; $('cDesc').textContent = c.desc; $('cSeats').textContent = c.seats; $('cBags').textContent = c.bags; $('cRate').textContent = aed(r5(110 * c.rate));
  }
  $$('#carTabs button').forEach(b => b.addEventListener('click', () => showCar(b.dataset.id)));
  $$('#swatches button').forEach((b, i) => b.addEventListener('click', () => { fleet.style.setProperty('--paint', PAINT[i][1]); $$('#swatches button').forEach(o => o.setAttribute('aria-pressed', o === b)); }));
  $('lights').addEventListener('click', e => { const on = fleet.classList.toggle('dim'); slot.classList.toggle('lit', on); e.target.setAttribute('aria-pressed', on); e.target.textContent = on ? 'Turn off headlights' : 'Turn on headlights'; });
  $('pickCar').addEventListener('click', () => { s.car = onShow; render(); goBook(); });

  /* ---------- review and demo confirmation ---------- */
  const dlg = $('dlg');
  const nice = v => new Date(v).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const trip = () => s.tab === 'airport' ? (s.dir === 'from' ? [s.port, s.area] : [s.area, s.port]).join(' to ') : s.tab === 'intercity' ? `${s.from} to ${s.to}` : `${s.hours} hours from ${s.city}`;
  $('book').addEventListener('submit', e => {
    e.preventDefault(); const v = $('when').value, bad = !v || new Date(v) < new Date();
    $('formMsg').textContent = bad ? 'Choose a pickup time in the future.' : ''; $('when').setAttribute('aria-invalid', bad); if (bad) { $('when').focus(); return; }
    const rows = [['Ride', trip()], ['Pickup', nice(v)], ['Car', car().name], ['Sample fare', aed(fareFor[s.tab](car()))]];
    $('dlgSum').replaceChildren(...rows.map(([a, b]) => { const d = document.createElement('div'), t = document.createElement('dt'), x = document.createElement('dd'); t.textContent = a; x.textContent = b; d.append(t, x); return d; }));
    $('dlgForm').hidden = false; $('dlgDone').hidden = true; $('dlgMsg').textContent = ''; dlg.setAttribute('aria-labelledby', 'dlgTitle'); dlg.showModal();
  });
  $('dlgForm').addEventListener('submit', e => {
    e.preventDefault(); const n = $('dlgName').value.trim(); if (!n) { $('dlgMsg').textContent = 'Enter a name for the booking.'; $('dlgName').focus(); return; }
    $('doneText').textContent = `${n}, your ${car().name.replace(/^./, c => c.toLowerCase())} is ready for ${nice($('when').value)}. ${trip()}.`;
    $('dlgForm').hidden = true; $('dlgDone').hidden = false; dlg.setAttribute('aria-labelledby', 'doneTitle'); $('doneTitle').focus();
  });
  $$('[data-close]').forEach(b => b.addEventListener('click', () => dlg.close()));
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });

  /* ---------- nav ---------- */
  const nav = $('nav');
  const onScroll = () => { nav.classList.toggle('solid', scrollY > $('hero').offsetHeight - innerHeight * .6); nav.style.setProperty('--p', scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)); };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const menu = o => { nav.classList.toggle('open', o); $('menuBtn').setAttribute('aria-expanded', o); $('menuBtn').textContent = o ? 'Close' : 'Menu'; };
  $('menuBtn').addEventListener('click', () => menu(!nav.classList.contains('open')));
  $$('#menu a').forEach(a => a.addEventListener('click', () => menu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape') menu(false); });

  showCar('sedan'); setTab('airport'); setDelay();
})();
