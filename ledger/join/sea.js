/* 초대 화면의 밤바다. 앱의 lib/ui/share/share_sea.dart 와 같은 달·배·자리를 그린다. */
const Sea = (() => {
  const YELLOW = '#ffc21a', TAU = Math.PI * 2;
  const canvas = document.getElementById('sea'), c = canvas.getContext('2d');
  const water = document.getElementById('water');
  const labels = [document.getElementById('from'), document.getElementById('mine')];
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const outCubic = (t) => 1 - (1 - clamp(t)) ** 3;
  const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };

  let W, H, scene, glints = [], raf = 0, last = 0, t = 0;
  // 배에 탄 정도(0 빈자리, 1 내 배). 목표값으로 부드럽게 따라간다.
  let boarded = 0, boarding = false;

  const random = (seed) => () => {
    seed = seed + 0x6d2b79f5 | 0;
    let x = Math.imul(seed ^ seed >>> 15, 1 | seed);
    x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x;
    return ((x ^ x >>> 14) >>> 0) / 4294967296;
  };

  function layout() {
    const r = canvas.getBoundingClientRect(), box = water.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 2.5);
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const top = box.top - r.top, gap = box.height;
    const wide = Math.min(box.width + 48, 440), left = W / 2 - wide / 2;
    const horizon = top + gap * .25, boatY = horizon + gap * .43;
    const s = clamp(gap / 170, 1.6, 2.9) * clamp(wide / 390, .8, 1);
    scene = {
      horizon, boatY, s,
      moon: [left + wide * .84, horizon - clamp(gap * .19, 48, 94), clamp(gap / 18, 18, 27)],
      seats: [left + wide * .26, left + wide * .6],
      bottom: Math.min(H, top + gap * .88),
    };
    const rnd = random(21), rows = 13, wl = wide / 390;
    glints = [];
    for (let i = 0; i < rows; i++) {
      const k = i / (rows - 1), half = (3 + 35 * k) * wl;
      const y = horizon + 14 + (scene.bottom - horizon - 14) * k ** 1.5;
      for (let j = 0; j < 3 + Math.floor(k * 6); j++) {
        const u = rnd() * 2 - 1;
        glints.push({
          x: scene.moon[0] + u * half, y: y + rnd() * 3, k,
          w: (4 + 13 * k * (.5 + rnd() * .8)) * wl, h: 1.4 + 2.2 * k,
          a: Math.max(.14, (1 - Math.abs(u) ** 1.5) * (.95 - .3 * k)),
          p: rnd() * TAU, v: .7 + rnd() * .9,
        });
      }
    }
  }

  // 길이와 빠르기가 다른 물결을 겹쳐 되풀이가 눈에 띄지 않게 한다.
  const swell = (x, time, amp) => amp * (
    .62 * Math.sin(x / 118 * TAU + time * .42) +
    .28 * Math.sin(x / 67 * TAU - time * .55 + 1.3) +
    .1 * Math.sin(x / 31 * TAU + time * .9 + 2.1));

  function wave(y, amp, time) {
    c.beginPath(); c.moveTo(0, H);
    for (let x = 0; x <= W + 4; x += 4) c.lineTo(x, y + swell(x, time, amp));
    c.lineTo(W + 4, H); c.closePath();
  }

  const poly = (pts, fill) => {
    c.beginPath();
    for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.closePath(); c.fillStyle = fill; c.fill();
  };
  const sailA = 'rgba(244,246,250,.9)', sailB = 'rgba(244,246,250,.62)', dark = '#07090d';
  const BOATS = [
    { lamp: -14, hull: [-16, -3, 16, -3, 11, 3, -12, 3], masts: [[-.8, -30, 1.6, 27]],
      sails: [[[1.5, -29, 14, -5, 1.5, -5], sailA], [[-1.5, -24, -1.5, -5, -11, -5], sailB]] },
    { lamp: -18, hull: [-20, -3, 15, -3, 16, -8, 20, -8, 15, 3, -15, 3],
      masts: [[-3.8, -35, 1.6, 32], [9.3, -23, 1.4, 20]],
      sails: [[[-1.5, -34, 8, -6, -1.5, -6], sailA], [[11.5, -22, 18, -9, 11.5, -9], sailA],
        [[-4.8, -30, -4.8, -6, -17, -6], sailB]] },
  ];

  function boat(kind, x, y, s, alpha, sink) {
    const b = BOATS[kind], move = still.matches ? 0 : 1, p = kind * 2.4;
    // 떠오르내림과 기울기의 박자를 어긋나게 해 물에 얹힌 듯 보이게 한다.
    const heave = move * (Math.sin(t * .95 + p) * .75 + Math.sin(t * .57 + p * 1.7) * .5);
    const roll = move * (Math.sin(t * .95 + p + 1.1) * .018 + Math.sin(t * .41 + p) * .012);
    c.save(); c.translate(x, y); c.scale(s, s); c.globalAlpha = alpha;
    // 물에 비친 등불. 물결 따라 길이가 변한다.
    const rw = 10 + move * Math.sin(t * 1.3 + p) * 1.6;
    c.fillStyle = 'rgba(255,194,26,.45)'; c.beginPath();
    c.roundRect(b.lamp - rw / 2, 7, rw, 2, 1); c.fill();
    c.translate(0, heave + sink); c.rotate(roll);
    c.beginPath();
    for (let i = 0; i < b.hull.length; i += 2) c.lineTo(b.hull[i], b.hull[i + 1]);
    c.closePath(); c.lineWidth = 1.1; c.strokeStyle = 'rgba(143,160,186,.55)'; c.stroke();
    c.fillStyle = dark; c.fill();
    for (const m of b.masts) c.fillRect(...m);
    for (const [pts, fill] of b.sails) poly(pts, fill);
    const glow = 6 + move * Math.sin(t * 1.7 + p) * .35;
    c.fillStyle = 'rgba(255,194,26,.24)'; c.beginPath(); c.arc(b.lamp, -5, glow, 0, TAU); c.fill();
    c.fillStyle = YELLOW; c.beginPath(); c.arc(b.lamp, -5, 1.8, 0, TAU); c.fill();
    c.restore();
  }

  function draw() {
    const { horizon, boatY, s, moon: [mx, my, mr], seats } = scene, quiet = still.matches;
    c.globalAlpha = 1; c.fillStyle = '#1b202a'; c.fillRect(0, 0, W, H);

    const halo = c.createRadialGradient(mx, my, 0, mx, my, mr * 2.8);
    halo.addColorStop(0, 'rgba(255,194,26,.22)'); halo.addColorStop(1, 'rgba(255,194,26,0)');
    c.fillStyle = halo; c.fillRect(mx - mr * 3, my - mr * 3, mr * 6, mr * 6);
    // 초승달: 큰 원에서 오른쪽 위 원을 뺀 모양.
    const dx = mr * .5, dy = -mr * .42, r2 = mr * .875, d = Math.hypot(dx, dy), at = Math.atan2(dy, dx);
    const a1 = Math.acos((d * d + mr * mr - r2 * r2) / (2 * d * mr));
    const a2 = Math.acos((d * d + r2 * r2 - mr * mr) / (2 * d * r2));
    c.beginPath(); c.arc(mx, my, mr, at + a1, at - a1 + TAU);
    c.arc(mx + dx, my + dy, r2, at + Math.PI + a2, at + Math.PI - a2, true);
    c.closePath(); c.fillStyle = YELLOW; c.fill();

    wave(horizon, 5, t * .8); c.fillStyle = '#2a3850'; c.fill();
    const sea = c.createLinearGradient(0, horizon, 0, H);
    sea.addColorStop(0, '#34445e'); sea.addColorStop(1, '#1e2839');
    wave(horizon + 9, 4.2, t * 1.1 + 40); c.fillStyle = sea; c.fill();

    c.fillStyle = YELLOW;
    for (const g of glints) {
      const sway = quiet ? 0 : Math.sin(t * g.v * .6 + g.p) * (1 + 3 * g.k);
      const tw = quiet ? .8 : .66 + .34 * Math.sin(t * g.v + g.p);
      const w = g.w * (.8 + .25 * tw);
      c.globalAlpha = g.a * tw; c.beginPath();
      c.roundRect(g.x + sway - w / 2, g.y, w, g.h, g.h / 2); c.fill();
    }

    // 배가 뱃머리 쪽(왼쪽)으로 미끄러져 와 멈추고, 지나온 물에 내 자리가 떠오른다.
    const arrive = quiet ? 1 : outCubic((t - .15) / 2.8);
    const seat = quiet ? 1 : smooth((t - 1.9) / 1.3);
    const fromX = seats[0] + (1 - arrive) * (seats[1] - seats[0]) * 1.15;
    boat(0, fromX, boatY, s, quiet ? 1 : smooth((t - .05) / 1.1), 0);
    if (boarded < 1) {
      const blink = quiet ? .7 : .62 + .2 * Math.sin(t * 1.9);
      c.save(); c.translate(seats[1], boatY + s); c.globalAlpha = seat * blink * (1 - smooth(boarded * 1.6));
      const grow = 1 + .1 * smooth(boarded * 1.6);
      c.strokeStyle = '#fff'; c.lineWidth = 1.2 * s; c.setLineDash([3 * s, 3 * s]);
      c.beginPath(); c.ellipse(0, 0, 17 * s * grow, 4.5 * s * grow, 0, 0, TAU); c.stroke(); c.restore();
    }
    if (boarded > 0) boat(1, seats[1], boatY, s * .95, smooth(boarded * 1.35), (1 - outCubic(boarded)) * 7);

    const ly = boatY + 9.5 * s;
    labels[0].style.transform = `translate(${fromX}px, ${ly}px)`;
    labels[0].style.opacity = quiet ? 1 : smooth((t - .3) / 1.1);
    labels[1].style.transform = `translate(${seats[1]}px, ${ly}px)`;
    labels[1].style.opacity = seat;
  }

  function frame(now) {
    // 탭이 가려졌다 돌아와도 튀지 않게 한 걸음의 길이를 묶는다.
    const dt = Math.min((now - last) / 1000, .05); last = now; t += dt;
    boarded = clamp(boarded + (boarding ? dt / .75 : -dt / .6));
    draw(); raf = requestAnimationFrame(frame);
  }
  function run() {
    cancelAnimationFrame(raf);
    if (still.matches || document.hidden) return draw();
    last = performance.now(); raf = requestAnimationFrame(frame);
  }
  const resize = () => { layout(); draw(); };
  layout(); run();
  new ResizeObserver(resize).observe(document.body);
  if (document.fonts) document.fonts.ready.then(resize);
  still.addEventListener('change', run);
  document.addEventListener('visibilitychange', run);

  return {
    /** 내 자리에 배를 띄운다. 화면을 넘기기까지 기다릴 시간(ms)을 돌려준다. */
    board() {
      boarding = true;
      if (still.matches) { boarded = 1; draw(); return 0; }
      return 700;
    },
    /** 다시 빈자리로 돌린다. */
    leave() { boarding = false; if (still.matches) { boarded = 0; draw(); } },
  };
})();
