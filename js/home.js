// Home: grade do "por que", lista de serviços, linha do tempo e perguntas.
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const compact = matchMedia('(max-width: 1024px)');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const watch = (el, cb, threshold = 0.3) => {
    if (!el) return;
    if (!('IntersectionObserver' in window)) { cb(true); return; }
    new IntersectionObserver(([e]) => cb(e.isIntersecting), { threshold }).observe(el);
  };

  /* ---------- por que ter um site: o arco gira sem parar e acende o card que está apontando ---------- */
  const grid = document.getElementById('why-grid');
  if (grid) {
    // sentido horário: cima-esquerda, cima-direita, baixo-direita, baixo-esquerda (centros a -45°, 45°, 135°, 225°)
    const cards = ['tl', 'tr', 'br', 'bl'].map((k) => grid.querySelector(`.why__card--${k}`));
    const arc = grid.querySelector('.why__arc');
    const SPEED = 360 / 11000; // uma volta a cada 11 s
    let angle = -22.5, cur = -1, hold = -1, on = false, raf = 0, last = 0;
    const light = (i) => { if (i === cur) return; cur = i; cards.forEach((c, k) => c.classList.toggle('is-on', k === i)); };
    // o arco desenhado aponta para -22,5° sem rotação; direção = ângulo - 22,5
    const pointing = () => ((((angle + 22.5 + 45) % 360) + 360) % 360);
    const frame = (t) => {
      const dt = last ? Math.min(64, t - last) : 16; last = t;
      if (hold >= 0) {
        // desliza até o card sob o mouse, sempre pelo caminho mais curto
        const target = hold * 90 - 45 + 22.5;
        let d = ((target - angle) % 360 + 540) % 360 - 180;
        angle += d * Math.min(1, dt / 160);
        light(hold);
      } else {
        angle += SPEED * dt;
        light(Math.floor(pointing() / 90) % 4);
      }
      arc.style.setProperty('--a', `${angle.toFixed(2)}deg`);
      raf = on ? requestAnimationFrame(frame) : 0;
    };
    cards.forEach((c, k) => {
      c.addEventListener('mouseenter', () => { hold = k; });
      c.addEventListener('mouseleave', () => { hold = -1; });
    });
    light(0);
    if (!reduce) watch(grid, (v) => { on = v; last = 0; if (v && !raf) raf = requestAnimationFrame(frame); }, 0.1);
  }

  /* ---------- qual você precisa: abas que trocam sozinhas até a pessoa escolher ---------- */
  const tabsEl = document.getElementById('need-tabs');
  if (tabsEl) {
    const tabs = [...tabsEl.querySelectorAll('.tabs__tab')];
    const panels = tabs.map((t) => document.getElementById(t.getAttribute('aria-controls')));
    const bar = tabsEl.querySelector('.tabs__bar');
    const dur = (i) => [10500, 12400, 9400, 10600, 8000, 8000][i]; // site e landing trocam assim que a página chega ao fim
    const phone = matchMedia('(max-width: 760px)');
    const stageEl = tabsEl.querySelector('.stage');
    const nav = [...tabsEl.querySelectorAll('.stage__nav button')];
    const dots = [...tabsEl.querySelectorAll('.stage__dots i')];
    const name = (i) => tabs[i].childNodes[1].textContent.trim();
    // no celular nada troca sozinho: a pessoa ainda está lendo
    let cur = 0, auto = !reduce && !phone.matches, visible = false, timer = 0;
    const set = (i, focus) => {
      const last = tabs.length - 1;
      stageEl.style.setProperty('--dir', (i > cur && !(cur === 0 && i === last)) || (cur === last && i === 0) ? 1 : -1);
      tabs[cur].classList.remove('is-on'); tabs[cur].setAttribute('aria-selected', 'false'); tabs[cur].tabIndex = -1;
      panels[cur].classList.remove('is-on'); panels[cur].hidden = true;
      cur = i;
      tabs[i].classList.add('is-on'); tabs[i].setAttribute('aria-selected', 'true'); tabs[i].tabIndex = 0;
      panels[i].hidden = false; void panels[i].offsetWidth; panels[i].classList.add('is-on');
      bar.scrollTo({ left: tabs[i].offsetLeft - (bar.clientWidth - tabs[i].offsetWidth) / 2, behavior: reduce ? 'auto' : 'smooth' });
      dots.forEach((d, k) => d.classList.toggle('is-on', k === i));
      nav[1].firstElementChild.textContent = name((i + 1) % tabs.length);
      if (focus) tabs[i].focus();
      schedule();
    };
    // a barra azul da aba enche em CSS; o JS só agenda a próxima troca
    function schedule() {
      clearTimeout(timer);
      tabs.forEach((t) => t.classList.remove('is-timing'));
      if (!auto || !visible) return;
      void tabs[cur].offsetWidth;
      tabs[cur].style.setProperty("--dur", `${dur(cur)}ms`); tabs[cur].classList.add('is-timing');
      timer = setTimeout(() => set((cur + 1) % tabs.length), dur(cur));
    }
    const stop = () => { auto = false; clearTimeout(timer); tabsEl.classList.add('is-manual'); tabs.forEach((t) => t.classList.remove('is-timing')); };
    tabs.forEach((t, k) => {
      t.addEventListener('click', () => { stop(); if (k !== cur) set(k); });
      t.addEventListener('keydown', (e) => {
        const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (d) { e.preventDefault(); stop(); set((cur + d + tabs.length) % tabs.length, true); }
      });
    });
    const go = (d) => { stop(); set((cur + d + tabs.length) % tabs.length); };
    nav.forEach((b) => b.addEventListener('click', () => {
      go(+b.dataset.go);
      // em telas baixas a aba nova começa acima: volta para o começo dela
      const top = bar.getBoundingClientRect().top;
      if (top < 60) scrollTo({ top: scrollY + top - 88, behavior: reduce ? 'auto' : 'smooth' });
    }));
    let tx = 0, ty = 0;
    stageEl.addEventListener('touchstart', (e) => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
    stageEl.addEventListener('touchend', (e) => {
      if (!phone.matches) return;
      const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1);
    }, { passive: true });
    if (!auto) tabsEl.classList.add('is-manual');
    watch(tabsEl, (on) => {
      visible = on; tabsEl.classList.toggle('is-away', !on);
      if (on) tabsEl.querySelectorAll('img[loading]').forEach((im) => { im.loading = 'eager'; }); // as outras abas já ficam com as fotos prontas
      schedule();
    });
  }

  /* ---------- como funciona: o texto rola e, no palco ao lado, o mesmo site nasce junto com a rolagem ---------- */
  const flow = document.getElementById('how-flow');
  if (flow) {
    const stage = document.getElementById('how-stage');
    const steps = [...flow.querySelectorAll('.how__step')];
    const days = document.getElementById('how-days');
    let centers = [], gap = 1, cur = 0, now = -1, goal = 0, raf = 0, then = 0, seen = false;
    const measure = () => {
      const top = flow.getBoundingClientRect().top + scrollY;
      centers = steps.map((s) => s.getBoundingClientRect().top + scrollY - top + s.offsetHeight / 2);
      gap = (centers[5] - centers[0]) / 5;
    };
    const seg = (s, a, b) => { const t = clamp((s - a) / (b - a)); return t * t * (3 - 2 * t); };
    // s vai de 0 a 6: cada passo ocupa uma unidade. A ação de cada cena termina perto de .6 e a troca só começa em .9,
    // para sobrar umas três roladas com a cena pronta
    const parts = {
      d2: (s) => seg(s, .02, .07) - seg(s, .12, .16), c2: (s) => seg(s, .14, .23), c3: (s) => seg(s, .27, .36), d4: (s) => seg(s, .38, .43) - seg(s, .48, .52), c4: (s) => seg(s, .5, .58), o1: (s) => seg(s, .9, 1.2),
      i2: (s) => seg(s, .9, 1.2), r1: (s) => seg(s, 1.1, 1.2), r2: (s) => seg(s, 1.17, 1.27), r3: (s) => seg(s, 1.24, 1.34), r4: (s) => seg(s, 1.31, 1.41), ok: (s) => seg(s, 1.45, 1.6), o2: (s) => seg(s, 1.9, 2.2),
      i3: (s) => seg(s, 1.9, 2.2), wd: (s) => seg(s, 2.02, 2.32), wf: (s) => seg(s, 2.16, 2.34), kt: (s) => seg(s, 2.3, 2.42) - seg(s, 2.9, 3), w: (s) => clamp((s - 2.38) / .32), ph: (s) => seg(s, 2.94, 3.14) - seg(s, 3.9, 4.06),
      sc: (s) => seg(s, 3.18, 3.62) - seg(s, 3.86, 4.08), nt: (s) => seg(s, 4.1, 4.2), dn: (s) => seg(s, 4.3, 4.4), no: (s) => seg(s, 4.88, 4.98), lv: (s) => seg(s, 4.48, 4.6),
      i6: (s) => seg(s, 4.92, 5.18), dy: (s) => clamp((s - 5.12) / .42), t: (s) => s / 6
    };
    const last = {};
    const draw = (s) => {
      for (const k in parts) { const v = parts[k](s).toFixed(3); if (v !== last[k]) { last[k] = v; stage.style.setProperty(`--${k}`, v); } }
      const d = String(Math.round(last.dy * 60)); if (days.textContent !== d) days.textContent = d;
    };
    const tick = (t) => {
      const dt = then ? t - then : 16;
      raf = 0; then = t;
      now = now < 0 || reduce || Math.abs(goal - now) < .002 ? goal : now + (goal - now) * (1 - Math.exp(-dt / 95));
      draw(now);
      if (now !== goal && seen) raf = requestAnimationFrame(tick); else then = 0;
    };
    const update = () => {
      if (!seen) return;
      // no celular o palco fica em cima, então a leitura acontece mais embaixo na tela
      const y = innerHeight * (compact.matches ? .765 : .52) - flow.getBoundingClientRect().top;
      goal = clamp((y - centers[0]) / gap + .5, 0, 6);
      const i = Math.min(5, Math.floor(goal));
      if (i !== cur) { cur = i; steps.forEach((el, k) => el.classList.toggle('is-on', k === i)); }
      if (!raf) raf = requestAnimationFrame(tick);
    };
    measure();
    // carrega e decodifica as imagens antes de a seção chegar, para a rolagem não engasgar
    const ahead = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      ahead.disconnect();
      stage.querySelectorAll('img').forEach((i) => { i.loading = 'eager'; i.decode().catch(() => {}); });
    }, { rootMargin: '1800px 0px' });
    ahead.observe(flow);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { measure(); update(); } }, { rootMargin: '200px 0px' }).observe(flow);
    addEventListener('scroll', update, { passive: true });
    addEventListener('resize', () => { measure(); update(); });
  }

  /* ---------- perguntas: uma aberta por vez ---------- */
  const faq = document.querySelector('.faq__list');
  if (faq) faq.addEventListener('toggle', (e) => {
    if (!e.target.open) return;
    faq.querySelectorAll('details[open]').forEach((d) => { if (d !== e.target) d.open = false; });
  }, true);
})();

