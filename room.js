/* Project room: one scene in 3D coordinates (cm), drawn as 2D line art on a canvas.
   x = right, y = up, z = towards the viewer. The back wall is z = 0. */
(function () {
  const TAU = Math.PI * 2;
  const sub = (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
  const add = (a, b, k = 1) => [a[0]+b[0]*k, a[1]+b[1]*k, a[2]+b[2]*k];
  const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
  const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
  const norm = a => { const l = Math.hypot(...a) || 1; return [a[0]/l, a[1]/l, a[2]/l]; };
  const lerp = (a, b, t) => a + (b - a) * t;
  const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mean = ps => ps.reduce((s, p) => add(s, p), [0, 0, 0]).map(v => v / ps.length);
  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.round(f <= 1 ? v * f : v + (255 - v) * (f - 1)));
    return `rgb(${c.join(',')})`;
  }

  const PROJECTS = [
    { id: 'asml', no: 1, name: 'Voltage reference', where: 'ASML', img: 'img/Vref.png', alt: 'Lab setup with the reference board, bench instruments and a multimeter',
      title: 'Common Voltage Reference Module', meta: 'Graduation internship at ASML, Feb to Jul 2025',
      text: 'Precision analog PCBA design of a stable voltage reference used across lithography machine subsystems. Researched components, simulated the circuit, designed the PCB, then assembled and validated the test board. Final grade: 8.3.' },
    { id: 'pong', no: 2, name: '3D Pong', where: 'Avans', img: 'img/pong-cover.png', alt: '3D Pong running on two monitors with the console and controller boards',
      title: '3D Pong, FPGA game console', meta: 'Team project at Avans, Jan to Jun 2023',
      text: 'A two-player 3D Pong console with wireless bats, game logic on a Basys-3 FPGA and custom PCBs. I worked on the hardware and system design, the RF input chain and the bat PCB.' },
    { id: 'psu', no: 3, name: 'USB-C lab supply', where: 'Avans', img: 'img/Labvoeding.png', alt: 'CAD render of the USB-C lab power supply',
      title: 'USB-C lab power supply', meta: 'Team project at Avans, Jan to Jun 2024',
      text: 'A compact lab supply that runs from a USB-C power bank. Adjustable 1.5 to 20 V at 1 A, fixed 5 V and 12 V rails, a custom PCB and a 3D printed enclosure.' },
    { id: 'mouse', no: 4, name: 'Micromouse', where: 'ALTEN', img: 'img/micromouse-build.webp', alt: 'The half-size micromouse robot',
      title: 'Half-size micromouse robot', meta: 'Internship at ALTEN, Sep 2023 to Jan 2024',
      text: 'An autonomous maze-solving robot, designed and built from scratch: electronics, STM32 firmware, infrared sensors, magnetic encoders and the 3D printed chassis.' },
    { id: 'hats', no: 5, name: 'Hat rack', where: 'Home', img: 'img/Hatrack-filled.png', alt: 'Three columns of caps on the 3D printed hat rack',
      title: 'Hat rack', meta: 'Home project, 2024',
      text: 'A wall-mounted rack with 30+ hooks, designed in SolidWorks and printed in PLA on a Bambu A1. The strips click together, so it grows with the collection.' },
    { id: 'cube', no: 6, name: 'LED cube', where: 'Avans', img: 'img/led-cube.jpg', alt: 'The 4 by 4 by 4 LED cube on its green prototype board, with one side lit', early: 'Early work from 2021',
      title: '4x4x4 LED cube', meta: 'First-year project at Avans, Nov to Dec 2021',
      text: 'One of my early electronics projects: a cube of 64 red LEDs, soldered by hand, that shows moving light patterns. Built in a team of two.' }
  ];

  /* longer texts and extra photos, taken from the project cards on the home page */
  const MORE = {
    asml: { parts: [['What I did', 'A solo project within the EDEV department in Veldhoven. I researched and compared precision voltage reference components, analyzed the system requirements, designed and simulated the circuits, made the schematics and PCB layout, then assembled and validated the test board.'],
      ['Confidential', 'The circuit design and PCB layout cannot be shown.']], made: 'Parts purchased, PCB designed in KiCad' },
    pong: { parts: [['What I did', 'A 2nd-year electrical engineering project. The wireless bats work at a range of more than 10 m. My role covered hardware and system design, the RF input chain, power and status indicators, FPGA I/O integration and the bat PCB, and I worked along on the VHDL game logic.'],
      ['Key hardware', 'RF link with RX/TX 2A-433-64 and a LICAL-EDC-DS001 encoder/decoder. USB-C power path with a BQ24090, an XC9140A501MR 5 V boost converter and MCP6541T low-battery detection. Change detection with a 74HC574, two 74HC266 and a 74HC30. A Basys-3 FPGA runs the 1v1 and wall modes. LED indication with a 74HC2G14, a CD4073 and RGB LEDs.']],
      photos: [['pong-gameplay', 'Gameplay'], ['pong-pcbs.webp', 'Console and the two wireless bats'], ['pong-pcb-console', 'Console PCB'], ['pong-pcb-controller', 'Controller PCB'], ['pong-sch-console', 'Console schematic'], ['pong-sch-controller', 'Controller schematic']], made: 'Parts purchased, PCB designed in KiCad' },
    psu: { parts: [['What I did', 'A 3rd-year electrical engineering project. My tasks: system design and documentation, USB-C Power Delivery integration, DC-DC converter selection and validation, current sensing, UI and firmware integration, 3D design and printing, and qualification testing.'],
      ['Key specs', 'USB-C PD input through a ZY12PDN trigger module and an ATMEGA1284P-AU control unit. Adjustable output of 1.5 to 20 V and 0 to 1 A, plus fixed 5 V and 12 V rails. Shunt resistor current sensing, fuse protection, and a menu with buttons, knobs and an LCD. Tested for ripple, regulation and efficiency.']], made: 'Parts purchased, PCB designed in KiCad, enclosure designed in SolidWorks and 3D printed myself' },
    mouse: { parts: [['What I did', 'A solo internship project in Eindhoven. I was responsible for the full electrical design, component selection, firmware and the SolidWorks enclosure. The result: a driving micromouse.'],
      ['Key hardware', 'Four GP2Y0AF15X infrared sensors for the walls, AS5600L magnetic encoders, and two G909 micromotor kits with M700 motors on a TB6612FNG driver. Power comes from a 3.7 V, 600 mAh LiPo battery. The firmware runs on an STM32F042K6 Nucleo board, made in STM32CubeIDE, with I\u00b2C, UART and PWM.']],
      photos: [['micromouse-cad', 'CAD model']], made: 'Parts purchased, PCB designed in KiCad, enclosure 3D printed myself' },
    hats: { parts: [['How it was made', 'Every hook is modelled individually for a clean, consistent finish. Printed at home on my Bambu A1.']],
      photos: [['Hatrack-empty', 'The empty rack'], ['Hatrack-design', 'The wall mount up close']], two: true, made: 'Designed in SolidWorks, 3D printed myself in PLA' },
    cube: { parts: [['What I did', 'I made the block diagram, the schematics, the wiring drawings and most of the breadboard tests. We soldered the cube and the board together. The project grew in three steps: 8 LEDs on one shift register, then 16 LEDs on two, then the full cube.'],
      ['How it works', 'An Arduino Uno sends the pattern to two 74HC595 shift registers, which drive the 16 columns. Four more pins switch the four layers to ground, so 64 LEDs need only seven pins. A potentiometer and a push button are the controls.']], made: 'Prototype board soldered by hand, drawings in Fritzing and KiCad, code in Arduino' }
  };

  window.Room = function (cfg) {
    const th = cfg.theme, stage = document.getElementById('stage'), cv = document.getElementById('room');
    const ctx = cv.getContext('2d');
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W = 0, H = 0, dpr = 1, cam, fit = { s: 1, x: 0, y: 0 }, track = null, bounds = {}, hot = null, open = null;
    const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
    let yaw = cfg.yaw || 0, yawT = yaw, fly = 0, flyT = 0, flyTo = null;

    /* ---------- projection ---------- */
    function setCam(eye, target) {
      const f = norm(sub(target, eye)), r = norm(cross(f, [0, 1, 0]));
      cam = { eye, f, r, u: cross(r, f) };
    }
    function raw(p) { const d = sub(p, cam.eye), z = Math.max(dot(d, cam.f), 1); return [dot(d, cam.r) / z, -dot(d, cam.u) / z]; }
    function P(p) {
      const q = raw(p), o = [q[0] * fit.s + fit.x, q[1] * fit.s + fit.y];
      if (track) track.push(o);
      return o;
    }
    function fitTo(pts, box) {
      const q = pts.map(raw), xs = q.map(v => v[0]), ys = q.map(v => v[1]);
      const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      const s = Math.min(box.w / (x1 - x0), box.h / (y1 - y0));
      return { s, x: box.x + box.w / 2 - s * (x0 + x1) / 2, y: box.y + box.h / 2 - s * (y0 + y1) / 2 };
    }

    /* ---------- drawing primitives ---------- */
    let ink = th.ink, lw = 1;
    const unit = () => clamp(W / 1100, 0.55, 1.25);
    function path(q, close = true) { ctx.beginPath(); q.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); if (close) ctx.closePath(); }
    function paint(fill, stroke, w) {
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = (w || lw) * unit(); ctx.stroke(); }
    }
    function poly(pts, fill, stroke = ink, w) { path(pts.map(P)); paint(fill, stroke, w); }
    function line(pts, stroke = ink, w, dash) {
      ctx.save(); if (dash) ctx.setLineDash(dash.map(d => d * unit()));
      path(pts.map(P), false); paint(null, stroke, w); ctx.restore();
    }
    function hull2(q) {
      q = q.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      const h = [], half = list => { const st = h.length; for (const p of list) {
        while (h.length >= st + 2) { const a = h[h.length-2], b = h[h.length-1]; if ((b[0]-a[0])*(p[1]-a[1]) - (b[1]-a[1])*(p[0]-a[0]) <= 0) h.pop(); else break; }
        h.push(p); } h.pop(); };
      half(q); half(q.slice().reverse()); return h;
    }
    function hull(pts, fill, stroke = ink, w) { path(hull2(pts.map(P))); paint(fill, stroke, w); }
    const LIGHT = norm([-0.35, 1, 0.75]);
    /* convex solid: only faces that look at the camera are drawn, each lit by its angle */
    function solid(faces, col, stroke = ink, flat) {
      const c = mean(faces.flat());
      for (const f of faces) {
        let n = norm(cross(sub(f[1], f[0]), sub(f[2], f[0]))); const m = mean(f);
        if (dot(n, sub(m, c)) < 0) n = n.map(v => -v);
        if (dot(n, sub(cam.eye, m)) > 0) poly(f, flat ? col : shade(col, 0.55 + 0.55 * Math.max(0, dot(n, LIGHT))), stroke);
      }
    }
    function box(T, x0, y0, z0, x1, y1, z1, col, stroke, flat) {
      const v = [[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]].map(T);
      solid([[0,1,2,3],[4,5,6,7],[0,1,5,4],[3,2,6,7],[0,3,7,4],[1,2,6,5]].map(f => f.map(i => v[i])), col, stroke, flat);
    }
    /* profile = [y, z] points, extruded along x */
    function prism(T, prof, x0, x1, col, stroke) {
      const a = prof.map(p => T([x0, p[0], p[1]])), b = prof.map(p => T([x1, p[0], p[1]]));
      solid([a, b, ...a.map((_, i) => { const j = (i + 1) % a.length; return [a[i], a[j], b[j], b[i]]; })], col, stroke);
    }
    function ring(c, axis, r, n = 22) {
      const a = norm(axis), h = Math.abs(a[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], u = norm(cross(a, h)), v = cross(a, u);
      return Array.from({ length: n }, (_, i) => add(add(c, u, r * Math.cos(i / n * TAU)), v, r * Math.sin(i / n * TAU)));
    }
    function cyl(T, c, axis, r, h, col, cap = col, stroke) {
      const p = T(c), q = T(add(c, norm(axis), h)), ax = sub(q, p), A = ring(p, ax, r), B = ring(q, ax, r);
      hull(A.concat(B), shade(col, 0.8), stroke);
      poly(dot(ax, sub(cam.eye, q)) > 0 ? B : A, shade(cap, 1.0), stroke);
    }
    const plane = (T, o, u, v) => (a, b) => T(add(add(o, u, a), v, b));
    const rectOn = (pl, a, b, w, h, fill, stroke, lwid) => poly([pl(a,b), pl(a+w,b), pl(a+w,b+h), pl(a,b+h)], fill, stroke, lwid);
    const discOn = (pl, a, b, r, fill, stroke, lwid) => poly(Array.from({ length: 20 }, (_, i) => pl(a + r * Math.cos(i / 20 * TAU), b + r * Math.sin(i / 20 * TAU))), fill, stroke, lwid);
    function textOn(pl, a, b, str, size, fill, align = 'left', font = th.mono) {
      const o = P(pl(a, b)), x = P(pl(a + 1, b)), y = P(pl(a, b + 1)), k = size / 100;
      ctx.save(); ctx.transform((x[0]-o[0])*k, (x[1]-o[1])*k, (y[0]-o[0])*k, (y[1]-o[1])*k, o[0], o[1]);
      ctx.font = `600 100px ${font}`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillStyle = fill; ctx.fillText(str, 0, 0); ctx.restore();
    }
    function wire(a, b, c, d, col, w) {
      const pts = Array.from({ length: 19 }, (_, i) => { const t = i / 18, s = 1 - t;
        return [0,1,2].map(k => s*s*s*a[k] + 3*s*s*t*b[k] + 3*s*t*t*c[k] + t*t*t*d[k]); });
      line(pts, col, w);
    }
    const at = (ox, oy, oz, ya = 0, k = 1) => { const c = Math.cos(ya) * k, s = Math.sin(ya) * k; return p => [ox + p[0]*c + p[2]*s, oy + p[1]*k, oz - p[0]*s + p[2]*c]; };
    const I = p => p;
    const far = p => { const d = sub(p, cam.eye); return dot(d, d); };
    const sorted = list => list.sort((a, b) => far(b[0]) - far(a[0])).forEach(e => e[1]());

    /* ---------- room and furniture: quiet lines only ---------- */
    const X0 = -238, X1w = 246, DEP = cfg.depth || 190, TOP = 78;
    /* two Skadis pegboards with tools on the left wall; a = to the right, b = down, in cm */
    function pegboards() {
      const keep = ink; ink = th.propInk; lw = 0.9;
      const c = th.prop, l = th.propLite, top = 200, bw = 56, bh = 74;
      const board = z => { box(I, X0 + 0.5, top - bh, z - bw, X0 + 1.8, top, z, th.chair);
        const p = plane(I, [X0 + 1.85, top, z], [0,0,-1], [0,-1,0]);
        for (let i = 0; i < 13; i++) for (let k = 0; k < 9; k++) { const x = 4 + i * 4, y = 4 + k * 8 + (i % 2) * 4; if (y < bh - 2) line([p(x, y - 0.8), p(x, y + 0.8)], th.pegs, 1); }
        return plane(I, [X0 + 3.4, top, z], [0,0,-1], [0,-1,0]); };
      const tool = (p, x, y, pts, fill = l) => poly(pts.map(q => p(x + q[0], y + q[1])), fill);
      const hook = (p, x, y) => line([p(x, y - 1.6), p(x, y)], ink, 2);
      const bin = (z0, z1, y0, y1) => { box(I, X0 + 1.8, y0, z0, X0 + 11, y1, z1, c); poly([[X0+2.6,y1,z0+0.8],[X0+10.2,y1,z0+0.8],[X0+10.2,y1,z1-0.8],[X0+2.6,y1,z1-0.8]], th.mesh); };

      /* board 1: screwdrivers, pliers, side cutters, bins */
      let p = board(146);
      [0, 1, 2, 3, 4].forEach(i => { const x = 6 + i * 5.4, n = 15 - i * 1.4; hook(p, x, 7);
        tool(p, x, 7, [[-1.5,0],[1.5,0],[1.7,3],[1.2,8.5],[-1.2,8.5],[-1.7,3]], i % 2 ? c : l); tool(p, x, 15.5, [[-0.45,0],[0.45,0],[0.45,n],[-0.45,n]]); });
      [[38, 20], [49, 15]].forEach(([x, n]) => { hook(p, x, 8);
        tool(p, x, 8, [[-1,9],[-3.6,14],[-3.9,n+9],[-2.1,n+9],[-1.6,15],[0.6,10]], c); tool(p, x, 8, [[1,9],[3.6,14],[3.9,n+9],[2.1,n+9],[1.6,15],[-0.6,10]], c);
        tool(p, x, 8, [[-0.8,0],[0.8,0],[2.4,7],[1.6,10.5],[-1.6,10.5],[-2.4,7]]); discOn(p, x, 17, 0.7, c); });
      /* contents stick out of the bins, so they are drawn first */
      [[7, 46], [10, 44], [14, 47]].forEach(([x, y]) => tool(p, x, y, [[-0.5,0],[0.5,0],[0.5,16],[-0.5,16]]));
      bin(124, 142, 134, 144); bin(100, 119, 134, 144);

      /* board 2: hammer, calipers, hex keys, tape rolls, shelf with filament */
      p = board(86);
      hook(p, 8, 8); tool(p, 8, 8, [[-0.9,3],[0.9,3],[1.3,27],[-1.3,27]]); tool(p, 8, 6, [[-5,0.6],[-2,0],[3.6,0],[4.4,0.6],[4.4,4.4],[3.6,5],[-2,5],[-5,3.4]], c);
      hook(p, 21, 7); tool(p, 21, 7, [[-0.9,0],[0.9,0],[0.9,27],[-0.9,27]]); tool(p, 21, 7, [[-5,0],[-0.9,0],[-0.9,3.4],[-3,3.4]]); tool(p, 21, 7, [[-5,9.5],[-3,6.4],[3,6.4],[3,12.6],[-0.9,12.6],[-0.9,9.5]], c); rectOn(p, 19.6, 14.6, 3.4, 2, th.mesh);
      [0, 1, 2, 3, 4].forEach(i => { const x = 30 + i * 3, n = 9 + i * 2.4; line([p(x + 2.2, 8), p(x, 8), p(x, 8 + n)], ink, 2); });
      [[34, 34], [47, 33]].forEach(([x, y], i) => { const z = 86 - x, o = [X0 + 3, top - y, z]; hook(p, x, y - 5); cyl(I, o, [1,0,0], i ? 5.4 : 4.6, 4, c, l); poly(ring([X0 + 7.05, top - y, z], [1,0,0], i ? 2.8 : 2.6), th.mesh); });
      cyl(I, [X0 + 9, 136, 72], [0,0,-1], 7, 6, c, l); cyl(I, [X0 + 9, 136, 63], [0,0,-1], 7, 6, c, l); cyl(I, [X0 + 9, 129, 48], [0,1,0], 3, 11, l, c);
      box(I, X0 + 1.8, 127.6, 34, X0 + 16, 129, 82, l);
      ink = keep; lw = 1;
    }

    /* on a phone the rack hangs higher, above the lab supply, so the whole room can be drawn larger */
    const tall = () => narrow() && !!cfg.cameraNarrow, HX = () => tall() ? -64 : 0, HY = () => tall() ? 78 : 0;
    function room() {
      const HT = tall() ? 326 : 242, X1 = tall() ? 176 : X1w;
      ink = th.wall; lw = 1;
      const wall = (pts, inward, fill) => { if (dot(inward, sub(cam.eye, pts[0])) > 0) { poly(pts, fill, th.wall); return true; } };
      poly([[X0,0,0],[X1,0,0],[X1,0,DEP],[X0,0,DEP]], th.floor, th.wall);
      for (let x = X0 + 30; x < X1; x += 30) line([[x,0,0],[x,0,DEP]], th.grid, 0.8);
      for (let z = 30; z < DEP; z += 30) line([[X0,0,z],[X1,0,z]], th.grid, 0.8);
      wall([[X0,0,0],[X1,0,0],[X1,HT,0],[X0,HT,0]], [0,0,1], th.back);
      if (wall([[X0,0,0],[X0,0,DEP],[X0,HT,DEP],[X0,HT,0]], [1,0,0], th.side)) {
        pegboards();
      }
      wall([[X1,0,0],[X1,0,DEP],[X1,HT,DEP],[X1,HT,0]], [-1,0,0], th.side);
      line([[X0,7,0],[X1,7,0]], th.grid);
    }
    const leg = (x, z) => box(I, x, 0, z, x + 5, TOP - 4, z + 5, th.desk, th.furn, true);
    /* L-shaped desk: main part along the back wall, return along the left wall */
    const DX0 = -230, DX1 = 126, DXI = -120, DZ0 = 8, DZI = 92, DZ1 = 192;
    const deskBack = () => { ink = th.furn; leg(-224, 14); leg(116, 14); box(I, -219, 60, 15, 116, 74, 17, th.desk, th.furn, true); };
    const deskFront = () => {
      ink = th.furn; leg(-130, 82); leg(116, 82); leg(-224, 182); leg(-130, 182);
      const b = TOP - 4, side = (p, q, n) => { if (dot(n, sub(cam.eye, [p[0], TOP, p[1]])) > 0) poly([[p[0],b,p[1]],[q[0],b,q[1]],[q[0],TOP,q[1]],[p[0],TOP,p[1]]], th.desk, th.furn); };
      side([DXI,DZI], [DX1,DZI], [0,0,1]); side([DX1,DZ0], [DX1,DZI], [1,0,0]); side([DXI,DZI], [DXI,DZ1], [1,0,0]); side([DX0,DZ1], [DXI,DZ1], [0,0,1]);
      poly([[DX0,DZ0],[DX1,DZ0],[DX1,DZI],[DXI,DZI],[DXI,DZ1],[DX0,DZ1]].map(p => [p[0], TOP, p[1]]), th.desk, th.furn);
    };
    const shadow = (x0, z0, x1, z1, y = TOP) => poly([[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1]], th.shadow, 'transparent');

    /* ---------- 1: ASML reference board on its test plate ---------- */
    const G = at(-182, TOP, 140, 0.36, 1), sit = (x, z, ya) => { const a = at(x, 0, z, ya); return p => G(a(p)); };
    function asml() {
      ink = th.ink; lw = 1;
      const B = sit(-2, -22), g = '#1f9d57', T = sit(-3, 17), sh = (x0, z0, x1, z1) => poly([[x0,0,z0],[x1,0,z0],[x1,0,z1],[x0,0,z1]].map(G), th.shadow, 'transparent');
      sh(-29, -34, 27, -8); sh(-32, 2, 28, 33);
      box(B, -23, 1, -10, 23, 21, 9, '#d9dfe4'); box(B, -25, 0, 9, 25, 22, 12, '#3767ae');
      const f = plane(B, [-25, 22, 12.05], [1,0,0], [0,-1,0]);
      rectOn(f, 2, 2, 46, 18, '#dfe5ea'); rectOn(f, 4, 3.5, 30, 7.5, '#07151f');
      textOn(f, 5.5, 7.4, '4.9987V', 5.4, '#59e3ff'); 
      for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) rectOn(f, 5 + i * 4.6, 13 + j * 3, 3.2, 1.8, i === 5 ? '#42c06a' : '#f7f9fa', null);
      discOn(f, 41, 7, 3.2, '#2a3038'); discOn(f, 38.5, 15.5, 1.6, '#d8322f'); discOn(f, 43.8, 15.5, 1.6, '#20252c');
      box(T, -27, 0, -13, 27, 1.6, 13, '#aeb8c2');
      box(T, -25, 1.6, -9, -3, 3, 8, g); box(T, 3, 1.6, -11, 15, 3, -1, g); box(T, 2, 1.6, 2, 14, 3, 10, g);
      const t = plane(T, [0, 3.05, 0], [1,0,0], [0,0,1]);
      rectOn(t, -23.5, -7.5, 19, 14, null, 'rgba(255,255,255,.65)', 0.8);
      rectOn(t, -12, 1.5, 4.5, 3.5, '#14181d', null); rectOn(t, -20, 2, 3, 2.4, '#14181d', null); rectOn(t, 6, 5, 3.4, 2.6, '#14181d', null);
      for (let i = 0; i < 6; i++) rectOn(t, -22 + i * 3, -6.6, 1.4, 1, '#e9d48a', null);
      sorted([[-18,-2],[-12,-3],[-7,-2]].map(([x, z]) => [T([x,3,z]), () => cyl(T, [x,3,z], [0,1,0], 1.7, 6, '#cfd6dc', '#f0c75e')]));
      sorted([[4,3.5],[12.5,3.5],[4,8.6],[12.5,8.6]].map(([x, z]) => [T([x,3,z]), () => cyl(T, [x,3,z], [0,1,0], 1.1, 3.4, '#e0a92e', '#ffdd7d')]));
      cyl(T, [13, 5, -6], [1,0,0], 1.7, 11, '#cfd6dc', '#8b959e');
      wire(T([-12,9,-3]), T([-14,24,-8]), T([-32,14,-10]), T([-26,2,-26]), th.cable, 2.2);
      wire(T([-7,9,-2]), T([-2,22,-6]), T([4,14,-9]), T([10,5,-6]), th.cable, 2.2);
      /* yellow multimeter */
      const M = sit(38, 16, -0.12); sh(30, 2, 47, 34);
      prism(M, [[0,15],[3,15],[8.5,-13],[0,-13]], -7.5, 7.5, '#f2b51d');
      const v = norm([0, -5.5, 28]), m = plane(M, [-7.5, 8.55, -13], [1,0,0], v);
      rectOn(m, 1.6, 2, 11.8, 7, '#39424c'); rectOn(m, 2.5, 3, 10, 5, '#b9c9bd'); textOn(m, 7.5, 5.7, '4.999', 3.1, '#17201a', 'center');
      discOn(m, 7.5, 16, 3.9, '#39424c'); line([m(7.5, 16), m(9.4, 13.2)], '#fff', 1.6);
      discOn(m, 3.4, 24.6, 1.2, '#15191e'); discOn(m, 7.5, 24.6, 1.2, '#15191e'); discOn(m, 11.6, 24.6, 1.2, '#d8322f');
      wire(T([24,5,-6]), T([30,9,0]), T([30,3,16]), M([0,4,13]), th.cable, 2.2);
      wire(M([4,4,13]), M([5,7,22]), M([-6,2,20]), T([18,2,12]), '#e2433b', 2);
    }

    /* ---------- 2: 3D Pong on two monitors ---------- */
    function pongScreen(pl, w, h, t, mirror) {
      rectOn(pl, 0, 0, w, h, '#020305', null);
      const tri = v => Math.abs(((v % 2) + 2) % 2 - 1) * 2 - 1, k = d => 1 / (1 + d * 1.15);
      let bx = tri(t * 0.43) * 0.72, by = tri(t * 0.61 + 0.4) * 0.6, d = (tri(t * 0.5) + 1) / 2;
      if (mirror) { bx = -bx; d = 1 - d; }
      const at2 = (x, y, dd) => pl(w / 2 + x * w / 2 * 0.94 * k(dd), h / 2 + y * h / 2 * 0.9 * k(dd));
      const frame = (dd, col, wd) => poly([at2(-1,-1,dd), at2(1,-1,dd), at2(1,1,dd), at2(-1,1,dd)], null, col, wd);
      [0, 0.25, 0.55, 1].forEach(dd => frame(dd, '#f4f7fa', 1));
      for (const [x, y] of [[-1,-1],[1,-1],[1,1],[-1,1],[-0.35,-1],[0.35,-1],[-0.35,1],[0.35,1],[-1,0],[1,0]]) line([at2(x,y,0), at2(x,y,1)], '#cfd6dc', 0.8);
      frame(d, '#7ad04f', 1.6);
      const bat = (x, y, dd, fill, col) => { const q = (a, b) => at2(clamp(x, -0.62, 0.62) + a, clamp(y, -0.55, 0.55) + b, dd);
        poly([q(-.36,-.42), q(.36,-.42), q(.36,.42), q(-.36,.42)], fill, col, 1.4); line([q(0,-.42), q(0,.42)], col, 1); line([q(-.36,0), q(.36,0)], col, 1); };
      const ball = () => { const c = at2(bx, by, d), r = h * 0.13 * k(d), a = pl(0,0), ux = norm(sub(pl(1,0), a)), uy = norm(sub(pl(0,1), a));
        poly(Array.from({ length: 22 }, (_, i) => add(add(c, ux, r * Math.cos(i/22*TAU)), uy, r * Math.sin(i/22*TAU))), '#7ad04f', null); };
      const near = mirror ? ['rgba(56,120,220,.62)', '#79aefc'] : ['rgba(220,28,28,.62)', '#ff6a5e'];
      const back = mirror ? ['rgba(220,28,28,.62)', '#ff6a5e'] : ['rgba(56,120,220,.62)', '#79aefc'];
      bat(bx * 0.8, by * 0.8, 1, back[0], back[1]); ball(); bat(bx * 0.75, by * 0.75, 0, near[0], near[1]);
      for (let i = 0; i < 5; i++) { discOn(pl, w*0.13 + i*2.3, h*0.09, 0.85, i < 4 ? '#ff3b30' : '#020305', '#fff', 0.6); discOn(pl, w*0.87 - i*2.3, h*0.09, 0.85, i < 3 ? '#4d8df0' : '#020305', '#fff', 0.6); }
    }
    function monitor(x, ya, t, mirror) {
      ink = th.ink; lw = 1; const T = at(x, TOP, 30, ya), w = 69, h = 43;
      shadow(x - 14, 22, x + 14, 42);
      box(T, -12, 0, -6, 12, 1.4, 9, '#2b323b'); box(T, -3, 1.4, -4, 3, 22, -1, '#2b323b');
      box(T, -w/2, 14, -1, w/2, 14 + h, 2, '#2b323b');
      pongScreen(plane(T, [-w/2 + 1.6, 14 + h - 1.6, 2.1], [1,0,0], [0,-1,0]), w - 3.2, h - 3.2, t, mirror);
    }
    /* flat board with cut corners: outline in [x, z] */
    function slab(T, o, y0, y1, col, stroke) {
      const a = o.map(p => T([p[0], y0, p[1]])), b = o.map(p => T([p[0], y1, p[1]]));
      solid([a, b, ...a.map((_, i) => { const j = (i + 1) % a.length; return [a[i], a[j], b[j], b[i]]; })], col, stroke);
    }
    const led = (T, x, y, z, col) => { const p = plane(T, [x, y, z], [1,0,0], [0,0,1]); ctx.save(); ctx.globalAlpha *= 0.3; discOn(p, 0, 0, 1.5, col, null); ctx.restore(); discOn(p, 0, 0, 0.6, col, null); };
    const coil = (T, a, b, rad, turns) => line(Array.from({ length: turns * 10 + 1 }, (_, i) => { const k = i / (turns * 10), w = i / 10 * TAU; return T([lerp(a[0], b[0], k) + rad * Math.cos(w), lerp(a[1], b[1], k), lerp(a[2], b[2], k) + rad * Math.sin(w)]); }), '#d98a56', 2);
    /* the wireless bats: one green board, one bare milled board, each with a coil antenna on its battery */
    function bat(x, z, ya, green) {
      ink = th.ink; lw = 0.9; const F = at(x, TOP, z, ya, 1.14), cs = Math.cos(0.24), sn = Math.sin(0.24);
      poly([[-13,0,-6.5],[13,0,-6.5],[13,0,7.5],[-13,0,7.5]].map(F), th.shadow, 'transparent');
      const T = p => F([p[0], p[1] * cs - p[2] * sn + 1.7, p[2] * cs + p[1] * sn]);
      box(F, -6, 0, -4.5, 6, 2, 2, '#2a3038');
      slab(T, [[-9,-6.5],[9,-6.5],[12.5,-3],[12.5,3],[9,6.5],[-9,6.5],[-12.5,3],[-12.5,-3]], 0.6, 1.1, green ? '#168a50' : '#a8a58f');
      const chip = (x, z, w, d, h = 0.6, c = '#171c22') => box(T, x - w/2, 1.1, z - d/2, x + w/2, 1.1 + h, z + d/2, c, 'rgba(255,255,255,.35)');
      const p = plane(T, [0, 1.12, 0], [1,0,0], [0,0,1]), tr = green ? '#0f6b3d' : '#c9c6b2';
      [[-11,-1,-6,-1],[-2,-5,-2,-2],[3,-4.6,9,-4.6],[-1,3,5,3],[7,0,11,0],[-7,1.4,-3,1.4],[4,5,9,5]].forEach(q => line([p(q[0], q[1]), p(q[2], q[3])], tr, 1));
      /* four direction buttons left, two right */
      [[-8.6,-3.6],[-10.4,-1.4],[-6.8,-1.4],[-8.6,0.8],[8,1.6],[10.4,-0.6]].forEach(([a, b]) => { chip(a, b, 1.6, 1.6, 0.5, '#c4cad0'); discOn(plane(T, [0, 1.64, 0], [1,0,0], [0,0,1]), a, b, 0.5, '#171c22', null); });
      [[-3.4,-3.2,2,1.4],[0,-2.6,1.8,2.4],[3,-3.4,2,1.4],[5.6,-2.8,1.4,2],[-3.6,0.2,2.2,1.6],[0.2,0.8,2.6,1.6],[4,0.2,1.6,2.2]].forEach(q => chip(...q));
      /* DIP switch */
      chip(-5, 4.3, 8, 1.9, 0.9); const d = plane(T, [0, 2.02, 0], [1,0,0], [0,0,1]); for (let i = 0; i < 9; i++) rectOn(d, -8.6 + i * 0.85, 3.8, 0.45, i % 3 ? 0.55 : 1, '#f1f4f6', null);
      chip(3, 5.4, 1.8, 1.4, 0.8, '#d3d8dc'); chip(6.8, 5.4, 2, 1, 0.7, '#d3d8dc');
      led(T, 1.6, 1.25, -4.8, '#46ff7a');
      if (green) { wire(T([-11,1.2,-4]), T([-9,3,-6]), T([-5,2.6,-5.6]), T([-3,1.2,-5.4]), '#3f7df0', 1.6); wire(T([-12,1.2,2.4]), T([-6,3.4,7.6]), T([6,3.2,7.4]), T([11.6,1.2,2.4]), '#ff5a4d', 1.6); }
      else { chip(-7.4, -5.6, 6, 1.2, 1.8, '#1f9d57'); }
      const cx = green ? -7.6 : -4.8; coil(T, [cx, green ? 1.2 : 2.6, -5.6], [cx + 0.8, 7.6, -6.4], 0.6, 6);
    }
    /* console: Basys 3 board in the middle, own boards left and right, VGA cables to both screens */
    function pongConsole() {
      ink = th.ink; lw = 0.9; const F = at(-39, TOP, 55, 0, 1.85), cs = Math.cos(0.3), sn = Math.sin(0.3), T = p => F([p[0], p[1] * cs - p[2] * sn + 0.7, p[2] * cs + p[1] * sn]), tan = '#a8a58f', blk = '#171c22', thin = 'rgba(255,255,255,.4)';
      poly([[-12,0,-4],[12,0,-4],[12,0,5],[-12,0,5]].map(F), th.shadow, 'transparent');
      const b = (x0, y0, z0, x1, y1, z1, c, st = thin) => box(T, x0, y0, z0, x1, y1, z1, c, st), top = y => plane(T, [0, y, 0], [1,0,0], [0,0,1]);
      const vga = (x, y) => { b(x - 1.5, y, -3.4, x + 1.5, y + 1.3, -2.4, '#20262d'); b(x - 1.3, y, -5.4, x + 1.3, y + 1.2, -3.4, '#2f62d9', ink); };
      wire(T([-7.4,1.8,-5.4]), T([-8,3.5,-9]), T([-13,7,-14]), [-66, 92, 29], th.cable, 2.6); wire(T([1.9,2.2,-5.4]), T([2.6,4.5,-9]), T([12,7,-14]), [-14, 92, 29], th.cable, 2.6);
      box(F, -4, 0, -3, 4, 1.6, -1.5, '#2a3038', thin); b(-11.8, 0.6, -2.8, -4.8, 0.9, 3, tan, ink); b(4.8, 0.6, -2.4, 11.8, 0.9, 3.2, tan, ink);
      vga(-7.4, 0.9); b(-11.8, 0.9, -2.4, -10.2, 2.1, -0.9, '#c9d0d6'); b(-11.8, 0.9, -0.5, -10.2, 2.1, 1, '#c9d0d6');
      line([T([-9.4,1,-1.6]), T([-10.6,7.4,-3])], '#59636f', 3.4); b(-9.2, 0.9, 0, -7.6, 1.4, 1.2, blk); b(-7, 0.9, 1, -6, 1.6, 2.4, '#e9e4cf'); led(T, -8.4, 1.1, 2.1, '#46ff7a');
      wire(T([-11.8,1.1,2.2]), T([-15,1,2.6]), T([-17,0.3,0]), T([-17,0.2,-10]), th.cable, 2);
      b(-5.5, 1.2, -3.8, 5.5, 1.5, 4.2, '#2358ab', ink);
      vga(1.9, 1.5); b(4, 1.5, -3.8, 5.1, 2.6, -2.5, '#c9d0d6'); b(-1.6, 1.5, -3.6, -0.7, 1.9, -2.9, '#c9d0d6');
      const p = top(1.52);
      textOn(p, -4.4, -1.5, 'DIGILENT', 0.75, '#f2f6fb'); textOn(p, -0.3, 2.35, 'BASYS 3', 0.66, '#f2f6fb'); textOn(p, 1.9, -1.8, 'XILINX', 0.62, '#f2f6fb');
      b(0, 1.5, -1.3, 1.7, 1.8, 0.4, blk); b(-3, 1.5, -3.1, -2, 1.8, -2.3, blk);
      [[-5.5,-2.6],[-5.5,0],[4.3,-1],[4.3,1.2]].forEach(([x, z]) => b(x, 1.5, z, x + 1.2, 2.5, z + 1.8, blk));
      /* red 7-segment display */
      b(-4, 1.5, 0.3, -0.5, 2.1, 1.9, '#d6dade', ink); const g = top(2.12); rectOn(g, -3.85, 0.42, 3.2, 1.35, '#2a1416', null); textOn(g, -2.25, 1.14, '8888', 1.35, '#ff4b45', 'center');
      [[2.9,0.9],[2.9,2.1],[2.3,1.5],[3.5,1.5],[2.9,1.5]].forEach(([x, z]) => discOn(p, x, z, 0.24, '#e6eaee', null));
      for (let i = 0; i < 16; i++) { const x = -5.2 + i * 0.66; rectOn(p, x + 0.08, 2.75, 0.3, 0.16, i % 5 === 1 ? '#7dff9a' : '#dfe6ec', null); b(x, 1.5, 3.1, x + 0.46, 2, 4.1, blk, null); rectOn(top(2.02), x + 0.06, i % 3 === 0 ? 3.15 : 3.6, 0.34, 0.42, '#d08a4a', null); }
      led(T, -4.6, 1.6, -3.3, '#ff5a4d');
      [[7.6,-1.4],[7.6,1]].forEach(([x, z]) => b(x, 0.9, z, x + 1.2, 1.4, z + 1.4, blk)); [[10,-2],[10,0.6]].forEach(([x, z]) => { b(x, 0.9, z, x + 1.3, 1.7, z + 2.2, blk); const q = top(1.72); for (let i = 0; i < 6; i++) rectOn(q, x + (i % 2 ? 0.2 : 0.55), z + 0.18 + i * 0.33, 0.5, 0.18, '#f1f4f6', null); });
      wire(T([-8.6,1.2,-0.4]), T([-8.4,6.2,-1]), T([-4.4,6,-3]), T([-3.6,1.6,-2.8]), '#ff5a4d', 1.8);
    }

    /* ---------- 3: USB-C lab power supply ---------- */
    function psu(t) {
      ink = th.ink; lw = 1; const T = at(93, TOP, 54, -0.12, 1.14); shadow(68, 40, 120, 76);
      prism(T, [[0,13],[3,14],[25,4],[27,3],[27,-11],[0,-11]], -21, 21, '#9aa1ad');
      const v = norm([0,-22,10]), n = norm([0,10,22]), f = plane(T, [-21, 25.02, 4.05], [1,0,0], v), on = (a, b) => add(add([-21,25,4], [1,0,0], a), v, b);
      const soft = 'rgba(255,255,255,.5)', lift = h => plane(T, add([-21,25,4], n, h), [1,0,0], v);
      /* seam between the back shell and the front, on the side you can see and over the top */
      line([T([-21,27.05,-3]), T([21,27.05,-3])], soft);
      for (const sd of [-1, 1]) if (dot(sub(T([sd,0,0]), T([0,0,0])), sub(cam.eye, T([21 * sd, 10, 0]))) > 0) { const q = plane(T, [21.05 * sd, 27, -3], [0,0,1], [0,-1,0]); line([q(0,0), q(0,27)], soft);
        if (sd < 0) { rectOn(q, 11.4, 21.4, 3.2, 1.5, '#15191e'); rectOn(q, 12, 21.9, 2, 0.5, '#c4cad0', null); } }
      rectOn(f, 0, 0, 42, 24.1, '#565c69');
      /* LCD */
      rectOn(f, 3.7, 2.6, 23.9, 9.9, '#0c0f14'); rectOn(f, 5.6, 4, 20, 7.1, '#1c48d8', '#0a1c5c');
      const amp = (0.5 + 0.003 * Math.sin(t * 1.3)).toFixed(3), txt = '#eaf2ff';
      textOn(f, 6.3, 6, '12.00V ' + amp + 'A', 2.35, txt); textOn(f, 6.3, 8.3, 'CH1 ON  CH2 OFF', 1.95, '#b9ceff'); textOn(f, 6.3, 10.1, 'LIMIT 1.00A', 1.6, '#b9ceff');
      /* four red buttons */
      [[34.8,3.2],[31.8,6.2],[37.8,6.2],[34.8,9.2]].forEach(([a, b]) => { discOn(lift(0.05), a, b, 1.75, '#2a2e36', null); cyl(T, on(a, b), n, 1.4, 0.9, '#a32424', '#e0403a'); });
      /* two knobs on a silver dial with marks */
      [[31.2,14.6,0.15],[38.4,14.6,-0.6]].forEach(([a, b, g]) => {
        cyl(T, on(a, b), n, 3.15, 0.35, '#aeb5be', '#d9dee3'); const q = lift(0.42), top = lift(3.05);
        for (let i = 0; i < 11; i++) { const w = -2.4 + i * 0.48; line([q(a + 2.5 * Math.sin(w), b - 2.5 * Math.cos(w)), q(a + 3 * Math.sin(w), b - 3 * Math.cos(w))], '#30363e', 0.9); }
        cyl(T, add(on(a, b), n, 0.35), n, 2.25, 2.65, '#1b2026', '#3a424d');
        for (let i = 0; i < 18; i++) { const w = i / 18 * TAU; line([top(a + 1.75 * Math.sin(w), b - 1.75 * Math.cos(w)), top(a + 2.2 * Math.sin(w), b - 2.2 * Math.cos(w))], '#15191e', 0.8); }
        discOn(top, a, b, 1.55, '#59636f', null); line([top(a, b), top(a + 2.1 * Math.sin(g), b - 2.1 * Math.cos(g))], '#ffffff', 2); });
      /* power switch, its two lights, USB-A */
      rectOn(f, 2, 17.5, 2.9, 4.6, '#d9dee3'); rectOn(f, 2.6, 18.1, 1.7, 3.4, '#14181d', null); rectOn(f, 2.6, 18.1, 1.7, 1.6, '#3a424d', null); line([f(3.45, 18.5), f(3.45, 19.3)], '#ffffff', 1.2);
      const lamp = (a, b, c) => { discOn(f, a, b, 0.78, '#20252c', null); discOn(f, a, b, 0.55, c, null); };
      lamp(7.1, 18.5, '#4dff88'); lamp(7.1, 21, '#ff5548');
      rectOn(f, 9.4, 18.7, 4.6, 2.3, '#c4cad0'); rectOn(f, 9.9, 19.1, 3.6, 1.5, '#14181d', null); rectOn(f, 10.2, 19.8, 3, 0.5, '#f1f4f6', null);
      /* two output channels: minus, status lights, plus */
      [17.3, 28.9].forEach((a, i) => {
        rectOn(f, a, 17.9, 11.2, 5.5, null, soft, 0.9);
        lamp(a + 5.6, 19.4, i ? '#2c6b44' : '#4dff88'); lamp(a + 5.6, 21.8, i ? '#ff5548' : '#7a2b28');
        [[2.4, '#20252c', '#0f1215'], [8.8, '#b32824', '#e0332d']].forEach(([d, side, cap]) => { cyl(T, on(a + d, 20.6), n, 1.75, 1.5, side, cap); discOn(lift(1.55), a + d, 20.6, 0.95, '#0f1215', null); discOn(lift(1.56), a + d, 20.6, 0.62, '#e8bd55', null); }); });
    }

    /* ---------- 6: LED cube from 2021: 64 red LEDs on a prototype board, an Arduino underneath ---------- */
    function cube(t) {
      ink = th.ink; lw = 0.9; const T = at(-132, TOP, 46, 0.2, 1.75), thin = 'rgba(255,255,255,.4)', steel = '#b9a98f';
      poly([[-9,0,-5],[9,0,-5],[9,0,6],[-9,0,6]].map(T), th.shadow, 'transparent');
      wire(T([-4,0.8,-3]), T([-6,1.5,-9]), T([-12,1,-12]), T([-15,0.2,-20]), '#3b78c9', 2.6);
      box(T, -5, 0.2, -3.4, 3, 1, 3, '#1d6fa5');
      box(T, -8.6, 1.2, -5, 8.6, 1.5, 5, '#168a50');
      const p = plane(T, [0, 1.52, 0], [1,0,0], [0,0,1]);
      for (let i = 0; i < 24; i++) for (let k = 0; k < 13; k++) discOn(p, -7.3 + i * 0.62, -3.9 + k * 0.65, 0.13, '#a9d9bd', null);
      for (let k = 0; k < 13; k++) { rectOn(p, -8.4, -4.2 + k * 0.65, 0.6, 0.35, '#cfe3d6', null); rectOn(p, 7.8, -4.2 + k * 0.65, 0.6, 0.35, '#cfe3d6', null); }
      for (const z of [-2.7, 1.5]) { box(T, -3.9, 1.5, z - 0.6, -2.7, 2.4, z + 2, '#171c22', thin);
        for (let i = 0; i < 6; i++) line([p(-2.3, z - 0.4 + i * 0.42), p(-0.9, z - 0.4 + i * 0.42)], '#d9a566', 1.8); }
      box(T, -7.4, 1.5, 1.4, -5.6, 2.8, 3.1, '#2358ab'); cyl(T, [-6.5,2.8,2.25], [0,1,0], 0.6, 0.7, '#2f62d9'); cyl(T, [-6.5,3.5,2.25], [0,1,0], 0.35, 1.1, '#f4f7fa');
      box(T, -7, 1.5, 3.7, -6, 2, 4.7, '#2a3038', thin); discOn(plane(T, [0, 2.03, 0], [1,0,0], [0,0,1]), -6.5, 4.2, 0.3, '#59636f', null);
      const X = i => 0.7 + i * 2.15, Z = k => -3.4 + k * 2.2, Y = l => 3.1 + l * 2.5, idx = [0, 1, 2, 3];
      for (const i of idx) for (const k of idx) box(T, X(i) - 0.16, 1.5, Z(k) - 0.16, X(i) + 0.16, 2.4, Z(k) + 0.16, '#171c22', null);
      /* one plane of light travels through the cube while playing */
      const st = (Math.floor(t * 3) + 2) % 12, axis = Math.floor(st / 4), pos = st % 4, items = [];
      for (const i of idx) for (const k of idx) { items.push([T([X(i), 6, Z(k) - 0.4]), () => line([T([X(i),2.4,Z(k)]), T([X(i),Y(3),Z(k)])], steel, 0.8)]); }
      for (const l of idx) for (const a of idx) { items.push([T([X(1.5), Y(l), Z(a) - 0.5]), () => line([T([X(0),Y(l),Z(a)]), T([X(3),Y(l),Z(a)])], steel, 0.8)]); items.push([T([X(a), Y(l), Z(1.5) - 0.5]), () => line([T([X(a),Y(l),Z(0)]), T([X(a),Y(l),Z(3)])], steel, 0.8)]); }
      for (const i of idx) for (const k of idx) for (const l of idx) {
        const c = [X(i), Y(l), Z(k)], lit = [i, l, k][axis] === pos;
        items.push([T(c), () => { const A = P(T(c)), B = P(T([c[0], c[1] + 0.85, c[2]])), px = Math.max(1.2, Math.hypot(...[0, 1].map(d => P(T([c[0] + 0.72, c[1], c[2]]))[d] - A[d])));
          ctx.save(); ctx.lineCap = 'round';
          const stroke = (col, w, al = 1) => { ctx.globalAlpha = al; ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); };
          if (lit) stroke('#ff3b30', px * 2.4, 0.22); stroke(lit ? '#ff4436' : '#a32228', px); if (lit) stroke('#ffd2c2', px * 0.4); ctx.restore(); }]);
      }
      sorted(items);
    }

    /* ---------- 4: micromouse driving under the desk ---------- */
    const track4 = (() => {
      const c = [[-100,128],[-46,128],[-46,74],[14,74],[14,128],[84,128],[84,30],[-100,30]], R = 10, out = [];
      c.forEach((p, i) => { const a = c[(i + c.length - 1) % c.length], b = c[(i + 1) % c.length];
        const u = norm([a[0]-p[0], 0, a[1]-p[1]]), v = norm([b[0]-p[0], 0, b[1]-p[1]]);
        const s = [p[0]+u[0]*R, p[1]+u[2]*R], e = [p[0]+v[0]*R, p[1]+v[2]*R];
        for (let k = 0; k <= 10; k++) { const t = k / 10, q = 1 - t; out.push([q*q*s[0]+2*q*t*p[0]+t*t*e[0], q*q*s[1]+2*q*t*p[1]+t*t*e[1]]); } });
      out.push(out[0]); const len = [0]; for (let i = 1; i < out.length; i++) len.push(len[i-1] + Math.hypot(out[i][0]-out[i-1][0], out[i][1]-out[i-1][1]));
      const L = len[len.length - 1];
      return { pts: out, L, pos(s) { s = ((s % L) + L) % L; let i = 1; while (len[i] < s) i++; const k = (s - len[i-1]) / ((len[i] - len[i-1]) || 1), a = out[i-1], b = out[i];
        return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]; } };
    })();
    const mousePos = t => { const s = 95 + t * 26, a = track4.pos(s - 4), b = track4.pos(s + 4), c = track4.pos(s); return { s, x: c[0], z: c[1], h: Math.atan2(b[0]-a[0], b[1]-a[1]) }; };
    function mouseTrail(t) {
      line(track4.pts.map(p => [p[0], 0.2, p[1]]), th.trail, 1.2, [5, 6]);
      const s = mousePos(t).s; line(Array.from({ length: 24 }, (_, i) => { const p = track4.pos(s - 90 + i * 3.6); return [p[0], 0.3, p[1]]; }), '#ff5a4d', 2);
    }
    /* drawn after the real robot: Nucleo board across the chassis, driver boards upright behind it,
       standing motors with red hubs, and four infrared sensors along the front */
    function mouse(t) {
      ink = th.ink; lw = 0.9; const m = mousePos(t), K = 1.75, T = at(m.x, 0, m.z, m.h, K), blk = '#1c2127', thin = 'rgba(255,255,255,.45)';
      poly([[-11,0.1,-14],[11,0.1,-14],[11,0.1,16],[-11,0.1,16]].map(T), th.shadow, 'transparent');
      const near = s => dot(sub(T([s,5,-7]), T([0,5,-7])), sub(cam.eye, T([9*s,5,-7]))) > 0;
      const wheel = s => () => { cyl(T, [7.8 * s, 5, -7], [s,0,0], 5, 3.2, '#171b20', '#23292f');
        if (near(s)) { const c = T([11.05 * s, 5, -7]), ax = sub(T([12 * s, 5, -7]), c); poly(ring(c, ax, 4.2 * K), '#101317', thin); poly(ring(c, ax, 3.3 * K), '#e2352f', thin); poly(ring(c, ax, 2.2 * K), '#c92a26', null); line([c, T([12.6 * s, 5, -7])], '#d5dbe0', 2); } };
      const SENS = [[-9, 0.55], [-5, 0], [5, 0], [9, -0.55]].map(([x, a]) => { const q = at(x, 0, 12.6, -a); return { x, f: p => T(q(p)) }; });
      SENS.forEach(({ f }) => line([f([0,5.4,1.6]), f([0,2,15])], 'rgba(255,90,77,.75)', 1.2, [2, 3]));
      [-1, 1].filter(s => !near(s)).forEach(s => wheel(s)());
      box(T, -7.2, 2, -13, 7.2, 3.4, -1.5, blk);
      slab(T, [[-10.8,-2],[10.8,-2],[10.8,13],[9,15],[-9,15],[-10.8,13]], 2, 3.4, blk);

      const motor = s => [T([5.6 * s, 8, -11.4]), () => {
        box(T, 5.6 * s - 2.4, 3.4, -13, 5.6 * s + 2.4, 5.6, -9.6, blk);
        cyl(T, [5.6 * s, 5.6, -11.4], [0,1,0], 2, 6.4, '#bcc5cd', '#dfe5ea'); cyl(T, [5.6 * s, 12, -11.4], [0,1,0], 1.8, 1.3, '#f4f7fa', '#ffffff');
        wire(T([5.2 * s, 13.2, -11.4]), T([4.6 * s, 20, -14]), T([1 * s, 20, -12]), T([2.4 * s, 14, -8.8]), '#ff5a4d', 1.7); wire(T([6 * s, 13.2, -11.6]), T([6.4 * s, 21.5, -15]), T([2.6 * s, 21, -12]), T([3.6 * s, 14, -8.8]), th.cable, 1.7); }];
      /* upright boards; the side towards the viewer gets the parts */
      const board = (z, x0, x1, y0, y1, col, parts) => [T([0, 9, z]), () => { box(T, x0, y0, z - 0.25, x1, y1, z + 0.25, col);
        const front = dot(sub(T([0,9,z+1]), T([0,9,z])), sub(cam.eye, T([0,9,z]))) > 0, p = plane(T, [0, y1, z + (front ? 0.3 : -0.3)], [front ? 1 : -1,0,0], [0,-1,0]);
        parts.forEach(([a, b, w, h, c]) => rectOn(p, a, b, w, h, c, null)); }];
      const gold = '#e6c367', pins = (x0, n, y, step = 0.95) => Array.from({ length: n }, (_, i) => [x0 + i * step, y, 0.4, 0.6, gold]);
      const nucleo = [T([0, 9.6, 1]), () => {
        box(T, -9.8, 8.4, -3.6, 9.8, 9, 5, '#f3f6f9'); const p = plane(T, [0, 9.03, 0.7], [1,0,0], [0,0,1]);
        [[-8,-2.2,3,0.3],[-3.6,2,2.6,0.3],[5.6,1.9,3,0.3],[2.2,-2.3,2,0.3]].forEach(q => rectOn(p, ...q, '#2f62c9', null));
        [[-4.6,0,0.9],[-5.6,0.9,0.55],[-5.6,-0.9,0.55],[-3.7,0.9,0.55],[-3.7,-0.9,0.55]].forEach(q => discOn(p, ...q, '#1f4fb0', null));
        poly([[-2.2,0],[0,-2],[2.2,0],[0,2]].map(q => p(q[0], q[1])), '#1a1f25', thin); 
        rectOn(p, 3, -1.5, 1.6, 2, '#1a1f25', null); rectOn(p, 5.4, -1.6, 1.5, 1.2, '#e8b73a', null); rectOn(p, 5.4, 0.2, 1.8, 1.1, '#1a1f25', null); rectOn(p, 8, -0.8, 1.1, 1.6, '#c4cad0', null);
        box(T, -10.3, 9, -0.6, -8.4, 9.9, 2, '#cfd6dc', thin);
        for (const z of [-3.2, 4]) { box(T, -7.6, 9, z - 0.45, 8.6, 10, z + 0.45, '#14181d', thin); for (let i = 0; i < 15; i++) { const x = -7 + i * 1.07; line([T([x,10,z]), T([x,11.6,z])], gold, 1.3); } } }];
      const battery = [T([0, 5, 1]), () => { box(T, -9.4, 3.4, -2.8, 9.4, 7.8, 4.4, '#aab3bc'); box(T, -9.6, 3.4, -2.9, -7, 7.9, 4.5, '#262c33'); box(T, 7, 3.4, -2.9, 9.6, 7.9, 4.5, '#262c33'); }];
      const caster = [T([0, 4, 10]), () => { cyl(T, [0, 3.4, 10], [0,1,0], 3, 1.5, blk, '#2a3037'); cyl(T, [0, 4.9, 10], [0,1,0], 1.2, 0.8, '#b9c2ca', '#e3e8ec'); }];
      const sensor = ({ x, f }) => [f([0, 7, 0]), () => {
        const front = dot(sub(f([0,6,2]), f([0,6,0])), sub(cam.eye, f([0,6,0]))) > 0;
        const pcb = () => { box(f, -1.5, 3.4, -2.1, 1.5, 11, -1.6, '#2b3540', thin); }, plug = () => box(f, -1.3, 9.4, -1.6, 1.3, 12, 0.3, '#f4f7fa');
        const body = () => { box(f, -1.7, 3.4, -1.6, 1.7, 9, 1.5, blk); const p = plane(f, [0, 9, 1.55], [1,0,0], [0,-1,0]); if (front) { rectOn(p, -1.2, 0.7, 2.4, 4.4, '#0b0e11', thin); discOn(p, 0, 1.9, 0.8, '#59636f', thin); discOn(p, 0, 4, 0.8, '#59636f', thin); } };
        if (front) { pcb(); plug(); body(); } else { body(); plug(); pcb(); } }];
      sorted([ ...[-1, 1].map(motor), ...[-1, 1].filter(near).map(s => [T([9.5 * s, 5, -7]), wheel(s)]),
        board(-9, -6, 6, 3.4, 14, '#1f8f52', [[-5,1,2.2,2.2,'#14181d'],[-1.4,1.4,2.6,1.6,'#14181d'],[2.6,1,2,2.6,'#14181d'],...pins(-5, 11, 9)]),
        board(-7, -6, 6, 3.4, 13.4, '#27a762', [[-4.6,1.2,2.6,1.8,'#14181d'],[1,1.2,3.4,1.8,'#14181d'],...pins(-5, 11, 8.6)]),
        board(-5, -5, 5, 4.4, 14.4, '#c9342f', [[-1.6,2.6,3.2,2.6,'#14181d'],...pins(-4.4, 10, 0.4),...pins(-4.4, 10, 8.6)]),
        [T([0, 6.5, 0.8]), () => { battery[1](); nucleo[1](); }], caster, ...SENS.map(sensor) ]);
    }

    /* ---------- 5: caps on the printed rack ---------- */
    const CAPS = [
      ['#f08a24:#fff','#26365c:#e9d9a8','#4a5c80:#d08a4a','#2f86b8:#123a5c','#1c2436:#fff','#23272e:#4aa8d8','#1b2232:#d8322f','#f3f1ea:#1c2436','#f3f4f6:#2a50a0'],
      ['#22304f:#f0c23a','#1f7f62:#fff','#26304a:#fff','#1e2742:#cfd6dc','#f2a0b4:#c8506e','#17593f:#ffd04a','#efe3cc:#b8923f','#4d5a75:#fff','#8d96a3:#2b323b'],
      ['#1f9068:#f0c23a','#20242b:#b98a5c','#9c1f2e:#f0b52a','#2a5a4a:#15382d','#b9b2a6:#fff','#efcf9f:#d8722f','#7b8462:#fff','#a9ccd6:#22304f']
    ];
    const BRIM = { '#b9b2a6': '#c98d3f', '#efcf9f': '#f0bcbc', '#1f9068': '#d8322f' };
    function cap(x, y, spec) {
      const [col, badge] = spec.split(':'), rx = 10, ry = 10.5, rz = 9, zc = 10, pts = [];
      for (let i = 0; i <= 6; i++) for (let j = 0; j < 14; j++) { const e = i / 6 * Math.PI / 2, a = j / 14 * TAU; pts.push([x + rx * Math.cos(e) * Math.cos(a), y + ry * Math.sin(e), zc + rz * Math.cos(e) * Math.sin(a)]); }
      hull(pts, shade(col, 0.98));
      const surf = (a, e) => [x + rx * Math.cos(e) * Math.sin(a), y + ry * Math.sin(e), zc + rz * Math.cos(e) * Math.cos(a)];
      for (const a of [-0.75, 0.75]) line(Array.from({ length: 9 }, (_, i) => surf(a, i / 8 * Math.PI / 2)), th.seam, 0.8);
      poly(Array.from({ length: 16 }, (_, i) => surf(0.34 * Math.cos(i / 16 * TAU), 0.5 + 0.24 * Math.sin(i / 16 * TAU))), badge, null);
      const inn = [], out = []; for (let i = 0; i <= 14; i++) { const a = Math.PI * i / 14, s = Math.sin(a), c = Math.cos(a); inn.push([x + 9.8 * c, y + 0.6 + 0.8 * s, zc + 8.8 * s]); out.push([x + 11 * c, y - 0.6 - 5.4 * s, zc + 2 + 17 * s]); }
      poly(inn.concat(out.reverse()), shade(BRIM[col] || col, 0.8));
    }
    function hats() {
      ink = th.ink; lw = 1; const dx = HX(), R = p => [p[0] + dx, p[1] + HY(), p[2]];
      [164, 190, 216].forEach((x, c) => {
        box(R, x - 1.6, 66 + (c === 2 ? 17 : 0), 0, x + 1.6, 222, 2, '#2c66c9');
        box(R, x - 2, 230, 0, x + 2, 233, 20, '#2c66c9'); box(R, x - 2, 214, 17, x + 2, 230, 20, '#2c66c9'); box(R, x - 2, 214, 0, x + 2, 217, 20, '#2c66c9'); 
        const list = CAPS[c]; for (let i = list.length - 1; i >= 0; i--) cap(x + dx, 198 + HY() - i * 16, list[i]);
      });
    }

    /* ---------- everyday things on the desk: same quiet lines as the furniture ---------- */
    const quiet = () => { ink = th.propInk; lw = 0.9; };
    const flat = (T, x0, z0, x1, z1, y = 0) => poly([[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1]].map(T), th.shadow, 'transparent');
    function keyboard() {
      quiet(); const T = at(-40, TOP, 77, 0.04), c = th.prop; flat(T, -18, -6, 19, 9);
      prism(T, [[0,-6.5],[2.6,-6.5],[1.4,6.5],[0,6.5]], -18, 18, c);
      const p = plane(T, [-18, 2.68, -6.5], [1,0,0], norm([0,-1.2,13]));
      for (let j = 0; j < 4; j++) for (let i = 0; i < 14; i++) rectOn(p, 0.9 + i * 2.45, 0.8 + j * 2.35, 2.05, 1.95, th.propLite, null);
      rectOn(p, 0.9, 10.2, 6.9, 1.95, th.propLite, null); rectOn(p, 8.3, 10.2, 16.6, 1.95, th.propLite, null); rectOn(p, 25.4, 10.2, 9.3, 1.95, th.propLite, null);
    }
    function deskMouse() {
      quiet(); const T = at(27, TOP, 77, -0.12), pts = []; 
      poly([[-11,0.1,-10],[11,0.1,-10],[11,0.1,10],[-11,0.1,10]].map(T), th.chair, ink);
      for (let i = 0; i <= 4; i++) for (let k = 0; k < 16; k++) { const e = i / 4 * Math.PI / 2, a = k / 16 * TAU; pts.push(T([3.4 * Math.cos(e) * Math.cos(a), 0.3 + 3.6 * Math.sin(e), 5.6 * Math.cos(e) * Math.sin(a)])); }
      hull(pts, th.propLite); const on = z => T([0, 0.35 + 3.6 * Math.sqrt(Math.max(0, 1 - z * z / 31.4)), z]);
      line([-5.2,-4,-3,-2,-1,0].map(on)); line([on(-3.8), on(-2.4)], ink, 2.4);
    }
    /* Bambu Lab A1: base with touch screen, moving bed, Z columns with lead screws, X gantry with tool head, spool on top */
    function printer(t) {
      quiet(); const T = at(-181, TOP, 50, 0.3, 1.04), c = th.prop, l = th.propLite, hi = th.propHi, soft = th.pegs, hx = 7 * Math.sin(t * 1.7), bz = 3 * Math.sin(t * 1.1);
      const front = (y, z) => plane(T, [0, y, z], [1,0,0], [0,-1,0]), face = (x, y, z, rad, col, st) => poly(ring(T([x,y,z]), sub(T([x+1,y,z]), T([x,y,z])), rad * 1.04), col, st);
      flat(T, -21, -19, 22, 22);
      [[-16,-14],[16,-14],[-16,14],[16,14]].forEach(([x, z]) => cyl(T, [x, 0, z], [0,1,0], 2, 1, c));
      box(T, -19, 1, -17, 19, 6, 17, c); box(T, -18, 6, -16, 18, 6.7, 16, l);
      let p = front(6, 17.05); line([p(-19, 1.4), p(8, 1.4)], soft); textOn(p, -17, 3.2, 'Bambu Lab', 2.1, th.propInk); for (let i = 0; i < 5; i++) line([p(-3 + i * 1.3, 2.2), p(-3 + i * 1.3, 4.2)], soft);
      /* spool holder and spool */
      box(T, -1.4, 45.5, -9, 1.4, 53, -5, c); cyl(T, [-5, 52, -7], [1,0,0], 10, 1, c, l); cyl(T, [-4, 52, -7], [1,0,0], 8.4, 6, hi, hi); cyl(T, [2, 52, -7], [1,0,0], 10, 1, c, l);
      face(3.05, 52, -7, 8.2, null, soft); face(3.05, 52, -7, 2.8, c, ink);
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; poly(ring(T([3.05, 52 + 5.4 * Math.sin(a), -7 + 5.4 * Math.cos(a)]), sub(T([4,52,-7]), T([3,52,-7])), 1.5), c, soft); }
      /* columns, lead screws, top beam */
      for (const x of [-16.5, 16.5]) { box(T, x - 2.2, 6.7, -10, x + 2.2, 42, -4, c); p = front(42, -3.95); line([p(x - 1, 1), p(x - 1, 34)], soft); line([p(x + 1, 1), p(x + 1, 34)], soft);
        for (let y = 2; y < 34; y += 1.6) line([p(x - 0.7, y), p(x + 0.7, y + 0.8)], soft, 0.8); }
      box(T, -19.5, 42, -10.5, 19.5, 46, -3.5, l); p = front(46, -3.45); textOn(p, 0, 2.1, 'A1', 2.6, th.propInk, 'center'); line([p(-18, 3.4), p(18, 3.4)], soft);
      /* bed: carriage, plate with handle, grid, and a print in progress */
      box(T, -5, 6.7, -14 + bz, 5, 7.5, 14 + bz, c); box(T, -13.4, 7.6, -13.4 + bz, 13.4, 8.6, 13.4 + bz, l); box(T, -4, 7.8, 13.4 + bz, 4, 8.4, 15 + bz, l);
      p = plane(T, [0, 8.65, bz], [1,0,0], [0,0,1]); for (let k = -10; k <= 10; k += 4) { line([p(k, -12.4), p(k, 12.4)], soft, 0.7); line([p(-12.4, k), p(12.4, k)], soft, 0.7); }
      for (let i = 0; i < 6; i++) cyl(T, [0, 8.6 + i * 1, 1.5 + bz], [0,1,0], 4.2 - 1.1 * Math.sin(i / 5 * Math.PI), 1, hi, hi);
      /* X gantry with belt and end blocks */
      box(T, -20, 19.5, -4, 20, 23.5, -1, l); p = front(23.5, -0.95); line([p(-19, 1.2), p(19, 1.2)], soft); line([p(-19, 2.8), p(19, 2.8)], soft);
      box(T, -22, 17.5, -8, -18, 26, 0, c); box(T, 18, 17.5, -8, 22, 26, 0, c); discOn(front(26, 0.05), 20, 4.2, 1.2, l, ink); discOn(front(26, 0.05), -20, 4.2, 1.2, l, ink);
      /* tool head */
      hull([[hx-1.6,17.4,1.4],[hx+1.6,17.4,1.4],[hx+1.6,17.4,4.4],[hx-1.6,17.4,4.4],[hx,14.7,2.9]].map(T), c);
      box(T, hx - 4.4, 17.2, -1, hx + 4.4, 28.6, 6.6, hi); p = front(28.6, 6.65);
      rectOn(p, hx - 3.6, 0.8, 7.2, 9.8, null, soft); discOn(p, hx, 6.8, 2.7, c); discOn(p, hx, 6.8, 1.9, null, soft); discOn(p, hx, 6.8, 0.7, l); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; line([p(hx + 0.7 * Math.cos(a), 6.8 + 0.7 * Math.sin(a)), p(hx + 2.4 * Math.cos(a + 0.5), 6.8 + 2.4 * Math.sin(a + 0.5))], ink); }
      rectOn(p, hx - 2.2, 1.7, 4.4, 1, c, null);
      /* filament tube and cable */
      wire(T([hx,28.6,2]), T([hx + 1,44,12]), T([5,60,8]), T([1,61.5,-6]), ink, 1.8); wire(T([hx + 2.6,28.6,0]), T([hx + 14,40,4]), T([25,30,-4]), T([18,6.7,-13]), ink, 2.2);
      /* touch screen on the front right */
      box(T, 8.4, 1.6, 17, 18.6, 9, 18.8, l); p = front(9, 18.85); rectOn(p, 9.1, 0.8, 8.8, 5.6, th.mesh); rectOn(p, 9.8, 1.5, 3, 2.6, hi, null); [0, 1].forEach(k => rectOn(p, 13.6, 1.6 + k * 1.3, 3.4, 0.6, hi, null)); line([p(9.8, 5.3), p(17, 5.3)], soft, 1.6); line([p(9.8, 5.3), p(14.2, 5.3)], ink, 1.6);
    }
    function mug() { quiet(); const T = at(46, TOP, 36); flat(T, -4, -4, 7, 5); line(Array.from({ length: 9 }, (_, i) => { const a = -1.4 + i * 0.35; return T([3.6 + 3 * Math.cos(a), 5 + 3 * Math.sin(a), 0]); }), ink, 2);
      cyl(T, [0,0,0], [0,1,0], 4, 9.5, th.prop, th.propLite); poly(ring([0,9.6,0], [0,1,0], 3.2).map(T), th.mesh); }
    function pens() { quiet(); const T = at(58, TOP, 22); [[-1.5,-1,-4,21],[1,0,3,22],[0,1.5,1,19]].forEach(([x, z, dx, h]) => line([T([x,5,z]), T([x+dx,h,z])], ink, 2)); cyl(T, [0,0,0], [0,1,0], 3.8, 11, th.prop, th.propLite); }
    function notebook() { quiet(); const T = at(56, TOP, 74, 0.18); flat(T, -7, -9, 9, 11); box(T, -7.5, 0, -10, 7.5, 1.4, 10, th.propLite); const p = plane(T, [0,1.45,0], [1,0,0], [0,0,1]); line([p(-5.6,-10), p(-5.6,10)]); cyl(T, [4.5, 2, -6], [-0.25,0,1], 0.5, 13, th.prop); }

    /* ---------- office chair in the foreground, seen from behind ---------- */
    function chair() {
      const T = at(6, 0, 246, 0.42, 1.12), c = th.chair, lite = th.chairLite, e = th.chairInk; ink = e; lw = 1;
      const round = (hw, hh, rad) => { const o = []; [[1,1],[-1,1],[-1,-1],[1,-1]].forEach(([sx, sy], q) => { for (let i = 0; i <= 5; i++) { const a = (q + i / 5) * Math.PI / 2; o.push([sx * (hw - rad) + rad * Math.cos(a), sy * (hh - rad) + rad * Math.sin(a)]); } }); return o; };
      poly(ring([0,0.1,0], [0,1,0], 33).map(T), th.shadow, 'transparent');
      /* five-star base with castors */
      sorted(Array.from({ length: 5 }, (_, i) => { const a = i / 5 * TAU + 0.3, dx = Math.cos(a), dz = Math.sin(a), q = [-dz, 0, dx], tip = [dx * 30, 0, dz * 30];
        return [T(tip), () => {
          cyl(T, add([tip[0], 3.4, tip[2]], q, -2), q, 3.4, 4, c, c);
          const w = (p, k, y) => [add([p[0], y, p[2]], q, k), add([p[0], y, p[2]], q, -k)];
          hull([...w([0,0,0], 3.4, 13), ...w([0,0,0], 3.4, 8), ...w(tip, 1.8, 9), ...w(tip, 1.8, 6.4)].map(T), lite); }]; }));
      cyl(T, [0,9,0], [0,1,0], 4, 14, c); cyl(T, [0,23,0], [0,1,0], 2.4, 18, lite); box(T, -9, 40, -9, 9, 44, 10, c);
      const arm = s => () => { box(T, s * 27 - 1.6, 45, -3, s * 27 + 1.6, 67, 5, c); box(T, s * 27 - 3.6, 67, -16, s * 27 + 3.6, 70.5, 13, lite); };
      const seat = () => { const o = round(25, 24, 9), lay = y => o.map(p => T([p[0], y, p[1] - 2])); hull(lay(44).concat(lay(52)), shade(c, 0.85)); poly(lay(52), shade(c, 1.25)); };
      /* curved mesh back */
      const bz = (x, y) => 25 + (y - 84) * 0.13 - 5 * (x / 22) * (x / 22), B = (x, y, d = 0) => T([x, y, bz(x, y) + d]);
      const back = () => {
        const o = round(22, 29, 10).map(p => [p[0] * (p[1] > 0 ? 0.93 : 1), p[1] + 86]), i = round(18, 25, 8).map(p => [p[0] * (p[1] > 0 ? 0.93 : 1), p[1] + 86]);
        hull(o.map(p => B(p[0], p[1], -4)).concat(o.map(p => B(p[0], p[1]))), shade(c, 0.8));
        poly(o.map(p => B(p[0], p[1])), lite); poly(i.map(p => B(p[0], p[1], 0.1)), th.mesh, e, 0.8);
        for (let y = 66; y < 110; y += 4) line(Array.from({ length: 9 }, (_, k) => B(-16.4 + k * 4.1, y, 0.2)), th.meshLine, 0.7);
        box(T, -12, 78, 25, 12, 82, 28, c); box(T, -3, 42, 21, 3, 82, 29, lite); };
      const parts = [[T([0,48,-2]), seat], [T([-27,58,0]), arm(-1)], [T([27,58,0]), arm(1)]];
      seat(); sorted(parts.slice(1)); back();
    }

    /* ---------- one frame ---------- */
    const as = (id, fn) => { const prev = track; track = bounds[id] || (bounds[id] = []); fn(); track = prev; };
    /* closed cabinet for future designs, with a sign hanging on the doors */
    function cabinet(t) {
      quiet(); const x = X0 + 46, z0 = 206, z1 = 288, top = 176, mid = (z0 + z1) / 2, soft = th.pegs;
      flat(I, X0, z0 - 3, x + 6, z1 + 3);
      box(I, X0 + 1, 0, z0 + 2, x - 3, 7, z1 - 2, th.mesh); box(I, X0 + 1, 7, z0, x, top, z1, th.chair); box(I, X0 + 1, top, z0 - 1.5, x + 1.5, top + 4, z1 + 1.5, th.propLite);
      const p = plane(I, [x + 0.05, top, z1], [0,0,-1], [0,-1,0]);
      for (const a of [2, 42]) { rectOn(p, a, 3, 38, 163, th.prop, ink); rectOn(p, a + 5, 9, 28, 62, null, soft); rectOn(p, a + 5, 78, 28, 82, null, soft);
        for (const y of [16, 150]) rectOn(p, a === 2 ? 1.2 : 79.2, y, 1.6, 7, th.propLite, ink); }
      for (const a of [-3.4, 3.4]) box(I, x, 84, mid - a - 0.7, x + 2, 104, mid - a + 0.7, th.propHi);
      /* the sign swings a little while the room is playing */
      const w = 0.05 * Math.sin(t * 1.6), cs = Math.cos(w), sn = Math.sin(w), q = plane(I, [x + 2.6, 150, mid], [0,-sn,-cs], [0,-cs,sn]);
      line([q(-22, 15), q(0, 0), q(22, 15)], th.ink, 1.3); discOn(q, 0, 0, 1.2, th.ink, null);
      poly([q(-31, 15), q(31, 15), q(31, 39), q(-31, 39)], '#f2e6c9', '#fff8e6'); rectOn(q, -29.4, 16.6, 58.8, 20.8, null, '#8a6a2c', 0.9);
      textOn(q, 0, 23.6, 'COMING SOON', 7.8, '#2b2110', 'center'); textOn(q, 0, 32, 'future designs', 5, '#6a5120', 'center');
      ink = th.ink; lw = 1;
    }
    function scene(t) {
      bounds = {}; track = null; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      room(); as('hats', hats); deskBack(); mouseTrail(t); as('mouse', () => mouse(t)); deskFront();
      sorted([
        [[-184, 90, 138], () => as('asml', asml)],
        [[-76, 110, 30], () => as('pong', () => monitor(-76, 0.12, t, false))],
        [[-2, 110, 30], () => as('pong', () => monitor(-2, -0.12, t, true))],
        [[-74, 80, 70], () => as('pong', () => bat(-75, 73, 0.1, true))],
        [[-39, 82, 55], () => as('pong', pongConsole)],
        [[-6, 80, 70], () => as('pong', () => bat(-4, 73, -0.1, false))],
        [[92, 90, 56], () => as('psu', () => psu(t))], [[-132, 88, 46], () => as('cube', () => cube(t))],
        [[-181, 95, 50], () => printer(t)], [[-40, 79, 77], keyboard], [[27, 79, 77], deskMouse], [[46, 82, 36], mug], [[-214, 90, 246], () => cabinet(t)], [[58, 84, 22], pens], [[56, 79, 74], notebook]
      ]);
      /* the chair makes way when the camera walks up to a project */
      const a = clamp(1 - ease(fly) * 2.2, 0, 1); if (a > 0) { ctx.save(); ctx.globalAlpha = a; chair(); ctx.restore(); }
    }

    /* ---------- labels, list and info panel ---------- */
    const layer = document.getElementById('spots'), list = document.getElementById('list'), panel = document.getElementById('panel'), els = {};
    PROJECTS.forEach(p => {
      const b = document.createElement('button'); b.className = 'spot' + (p.id === 'mouse' || p.id === 'cube' ? ' below' : ''); b.type = 'button';
      b.innerHTML = `<span class="tag"><b>${p.no}</b><span>${p.name}</span></span>`; b.setAttribute('aria-label', `${p.title}, open details`);
      const l = document.createElement('button'); l.type = 'button'; l.className = 'item'; l.setAttribute('aria-label', p.title); l.innerHTML = `<b>${p.no}</b><span>${p.name}</span><small>${p.where}</small>`;
      for (const e of [b, l]) {
        e.addEventListener('pointerenter', () => { hot = p.id; mark(); }); e.addEventListener('pointerleave', () => { hot = null; mark(); });
        e.addEventListener('focus', () => { hot = p.id; mark(); }); e.addEventListener('blur', () => { hot = null; mark(); });
        e.addEventListener('click', () => { if (!dragged) show(p.id, e); });
      }
      layer.appendChild(b); const li = document.createElement('li'); li.appendChild(l); list.appendChild(li); els[p.id] = { b, l };
    });
    function mark() { PROJECTS.forEach(p => { const on = hot === p.id || open === p.id; els[p.id].b.classList.toggle('on', on); els[p.id].l.classList.toggle('on', on); els[p.id].l.setAttribute('aria-expanded', open === p.id); }); once(); }
    const more = id => { const m = MORE[id];
      return m.parts.map(([h, t]) => `<h3>${h}</h3><p>${t}</p>`).join('') +
        (m.photos ? `<h3>Photos</h3><div class="photos${m.two ? ' two' : ''}">` + m.photos.map(([f, c]) => `<figure><img src="img/${f.includes('.') ? f : f + '.png'}" alt="${c}, ${PROJECTS.find(p => p.id === id).name}"><figcaption>${c}</figcaption></figure>`).join('') + '</div>' : '') +
        `<h3>Made with</h3><p>${m.made}</p>`; };
    const close = document.createElement('button'); close.type = 'button'; close.className = 'x'; close.textContent = '✕'; close.setAttribute('aria-label', 'Close project'); close.hidden = true; close.onclick = () => hide(); stage.insertBefore(close, panel);
    let from = null, scrolled = 0;
    function show(id, src) {
      const i = PROJECTS.findIndex(p => p.id === id), p = PROJECTS[i]; if (src) from = src; if (!open) scrolled = scrollY; open = id;
      panel.innerHTML = `<img src="${p.img}" alt="${p.alt}"><div class="txt">${p.early ? `<p class="early">${p.early}</p>` : ''}<h2 tabindex="-1">${p.title}</h2><p class="meta">${p.meta}</p><p>${p.text}</p>${more(p.id)}` +
        `<div class="step"><button type="button" data-d="-1">Previous</button><button type="button" data-d="1">Next</button></div></div>`;
      panel.hidden = false; panel.classList.toggle('left', id === 'hats' && !cfg.fly); stage.classList.add('has-panel'); panel.scrollTop = 0;
      close.hidden = false;
      panel.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { const d = b.dataset.d; show(PROJECTS[(i + +d + PROJECTS.length) % PROJECTS.length].id); panel.querySelector('h2').focus({ preventScroll: true }); });
      document.body.classList.add('open'); if (narrow()) scrollTo(0, 0);
      if (src) panel.querySelector('h2').focus({ preventScroll: true });
      if (cfg.fly) { flyPrev = flyTo && fly > 0.5 ? flyTo : null; hop = flyPrev ? 0 : 1; flyTo = id; flyT = 1; }
      mark(); 
    }
    function hide() { open = null; panel.hidden = close.hidden = true; document.body.classList.remove('open'); stage.classList.remove('has-panel'); flyT = 0; mark(); if (narrow()) scrollTo(0, scrolled); if (from) from.focus({ preventScroll: true }); }
    let flyPrev = null, hop = 1;
    addEventListener('keydown', e => { if (e.key === 'Escape' && open) hide(); });

    /* ---------- phone: scroll bar beside the list ---------- */
    const bar = document.getElementById('bar'), thumb = bar.firstElementChild;
    function setBar() { const h = list.clientHeight - 16, k = list.clientHeight / list.scrollHeight, room = list.scrollHeight - list.clientHeight;
      thumb.style.height = h * k + 'px'; thumb.style.top = 8 + (room > 0 ? list.scrollTop / room : 0) * h * (1 - k) + 'px'; }
    const slide = e => { const b = bar.getBoundingClientRect(), t = thumb.offsetHeight; list.scrollTop = clamp((e.clientY - b.top - 8 - t / 2) / (b.height - 16 - t), 0, 1) * (list.scrollHeight - list.clientHeight); };
    list.addEventListener('scroll', setBar, { passive: true }); new ResizeObserver(setBar).observe(list);
    bar.addEventListener('pointerdown', e => { bar.setPointerCapture(e.pointerId); slide(e); }); bar.addEventListener('pointermove', e => { if (bar.hasPointerCapture(e.pointerId)) slide(e); });

    /* ---------- pointer: look around ---------- */
    let dragged = false, down = null;
    stage.addEventListener('pointermove', e => {
      const r = stage.getBoundingClientRect(); ptr.tx = clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1); ptr.ty = clamp((e.clientY - r.top) / r.height * 2 - 1, -1, 1);
      if (down && cfg.drag) { const dx = e.clientX - down.x; if (Math.abs(dx) > 5) dragged = true; yawT = clamp(down.yaw - dx / r.width * 1.8, -cfg.maxYaw, cfg.maxYaw); }
      if (down) once();
    });
    stage.addEventListener('pointerleave', () => { ptr.tx = ptr.ty = 0; });
    stage.addEventListener('pointerdown', e => { dragged = false; if (cfg.drag && !panel.contains(e.target)) down = { x: e.clientX, yaw: yawT }; });
    addEventListener('pointerup', () => { down = null; setTimeout(() => dragged = false, 0); }); addEventListener('pointercancel', () => { down = null; dragged = false; });
    if (cfg.drag) document.querySelectorAll('[data-turn]').forEach(b => b.onclick = () => { yawT = clamp(yawT + b.dataset.turn * 0.3, -cfg.maxYaw, cfg.maxYaw); once(); });

    /* ---------- camera ---------- */
    const FOCUS = {
      asml: { eye: G([6, 88, 215]), pts: [[-34,-2,34],[48,-2,34],[-30,26,-32],[40,26,-32]].map(G) },
      pong: { eye: [-40, 190, 285], pts: [[-114,76,88],[36,76,88],[-114,140,30],[36,140,30]] },
      psu: { eye: [74, 140, 235], pts: [[66,76,80],[121,76,80],[66,112,40],[121,112,40]] },
      cube: { eye: [-45, 180, 215], pts: [[-152,75,60],[-112,75,60],[-152,103,34],[-112,103,34]] },
      mouse: { eye: [-20, 105, 300], pts: [[-155,0,86],[85,0,86],[-155,56,20],[85,56,20]] },
      hats: { eye: [140, 160, 330], pts: [[148,60,20],[234,60,20],[148,236,0],[234,236,0]] }
    };
    const narrow = () => W < 760;
    const roomPts = () => narrow() ? cfg.fitNarrow : cfg.fit;
    const mixFit = (a, b, k) => { const s = Math.exp(lerp(Math.log(a.s), Math.log(b.s), k)); return { s, x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) }; };
    const ease = k => k * k * (3 - 2 * k);
    function placeCamera() {
      const pad = narrow() ? 8 : 26, px = calm ? 0 : ptr.x, py = calm ? 0 : ptr.y,  shot = narrow() && cfg.cameraNarrow || cfg.camera, c = shot(yaw, 0, 0), full = { x: pad, y: pad, w: W - pad * 2, h: H - pad * 2 };
      setCam(c.eye, c.target); const base = fitTo(roomPts(), full), k = ease(fly);
      if (!narrow()) base.x += W * 0.03; /* a little to the right, so the cabinet is fully in view */
      if (k > 0.001 && flyTo) {
        const side = narrow() ? 0 : 450, zone = narrow() ? { x: 24, y: 34, w: W - 48, h: H - 48 } : { x: pad + 20, y: pad + 50, w: W - side - pad * 2 - 40, h: H - pad * 2 - 90 };
        const view = id => { let F = FOCUS[id];
          if (id === 'hats') { const o = p => [p[0] + HX(), p[1] + HY(), p[2]]; F = { eye: o(F.eye), pts: F.pts.map(o) }; }
          if (id === 'mouse') { const m = mousePos(clock); F = { eye: [Math.max(m.x - 130, -70), 140, m.z + 215], pts: [[m.x-42,-8,m.z],[m.x+42,-8,m.z],[m.x-42,42,m.z],[m.x+42,42,m.z]] }; }
          const m = mean(F.pts); setCam(F.eye, m); return { eye: F.eye, target: m, fit: fitTo(F.pts, zone) }; };
        let v = view(flyTo); if (flyPrev && hop < 1) { const q = view(flyPrev), h = ease(hop); v = { eye: lerp3(q.eye, v.eye, h), target: lerp3(q.target, v.target, h), fit: mixFit(q.fit, v.fit, h) }; }
        /* keep the target centred while the camera travels */
        const eye = lerp3(c.eye, v.eye, k), tg = lerp3(c.target, v.target, k);
        const c0 = { s: base.s, x: base.x, y: base.y }; setCam(add(eye, [px * 7, -py * 4, 0], k), tg); fit = mixFit(c0, v.fit, k);
      } else { const m = shot(yaw, px, py); setCam(m.eye, m.target); fit = cfg.refit ? fitTo(roomPts(), full) : base; }
    }
    function place() {
      stage.classList.toggle('near', !!cfg.fly && fly > 0.4);
      PROJECTS.forEach(p => { const q = bounds[p.id]; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const v of q) { x0 = Math.min(x0, v[0]); x1 = Math.max(x1, v[0]); y0 = Math.min(y0, v[1]); y1 = Math.max(y1, v[1]); }
        const s = els[p.id].b.style; s.transform = `translate(${x0.toFixed(1)}px,${y0.toFixed(1)}px)`; s.width = (x1 - x0).toFixed(1) + 'px'; s.height = (y1 - y0).toFixed(1) + 'px'; });
      const h = hot || open; if (h && !(cfg.fly && open === h)) { ctx.save(); ctx.setLineDash([6, 5]); path(hull2(bounds[h].slice())); ctx.strokeStyle = th.mark; ctx.lineWidth = 1.6; ctx.stroke(); ctx.restore(); }
    }
    let clock = cfg.start || 3, last = 0, playing = false, running = false;
    function draw() { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); placeCamera(); scene(clock); place(); }
    /* Nothing moves by itself. The loop runs while playing, and briefly while the camera travels. */
    function tick(now) {
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016), e = 1 - Math.exp(-dt * 6); last = now;
      if (playing) { clock += dt; ptr.x += (ptr.tx - ptr.x) * e; ptr.y += (ptr.ty - ptr.y) * e; }
      yaw += (yawT - yaw) * e; if (Math.abs(yawT - yaw) < 0.001) yaw = yawT;
      fly = clamp(fly + Math.sign(flyT - fly) * dt * 1.1, Math.min(fly, flyT), Math.max(fly, flyT)); hop = Math.min(1, hop + dt * 1.1);
      draw();
      if (playing || fly !== flyT || hop < 1 || yaw !== yawT) requestAnimationFrame(tick); else { running = false; last = 0; }
    }
    function once() {
      if (!W) return;
      if (calm) { fly = flyT; hop = 1; yaw = yawT; }
      if (!running) { running = true; requestAnimationFrame(tick); }
    }
    const play = document.getElementById('play');
    play.addEventListener('click', () => { playing = !playing; play.classList.toggle('is-on', playing); play.querySelector('span').textContent = playing ? 'Pause' : 'Play'; once(); });
    function size() { const r = stage.getBoundingClientRect(); W = r.width; H = r.height; dpr = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); draw(); }
    new ResizeObserver(size).observe(stage); size(); mark();
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(draw);
    window.__room = { cfg, show, hide, set: o => { if ('yaw' in o) yaw = yawT = o.yaw; if ('fly' in o) { fly = flyT = o.fly; hop = 1; } if ('t' in o) clock = o.t; draw(); } };
  };
})();
