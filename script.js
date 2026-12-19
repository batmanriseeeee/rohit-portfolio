
// Reveal on scroll
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .15 });
document.querySelectorAll('.card,.about-grid,.stats li,.mail').forEach(el => { el.classList.add('reveal'); io.observe(el); });

// Video modal – plays local files (assets/videos/...) or YouTube/Vimeo embed links
const modal = document.getElementById('modal'), player = document.getElementById('player'), vplayer = document.getElementById('vplayer');
const isFile = u => /\.(mp4|webm|mov|m4v|ogv)(\?.*)?$/i.test(u);
let last = null;
const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const onScreen = new Set();      // autoplay videos that are visible right now
const hovered = new Set();       // hover videos with the cursor on them
let scrolling = false, scrollTimer = 0;
const cardVideos = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { onScreen.add(e.target); if (!scrolling) e.target.play().catch(() => {}); }
  else { onScreen.delete(e.target); e.target.pause(); }
}), { threshold: 0.25 });
// while the page is scrolling the videos freeze, and they start again 150 ms after you stop
addEventListener('scroll', () => {
  if (!scrolling) { scrolling = true; onScreen.forEach(v => v.pause()); hovered.forEach(v => v.pause()); }
  clearTimeout(scrollTimer);
  scrollTimer = setTimeout(() => {
    scrolling = false;
    onScreen.forEach(v => v.play().catch(() => {}));
    hovered.forEach(v => v.play().catch(() => {}));
  }, 150);
}, { passive: true });
function resetPlayers() {
  player.src = ''; vplayer.pause(); vplayer.removeAttribute('src'); vplayer.load();
}
function openVideo(el) {
  last = el; const u = el.dataset.video;
  resetPlayers();
  if (isFile(u)) {
    player.hidden = true; vplayer.hidden = false; vplayer.src = u; vplayer.play().catch(() => {});
  } else {
    vplayer.hidden = true; player.hidden = false; player.src = u + (u.includes('?') ? '&' : '?') + 'autoplay=1';
  }
  modal.hidden = false; document.getElementById('close').focus();
}
function closeVideo() { modal.hidden = true; resetPlayers(); if (last) last.focus(); }
document.querySelectorAll('[data-video]').forEach(el => {
  const u = el.dataset.video, t = el.querySelector('.thumb');
  if (t && el.dataset.thumb) t.style.setProperty('--img', `url("${el.dataset.thumb}")`);   // optional cover image
     if (t && isFile(u)) {
    const v = document.createElement('video');
    v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true;
    v.setAttribute('aria-hidden', 'true');
    t.prepend(v);
    if (el.hasAttribute('data-autoplay')) {
      v.preload = 'auto'; v.autoplay = !reducedMotion; v.src = u;
      if (!reducedMotion) cardVideos.observe(v);
    } else {
      v.preload = 'metadata'; v.src = u + '#t=0.5';
      el.addEventListener('pointerenter', () => { hovered.add(v); if (!scrolling) v.play().catch(() => {}); });
      el.addEventListener('pointerleave', () => { hovered.delete(v); v.pause(); });
      el.addEventListener('focus', () => { hovered.add(v); if (!scrolling) v.play().catch(() => {}); });
      el.addEventListener('blur', () => { hovered.delete(v); v.pause(); });
    }
  }
  el.addEventListener('click', () => openVideo(el));
  el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openVideo(el); } });
});
document.getElementById('close').addEventListener('click', closeVideo);
modal.addEventListener('click', e => { if (e.target === modal) closeVideo(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !modal.hidden) closeVideo(); });

// Molten metal background – tweak these options to change the look
const isPhone = matchMedia('(max-width:800px)').matches || matchMedia('(pointer:coarse)').matches;
MoltenMetal(document.getElementById('molten-bg'), {
  colors: ['#3A0008', '#8F0A1F', '#D6213A'],
  coreColor: '#FFE3C2',
  backgroundColor: '#790000',
  speed: 0.3, scale: 4, glow: 1.3, thickness: 1, haze: 0.55, brightness: 1.1,
  detail: isPhone ? 2 : 3,
  dpr: isPhone ? 0.6 : 1,
  grain: isPhone ? 0 : 0.05,
  intro: !isPhone,
  mouseInteraction: !isPhone, flareOnClick: !isPhone
});
/* ---------- Headline split animation (port of React Bits SplitText, no libraries needed) ---------- */
const SPLIT = {
  effect: 'rise',   // rise | fade | blur | flip | pop | skew
  delay: 70,        // milliseconds between each letter (big headlines)
  smallDelay: 35,   // milliseconds between each letter (name and job title)
  smallStart: 900,  // wait before the name and job title start (milliseconds)
  duration: 1.25,   // seconds per letter
  hover: 'lift'     // lift = letters near the mouse float up, none = off
};