// Textura de pontos (a mesma dos cards de contato) para qualquer elemento com data-dots="r,g,b".
// data-focal="x,y" = de onde os pontos nascem; data-dots-base = intensidade parado (0 = só no hover/ativo).
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const els = [...document.querySelectorAll('[data-dots]:not(.ccard)')];
  const live = new Set();
  let raf = 0;
  const items = els.map((el) => {
    const canvas = document.createElement('canvas');
    canvas.className = 'dots';
    canvas.setAttribute('aria-hidden', 'true');
    el.prepend(canvas);
    const [r, g, b] = el.dataset.dots.split(',').map(Number);
    const [fx, fy] = (el.dataset.focal || '.5,.5').split(',').map(Number);
    const base = el.dataset.dotsBase !== undefined ? Number(el.dataset.dotsBase) : 1;
    const it = { el, canvas, ctx: canvas.getContext('2d'), r, g, b, fx, fy, base, sp: Number(el.dataset.dotsSp) || 15, amp: base, mouse: { x: -1e4, y: -1e4, k: 0, on: false }, w: 0, h: 0, dpr: 1 };
    el.addEventListener('pointermove', (e) => { const q = el.getBoundingClientRect(); it.mouse.x = e.clientX - q.left; it.mouse.y = e.clientY - q.top; it.mouse.on = true; });
    el.addEventListener('pointerleave', () => { it.mouse.on = false; });
    return it;
  });
  function size(it) {
    it.dpr = Math.min(devicePixelRatio || 1, 2);
    it.w = it.el.clientWidth; it.h = it.el.clientHeight;
    it.canvas.width = Math.round(it.w * it.dpr); it.canvas.height = Math.round(it.h * it.dpr);
  }
  function draw(it, t) {
    const { ctx, w, h, sp } = it;
    const target = it.el.matches(':hover') || it.el.classList.contains('is-on') ? 1 : it.base;
    it.amp += reduce ? target - it.amp : (target - it.amp) * 0.08;
    it.mouse.k += ((it.mouse.on ? 1 : 0) - it.mouse.k) * 0.1;
    ctx.setTransform(it.dpr, 0, 0, it.dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    if (it.amp < 0.02 && it.mouse.k < 0.02) return;
    const maxD = Math.hypot(w, h) * 0.75;
    const time = reduce ? 0 : t / 1000;
    for (let x = sp / 2; x < w; x += sp) {
      for (let y = sp / 2; y < h; y += sp) {
        const d = Math.hypot(x - it.fx * w, y - it.fy * h) / maxD;
        let k = Math.max(0, 1 - d) * it.amp;
        k *= 0.88 + 0.12 * Math.sin(time * 1.6 - d * 9);
        const md = Math.hypot(x - it.mouse.x, y - it.mouse.y);
        if (md < 140) k += (1 - md / 140) * 0.6 * it.mouse.k;
        if (k < 0.08) continue;
        k = Math.min(k, 1.2);
        ctx.fillStyle = `rgba(${it.r},${it.g},${it.b},${Math.min(1, 0.12 + k * 0.9)})`;
        ctx.beginPath();
        ctx.arc(x, y, 0.7 + 1.7 * Math.min(k, 1), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  let last = 0;
  const loop = (t) => { if (t - last > 32) { last = t; live.forEach((it) => draw(it, t)); } raf = live.size && !reduce ? requestAnimationFrame(loop) : 0; };
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => {
    es.forEach((e) => { const it = items.find((i) => i.el === e.target); if (e.isIntersecting) { size(it); live.add(it); draw(it, performance.now()); } else live.delete(it); });
    if (live.size && !raf && !reduce) raf = requestAnimationFrame(loop);
  }) : null;
  items.forEach((it) => { if (io) io.observe(it.el); else { size(it); draw(it, 0); } });
  addEventListener('resize', () => items.forEach((it) => { size(it); draw(it, performance.now()); }));
  // no modo sem movimento, redesenha quando o card ativo muda
  if (reduce) items.forEach((it) => new MutationObserver(() => draw(it, 0)).observe(it.el, { attributes: true, attributeFilter: ['class'] }));
})();
