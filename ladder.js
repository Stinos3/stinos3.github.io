/* draws the platforms and ladders behind the steps, and a small climber that follows the scroll position */
(function () {
  const box = document.querySelector('.ladder'), svg = box.querySelector('svg'), front = box.querySelector('.front'), btn = document.querySelector('.climb');
  const stages = [...box.querySelectorAll('.stage')].reverse(); /* from the ground up */
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
  const INK = 'rgba(150,185,225,.75)', FACE = '#2a394c', SIDE = '#18232f', QUIET = '#22303f', JOB = '#e3a23c', SLAB = 16;
  let segs = [], phone = false, s = 1, limbs = null, frame = 0;

  const n1 = v => v.toFixed(1);
  const poly = (p, fill, stroke = INK) => `<path d="M${p.map(q => n1(q[0]) + ' ' + n1(q[1])).join('L')}Z" fill="${fill}" stroke="${stroke}"/>`;
  const line = (a, b, stroke, w = 1, extra = '') => `<path d="M${a.map(n1).join(' ')}L${b.map(n1).join(' ')}" stroke="${stroke}" stroke-width="${w}" fill="none" ${extra}/>`;

  function draw() {
    const B = box.getBoundingClientRect(), W = B.width; phone = innerWidth < 760; s = phone ? .62 : 1;
    const lw = parseFloat(getComputedStyle(box).getPropertyValue('--lw'));
    segs = stages.map(el => {
      const left = el.classList.contains('left'), d = el.querySelector('.deck').getBoundingClientRect();
      const rows = [...el.querySelectorAll('.step-row')].map(r => { const c = r.querySelector('article').getBoundingClientRect(); return { el: r, y: c.top + c.height / 2 - B.top, edge: (left ? c.left : c.right) - B.left, color: getComputedStyle(r).getPropertyValue('--c').trim(), next: r.classList.contains('next'), job: r.classList.contains('job') }; });
      return { left, out: left ? 1 : -1, cx: left ? lw / 2 - (phone ? 3 : 0) : W - lw / 2 + (phone ? 3 : 0), deck: d.bottom - B.top - 22, sign: d.top - B.top, signEl: el.querySelector('.deck'), rows };
    });
    segs.forEach((g, i) => {
      const up = segs[i + 1]; g.end = up ? up.deck : null; g.top = up ? up.deck - 58 * s : g.rows[0].y - 40;
      const w0 = phone ? 20 : 50, w1 = phone ? 25 : 60, t0 = phone ? 5 : 10, t1 = phone ? 7 : 13, k = y => (y - g.top) / (g.deck - g.top);
      g.half = y => lerp(w0, w1, k(y)); g.thick = y => lerp(t0, t1, k(y));
      g.pipe = g.cx + g.out * (phone ? 38 : 88);
      const gap = phone ? 25 : 33, stops = [{ y: g.top + 8 * s, end: true }, ...g.rows, { y: g.deck, end: true }]; g.rungs = [];
      stops.forEach((a, j) => { if (!a.end) g.rungs.push(a); const b = stops[j + 1]; if (!b) return; const n = Math.max(1, Math.round((b.y - a.y) / gap)); for (let q = a.end ? 0 : 1; q < n; q++) g.rungs.push({ y: lerp(a.y, b.y, q / n) }); });
    });
    let out = '';
    /* posts that carry the platforms, on the side without a ladder */
    segs.slice(0, -1).forEach(g => { const x = g.left ? W - (phone ? 9 : 14) : 3, w = phone ? 5 : 11; out += poly([[x, g.end + SLAB], [x + w, g.end + SLAB], [x + w, g.deck], [x, g.deck]], '#1b2734', 'rgba(150,185,225,.4)'); });
    /* the ground */
    const f0 = segs[0].deck; for (let i = 0; i < 4; i++) { const y = f0 + 18 + 14 * i; out += line([W * .03 - i * 9 * s, y], [W * .97 + i * 9 * s, y], 'rgba(88,166,255,.2)'); }
    for (let i = 0; i <= 12; i++) { const x = lerp(W * .03, W * .97, i / 12); out += line([x, f0 + 18], [x + (i - 6) * 4.5 * s, f0 + 62], 'rgba(88,166,255,.2)'); }
    /* platforms: top, front edge and planks */
    segs.forEach(g => { const y = g.deck, a = 0, b = W, d = 12;
      out += poly([[a + 14 * s, y - d], [b - 14 * s, y - d], [b, y], [a, y]], '#22303f'); out += poly([[a, y], [b, y], [b, y + SLAB], [a, y + SLAB]], FACE);
      for (let i = 1; i < 14; i++) { const x = lerp(a, b, i / 14); out += line([lerp(a + 14 * s, b - 14 * s, i / 14), y - d], [x, y], 'rgba(150,185,225,.28)'); }
      out += line([a, y + 4.5], [b, y + 4.5], 'rgba(150,185,225,.28)'); });
    /* the job that ran beside the studies: one orange line, along the ladder and under the platform */
    const s0 = segs.findIndex(g => g.rows.some(r => r.job)), g0 = segs[s0], g1 = segs[s0 + 1];
    if (g0 && g1) { const y0 = g0.rows.find(r => r.job).y, ym = g1.deck + SLAB + (phone ? 16 : 22), y1 = g1.end + SLAB + (phone ? 16 : 24), q = phone ? 8 : 14, dir = Math.sign(g1.pipe - g0.pipe);
      const d = `M${g0.pipe} ${n1(y0)}V${n1(ym + q)}Q${g0.pipe} ${n1(ym)} ${g0.pipe + dir * q} ${n1(ym)}H${g1.pipe - dir * q}Q${g1.pipe} ${n1(ym)} ${g1.pipe} ${n1(ym - q)}V${n1(y1)}`, w = phone ? 5 : 8;
      out += `<path d="${d}" fill="none" stroke="#0d1117" stroke-width="${w + 4}"/><path d="${d}" fill="none" stroke="${JOB}" stroke-width="${w}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="rgba(255,255,255,.4)" stroke-width="1.2" transform="translate(${-w / 5} 0)"/>`;
      for (const [x, y] of [[g0.pipe, y0], [g1.pipe, y1]]) out += `<circle cx="${x}" cy="${n1(y)}" r="${w * .95}" fill="${JOB}" stroke="#0d1117" stroke-width="2"/>`;
    }
    segs.forEach(g => {
      g.rows.forEach(r => { out += line([g.cx + g.out * (g.half(r.y) + g.thick(r.y)), r.y], [r.edge, r.y], r.color, 1.5, r.next ? 'stroke-dasharray="4 5"' : ''); });
      g.rungs.forEach(r => { const h = g.half(r.y), a = g.thick(r.y) * .34, c = r.color && !r.next ? r.color : null;
        if (r.next) { out += line([g.cx - h, r.y], [g.cx + h, r.y], r.color, 3, 'stroke-dasharray="6 6"'); return; }
        out += poly([[g.cx - h, r.y - a], [g.cx + h, r.y - a], [g.cx + h, r.y + a], [g.cx - h, r.y + a]], c || QUIET, c || INK);
        if (c) out += line([g.cx - h, r.y - a + 1.5], [g.cx + h, r.y - a + 1.5], 'rgba(255,255,255,.55)', 1.2); });
      for (const o of [-1, 1]) { const x = (y, e) => g.cx + o * (g.half(y) + e), a = g.top, b = g.deck - 3, ta = g.thick(a), tb = g.thick(b);
        out += poly([[x(a, 0), a], [x(b, 0), b], [x(b, -tb * .4), b - 5], [x(a, -ta * .4), a + 2]], SIDE);
        out += poly([[x(a, 0), a], [x(a, ta), a], [x(b, tb), b], [x(b, 0), b]], FACE); }
    });
    /* name of the job, on the line itself */
    if (g1 && !phone) { const rs = g1.rows, y = (rs[3].y + rs[4].y) / 2; out += `<g transform="translate(${g1.pipe} ${n1(y)}) rotate(-90)"><rect x="-74" y="-11" width="148" height="22" rx="4" fill="#0d1117" stroke="${JOB}"/><text text-anchor="middle" y="4.5" fill="${JOB}" style="font:600 12px 'JetBrains Mono',monospace">Prodrive, part-time</text></g>`; }
    svg.innerHTML = out; limbs = null; move();
  }

  /* where the climber is for a given height on the page: walking over a platform or on a ladder */
  function pose(t) {
    const stand = 62 * s;
    for (let i = 0; i < segs.length; i++) {
      const g = segs[i], walkEnd = g.sign - 40, from = i ? segs[i - 1].cx : box.clientWidth - g.cx, last = i === segs.length - 1;
      if (t > walkEnd) { const u = clamp((g.deck - t) / (g.deck - walkEnd), 0, 1), k = u * u * (3 - 2 * u); return { g, x: lerp(from, g.cx, k), y: g.deck - stand, walk: u < .985, dir: Math.sign(g.cx - from) }; }
      const goal = last ? g.rows[1].y + 18 * s : g.end - stand, stop = last ? g.rows[1].y : g.end;
      if (last || t > stop) return { g, x: g.cx, y: lerp(g.deck - stand, goal, clamp((walkEnd - t) / (walkEnd - stop), 0, 1)), walk: false };
    }
  }
  /* hands go to the nearest rung above, feet to the nearest rung below; left and right take turns */
  function pick(g, parity, from, up) {
    let best = null;
    g.rungs.forEach((r, i) => { if (r.next || i % 2 !== parity) return; if (up ? r.y <= from && (!best || r.y > best.y) : r.y >= from && (!best || r.y < best.y)) best = r; });
    return best ? best.y : up ? Math.max(from, g.top) : Math.min(from + 18 * s, g.deck - 2);
  }
  function move() { if (!frame) frame = requestAnimationFrame(step); }
  function step() {
    frame = 0; if (!segs.length) return;
    const B = box.getBoundingClientRect(), last = segs[segs.length - 1], lo = last.rows[1].y, hi = segs[0].deck;
    /* at both ends of the page the climber reaches the last and the first step */
    const end = document.documentElement.scrollHeight - innerHeight, mid = clamp(innerHeight * .52 - B.top, lo, hi);
    const p = pose(lerp(lerp(lo, mid, clamp(scrollY / 400, 0, 1)), hi, clamp(1 - (end - scrollY) / 400, 0, 1))), { g, x: X0, y, walk } = p;
    let goal;
    if (walk) { const a = X0 / (15 * s), S = Math.sin(a) * 15 * s, C = Math.cos(a), f = g.deck - 1;
      goal = { hl: [X0 - 19 * s - S * .6, y + 13 * s], hr: [X0 + 19 * s - S * .6, y + 13 * s], fl: [X0 - 5 * s + S, f - Math.max(0, C) * 7 * s], fr: [X0 + 5 * s - S, f - Math.max(0, -C) * 7 * s] }; }
    else { const h = g.half(y); goal = { hl: [g.cx - h * .62, pick(g, 0, y - 18 * s, true)], hr: [g.cx + h * .62, pick(g, 1, y - 18 * s, true)], fl: [g.cx - h * .36, pick(g, 1, y + 40 * s, false)], fr: [g.cx + h * .36, pick(g, 0, y + 40 * s, false)] }; }
    if (!limbs || calm.matches) limbs = structuredClone(goal); let busy = false;
    const ease = walk ? .6 : .28;
    for (const n in goal) { const d = Math.hypot(goal[n][0] - limbs[n][0], goal[n][1] - limbs[n][1]); if (d > 110 * s || d < .4) limbs[n] = goal[n]; else { limbs[n] = limbs[n].map((v, i) => lerp(v, goal[n][i], ease)); busy = true; } }
    const { hl, hr, fl, fr } = limbs, X = X0 + (walk ? 0 : clamp((hr[1] - hl[1]) * .06, -3, 3) * s), o = [];
    const limb = (a, b, bend, w, c) => { const d = `M${a.map(n1).join(' ')}Q${n1((a[0] + b[0]) / 2 + bend)} ${n1((a[1] + b[1]) / 2 + 5 * s)} ${b.map(n1).join(' ')}`; o.push(`<path d="${d}" stroke="#0d1117" stroke-width="${(w + 3) * s}"/><path d="${d}" stroke="${c}" stroke-width="${w * s}"/>`); };
    const kn = walk ? p.dir * 5 * s : 0;
    limb([X - 7 * s, y + 20 * s], [fl[0], fl[1] - 5 * s], walk ? kn : -11 * s, 10, '#3d5878'); limb([X + 7 * s, y + 20 * s], [fr[0], fr[1] - 5 * s], walk ? kn : 11 * s, 10, '#3d5878');
    for (const f of [fl, fr]) o.push(`<ellipse cx="${n1(f[0] + (walk ? p.dir * 3 * s : 0))}" cy="${n1(f[1] - 4 * s)}" rx="${8 * s}" ry="${5 * s}" fill="#f2f6fb" stroke="#0d1117"/>`);
    o.push(`<path d="M${X - 15 * s} ${y - 20 * s}Q${X} ${y - 28 * s} ${X + 15 * s} ${y - 20 * s}L${X + 12 * s} ${y + 25 * s}H${X - 12 * s}Z" fill="#dfe8f2" stroke="#0d1117" stroke-width="1.5"/>`);
    limb([X - 14 * s, y - 16 * s], hl, -(walk ? 5 : 12) * s, 8, '#dfe8f2'); limb([X + 14 * s, y - 16 * s], hr, (walk ? 5 : 12) * s, 8, '#dfe8f2');
    for (const h of [hl, hr]) o.push(`<circle cx="${n1(h[0])}" cy="${n1(h[1])}" r="${5.5 * s}" fill="#e9b48f" stroke="#0d1117"/>`);
    /* head with a cap: from behind on the ladder, from the side on a platform */
    const cap = `<path d="M${X - 13 * s} ${y - 35 * s}A${13 * s} ${15 * s} 0 0 1 ${X + 13 * s} ${y - 35 * s}Z" fill="#f08a24" stroke="#0d1117" stroke-width="1.5"/>`;
    o.push(`<circle cx="${X}" cy="${y - 36 * s}" r="${11 * s}" fill="#e9b48f" stroke="#0d1117"/>`, cap, walk
      ? `<path d="M${X + p.dir * 8 * s} ${y - 36.5 * s}h${p.dir * 14 * s}" stroke="#0d1117" stroke-width="${7 * s}"/><path d="M${X + p.dir * 8 * s} ${y - 36.5 * s}h${p.dir * 14 * s}" stroke="#d87413" stroke-width="${4 * s}"/>`
      : `<path d="M${X - 6 * s} ${y - 35 * s}A${6 * s} ${5 * s} 0 0 1 ${X + 6 * s} ${y - 35 * s}Z" fill="#e9b48f" stroke="#0d1117"/>`,
      `<circle cx="${X}" cy="${y - 49.5 * s}" r="${1.8 * s}" fill="#ffc27d"/>`);
    front.innerHTML = `<g fill="none" stroke-linecap="round">${o.join('')}</g>`;
    const near = walk ? null : g.rows.filter(r => !r.next).reduce((a, r) => Math.abs(r.y - y + 20 * s) < Math.abs(a.y - y + 20 * s) ? r : a);
    segs.forEach(q => q.rows.forEach(r => r.el.classList.toggle('on', r === near)));
    if (busy) move();
  }

  /* climb from the ground to the top; any scroll, touch or key hands control back */
  let run = 0; const label = btn.textContent;
  const stop = () => { if (run) cancelAnimationFrame(run); run = 0; btn.textContent = label; };
  btn.addEventListener('click', () => {
    if (run) return stop();
    const from = document.documentElement.scrollHeight - innerHeight;
    scrollTo(0, from); if (calm.matches) return;
    btn.textContent = 'Stop'; const t0 = performance.now(), T = 20000;
    const go = now => { const k = clamp((now - t0 - 700) / T, 0, 1); scrollTo(0, from * (1 - k)); if (k < 1) run = requestAnimationFrame(go); else stop(); };
    run = requestAnimationFrame(go);
  });
  for (const e of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(e, ev => { if (run && ev.target !== btn) stop(); }, { passive: true });
  addEventListener('scroll', move, { passive: true });
  new ResizeObserver(draw).observe(box); addEventListener('resize', draw); document.fonts.ready.then(draw);
})();