(function () {
  const EASE_OUT = 'cubic-bezier(.215,.61,.355,1)';
  const effects = em => ({
    rise: { from: { opacity: 0, transform: `translateY(${em * 0.45}px)` }, to: { opacity: 1, transform: 'translateY(0)' }, ease: EASE_OUT },
    fade: { from: { opacity: 0 }, to: { opacity: 1 }, ease: 'ease-in-out' },
    blur: { from: { opacity: 0, filter: `blur(${em * 0.14}px)` }, to: { opacity: 1, filter: 'blur(0px)' }, ease: 'ease-out' },
    flip: { from: { opacity: 0, transform: `perspective(${em * 6}px) rotateX(-90deg)` }, to: { opacity: 1, transform: `perspective(${em * 6}px) rotateX(0deg)` }, ease: EASE_OUT, origin: '50% 100%' },
    pop:  { from: { opacity: 0, transform: 'scale(0)' }, to: { opacity: 1, transform: 'scale(1)' }, ease: 'cubic-bezier(.34,1.56,.64,1)' },
    skew: { from: { opacity: 0, transform: `translateX(${-em * 0.4}px) skewX(-24deg)` }, to: { opacity: 1, transform: 'translateX(0) skewX(0deg)' }, ease: 'cubic-bezier(.16,1,.3,1)', origin: '50% 100%' }
  });
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function setup(el) {
    const small = el.classList.contains('split-text');
    const em = parseFloat(getComputedStyle(el).fontSize) || 16;
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    const chars = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(node => {
      let v = node.nodeValue;
      if (!v.trim()) return;
      const p = node.previousSibling, n = node.nextSibling;
      if (!p || p.nodeName === 'BR') v = v.replace(/^\s+/, '');
      if (!n || n.nodeName === 'BR') v = v.replace(/\s+$/, '');
      const frag = document.createDocumentFragment();
            v.split(/(\s+)/).forEach(part => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
        const word = document.createElement('span');
        word.className = 'split-word'; word.setAttribute('aria-hidden', 'true');
        [...part].forEach(ch => {
          const s = document.createElement('span');
          s.className = 'split-char';
          s.textContent = ch;
          word.appendChild(s);
          chars.push(s);
        });
        frag.appendChild(word);
      });
      node.replaceWith(frag);
    });
    el.classList.add('is-split');

    const finish = () => { if (SPLIT.hover === 'lift') hover(el, chars, em); };
    if (reduced) { finish(); return; }

    const fx = effects(em)[SPLIT.effect] || effects(em).rise;
    let done = 0;
        const ds = el.dataset;
    const per = ds.delay !== undefined ? parseFloat(ds.delay) : Math.min(small ? SPLIT.smallDelay : SPLIT.delay, 1800 / Math.max(chars.length, 1));
    const dur = ds.duration !== undefined ? parseFloat(ds.duration) : SPLIT.duration;
    const startAt = ds.start !== undefined ? parseFloat(ds.start) : (small ? SPLIT.smallStart : 0);
    chars.forEach((c, i) => {
      if (fx.origin) c.style.transformOrigin = fx.origin;
           const a = c.animate([fx.from, fx.to], { duration: dur * 1000, delay: startAt + i * per, easing: fx.ease, fill: 'backwards' });
      a.onfinish = () => { if (++done === chars.length) finish(); };
    });
  }

  // Hover: letters near the cursor float up on a soft spring
  function hover(el, chars, em) {
    const lift = em * 0.2, radius = em * 1.15, K = 180, D = 19;
    const sp = chars.map(() => ({ y: 0, v: 0 }));
    const ptr = { x: 0, y: 0, inside: false };
    let raf = 0, last = 0, centers = null;
    const measure = () => {
      const box = el.getBoundingClientRect();
      centers = chars.map((c, i) => { const r = c.getBoundingClientRect(); return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top - sp[i].y }; });
    };
    const tick = now => {
      raf = 0;
      const dt = Math.min(0.032, Math.max(0.001, (now - last) / 1000)); last = now;
      let moving = false;
      chars.forEach((c, i) => {
        let target = 0;
        if (ptr.inside && centers) {
          const dx = (centers[i].x - ptr.x) / radius, dy = (centers[i].y - ptr.y) / (radius * 1.4);
          target = -lift * Math.exp(-(dx * dx + dy * dy) * 0.5);
        }
        const s = sp[i];
        s.v += (K * (target - s.y) - D * s.v) * dt; s.y += s.v * dt;
        if (Math.abs(target - s.y) < 0.02 && Math.abs(s.v) < 0.05) { s.y = target; s.v = 0; } else moving = true;
        c.style.translate = Math.abs(s.y) > 0.01 ? `0 ${s.y.toFixed(2)}px` : '';
      });
      if (moving) raf = requestAnimationFrame(tick);
    };
    const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
    const locate = e => { const b = el.getBoundingClientRect(); ptr.x = e.clientX - b.left; ptr.y = e.clientY - b.top; };
    el.addEventListener('pointerenter', e => { locate(e); ptr.inside = true; measure(); wake(); });
    el.addEventListener('pointermove', e => { locate(e); ptr.inside = true; if (!centers) measure(); wake(); });
    el.addEventListener('pointerleave', () => { ptr.inside = false; wake(); });
    addEventListener('resize', () => { centers = null; });
  }

  const heads = document.querySelectorAll('.split-heading, .split-text');
  const start = () => {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { io.unobserve(e.target); setup(e.target); }
    }), { threshold: 0.1, rootMargin: '0px 0px -8% 0px' });
    heads.forEach(h => io.observe(h));
  };
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(start);
})();

