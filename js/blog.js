// Blog: menu que gruda, miniaturas que trocam o artigo e índice que acompanha a leitura.
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v) => Math.min(1, Math.max(0, v));
  // a foto nova entra por cima da anterior, que fica embaixo até o fim
  const swap = (imgs, from, to) => imgs.forEach((im, k) => { im.classList.remove('is-first'); im.classList.toggle('was-on', k === from); im.classList.toggle('is-on', k === to); });

  /* ---------- entrada ---------- */
  const pics = $$('.st__pics img');
  const thumbs = $$('.st__side button');
  const now = $$('.st__now a');
  const num = $('.st .num');
  let cur = 0;
  const pick = (i) => {
    if (i === cur) return;
    swap(pics, cur, i);
    thumbs.forEach((t, k) => t.setAttribute('aria-pressed', String(k === i)));
    now.forEach((a, k) => a.classList.toggle('is-on', k === i));
    num.textContent = '/0' + (i + 1);
    document.body.classList.toggle('is-ink', 'light' in pics[i].dataset);
    $('.st__pics').href = now[i].href;
    cur = i;
  };
  thumbs.forEach((t, i) => {
    t.addEventListener('click', () => pick(i));
    t.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') pick(i); });
  });
  // ao abrir um artigo, a foto da entrada vira a capa dele (navegadores com view transitions)
  [...now, $('.st__pics')].forEach((a) => a && a.addEventListener('click', () => { pics[cur].style.viewTransitionName = 'capa'; }));
  const next = $('.nx');
  if (next) next.addEventListener('click', () => { $('.ah__pic img').style.viewTransitionName = 'none'; $('.sp__pic img', next).style.viewTransitionName = 'capa'; });

  /* ---------- filtro: mostra a categoria e redistribui os cartões nas três colunas ---------- */
  const grid = $('.gr__cols');
  if (grid) {
    const cols = $$('.gr__col', grid);
    const cards = $$('.acard', grid).sort((a, b) => a.style.order - b.style.order);
    const tabs = $$('.flt button');
    tabs.forEach((t) => t.addEventListener('click', () => {
      tabs.forEach((o) => o.setAttribute('aria-pressed', String(o === t)));
      grid.classList.remove('is-swap');
      let n = 0;
      cards.forEach((c) => {
        c.hidden = !!t.dataset.cat && c.dataset.cat !== t.dataset.cat;
        if (c.hidden) return;
        const col = n % 3;
        c.classList.toggle('is-tall', (col + Math.floor(n / 3)) % 2 === 0);
        cols[col].append(c);
        n++;
      });
      void grid.offsetWidth; // reinicia a animação de entrada
      grid.classList.add('is-swap');
      t.scrollIntoView({ block: 'nearest', inline: 'center', behavior: calm ? 'auto' : 'smooth' });
    }));
  }

  /* ---------- card final: pontos marinho que crescem até fechar a cor (parente dos cards de contato) ---------- */
  const dots = $('.fin__dots');
  if (dots) {
    const box = dots.parentElement;
    const ctx = dots.getContext('2d');
    const still = calm || !matchMedia('(hover: hover)').matches; // no toque fica parado, para não pesar
    const mouse = { x: 0, y: 0, k: 0, on: false };
    let w = 0, h = 0, raf = 0, seen = false;
    const draw = (t) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#01203f';
      ctx.beginPath();
      const sp = 14;
      const tall = w < 1000; // empilhado: a cor fecha para baixo, atrás do texto e do botão
      for (let y = sp / 2; y < h + sp; y += sp) for (let x = sp / 2; x < w + sp; x += sp) {
        const p = tall ? y / h + 0.1 * (x / w - 0.5) : x / w + 0.12 * (y / h - 0.5);
        let k = (p - (tall ? 0.22 : 0.3)) / 0.31;
        if (!still) k += 0.07 * Math.sin(t / 900 - p * 9 + y / 90);
        if (mouse.k > 0.01) { const d = Math.hypot(x - mouse.x, y - mouse.y); if (d < 170) k += (1 - d / 170) * 0.45 * mouse.k; }
        if (k <= 0.04) continue;
        const r = Math.min(k, 1) * sp * 0.74;
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, Math.PI * 2);
      }
      ctx.fill();
    };
    const loop = (t) => { mouse.k += ((mouse.on ? 1 : 0) - mouse.k) * 0.1; draw(t); raf = seen ? requestAnimationFrame(loop) : 0; };
    new ResizeObserver(() => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      w = box.clientWidth; h = box.clientHeight;
      dots.width = Math.round(w * dpr); dots.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(performance.now());
    }).observe(box);
    if (!still) {
      new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !raf) raf = requestAnimationFrame(loop); }).observe(box);
      box.addEventListener('pointermove', (e) => { const r = box.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouse.on = true; });
      box.addEventListener('pointerleave', () => { mouse.on = false; });
    }
  }

  /* ---------- rolagem ---------- */
  const nav = $('#nav');
  const top = $('.st, .ah');
  const hero = $('.ah');
  const bar = $('.bl-progress');
  const prose = $('.prose');
  const wide = $('.bl-wide');
  const heads = $$('.prose h2');
  const toc = $$('.toc a');
  let ticking = false;
  const frame = () => {
    ticking = false;
    const vh = innerHeight;
    if (nav && top) nav.classList.toggle('is-stuck', scrollY > (hero ? 140 : top.offsetHeight - 100));
    if (wide && !calm) { const r = wide.getBoundingClientRect(); wide.style.setProperty('--py', (clamp((vh - r.top) / (vh + r.height)) * 2 - 1).toFixed(3)); }
    if (prose && bar) { const r = prose.getBoundingClientRect(); bar.style.setProperty('--read', clamp((vh * 0.4 - r.top) / (r.height - vh * 0.5)).toFixed(3)); }
    if (toc.length) {
      let k = 0;
      heads.forEach((h, i) => { if (h.getBoundingClientRect().top < vh * 0.35) k = i; });
      toc.forEach((a, i) => a.classList.toggle('is-on', i === k));
    }
  };
  const ask = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  frame();
})();