/* ---------- Parallax carousel (services) – vanilla port of the "draggable carousel with parallax" idea ---------- */
const PARALLAX = {
  imageWidth: 360,        // card width in px (shrinks automatically on small screens)
  imageHeight: 480,       // card height in px (keeps this ratio)
  gap: 32,                // space between cards
  parallaxIntensity: 0.4, // how far the picture inside each card slides (0 = none)
  lerp: 0.08,             // smoothness (lower = floatier)
  wheelSensitivity: 1,    // sideways trackpad / mouse-wheel speed
  dragSensitivity: 1.4,   // drag speed
  loop: true,             // endless carousel
  autoplaySpeed: 40,      // slow drift in px per second (0 = off)
  pauseOnHover: true
};

(function () {
  const root = document.getElementById('pc');
  if (!root) return;
  const o = PARALLAX;
  const track = root.querySelector('.pc-track');
  const bar = root.querySelector('.pc-bar span');
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let items = [...track.children];
  const count = items.length;

  items.forEach(it => {
    const img = it.dataset.img;
    if (!img) return;
    const bg = it.querySelector('.svc-bg');
    bg.style.background = `url("${img}") center / cover no-repeat`;   // your photo replaces the gradient
  });
  if (o.loop) {                         // clone cards so a wide screen never shows an empty gap
    let k = 0;
    const want = count * Math.ceil(10 / count);   // whole sets, so the order never breaks
    while (track.children.length < want) {
      const c = items[k % count].cloneNode(true);
      c.setAttribute('aria-hidden', 'true'); c.querySelectorAll('a,button').forEach(x => x.tabIndex = -1);
      track.appendChild(c); k++;
    }
    items = [...track.children];
  } else root.classList.add('no-loop');

  let vw = 0, W = 0, H = 0, step = 0, total = 0;
  let pos = 0, target = 0, dragging = false, lastX = 0, hovering = false, visible = true, last = performance.now();

  function layout() {
    vw = root.clientWidth;
    W = Math.min(o.imageWidth, vw * 0.74);
    H = Math.round(W * o.imageHeight / o.imageWidth);
    step = W + o.gap; total = step * items.length;
    track.style.height = H + 'px';
    const bgW = W * (1 + o.parallaxIntensity);
    items.forEach(it => {
      it.style.width = W + 'px'; it.style.height = H + 'px';
      const bg = it.querySelector('.svc-bg'); bg.style.width = bgW + 'px'; bg.style.left = -(bgW - W) / 2 + 'px';
    });
  }

  function render() {
    const maxPos = (count - 1) * step;
    for (let i = 0; i < items.length; i++) {
      let d = i * step - pos;
      if (o.loop) d = ((d + total / 2) % total + total) % total - total / 2;
      const x = d + (vw - W) / 2;
      const c = Math.max(-1.2, Math.min(1.2, (x + W / 2 - vw / 2) / (vw / 2 + W / 2)));
      const it = items[i];
      it.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`;
      it.firstElementChild.style.transform = `translate3d(${(-c * o.parallaxIntensity * W / 2).toFixed(1)}px,0,0)`;
    }
    if (bar && !o.loop) bar.style.width = (maxPos ? Math.max(0, Math.min(1, pos / maxPos)) * 100 : 100) + '%';
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!visible) return;
    if (!dragging && !reduced && o.autoplaySpeed && !(o.pauseOnHover && hovering)) target += o.autoplaySpeed * dt;
    if (!o.loop) target = Math.max(0, Math.min((count - 1) * step, target));
    pos += (target - pos) * (1 - Math.pow(1 - o.lerp, dt * 60));
    render();
  }

  root.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    dragging = true; lastX = e.clientX; root.classList.add('dragging'); root.setPointerCapture(e.pointerId);
  });
  root.addEventListener('pointermove', e => {
    if (!dragging) return;
    target -= (e.clientX - lastX) * o.dragSensitivity; lastX = e.clientX;
  });
  const stop = () => { dragging = false; root.classList.remove('dragging'); };
  root.addEventListener('pointerup', stop); root.addEventListener('pointercancel', stop);
  root.addEventListener('pointerenter', () => { hovering = true; });
  root.addEventListener('pointerleave', () => { hovering = false; });
  root.addEventListener('wheel', e => {
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); target += e.deltaX * o.wheelSensitivity; }
  }, { passive: false });
  root.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') target += step; if (e.key === 'ArrowLeft') target -= step;
  });
  root.addEventListener('dragstart', e => e.preventDefault());
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(root);
  addEventListener('resize', layout);
  layout(); render(); requestAnimationFrame(frame);
})();
