/* Reels carousel – 9:16 boxes that loop and can be dragged (works on its own, no other file needs changing) */
const REELS = {
  imageWidth: 240,        // box width in px (height is calculated for 9:16)
  gap: 24,                // space between boxes
  parallaxIntensity: 0.25,// how far the picture slides inside each box (0 = none)
  lerp: 0.08,             // smoothness (lower = floatier)
  wheelSensitivity: 1,    // sideways trackpad speed
  dragSensitivity: 1.4,   // drag speed
  autoplaySpeed: -35,     // drift speed in px/second. Negative = moves right, positive = moves left, 0 = off
  pauseOnHover: true
};

(function () {
  const root = document.getElementById('rc');
  if (!root) return;
  const o = REELS;
  const track = root.querySelector('.pc-track');
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let items = [...track.children];
  const count = items.length;

  items.forEach(it => {                                   // photo or video for each box
    const bg = it.querySelector('.svc-bg');
    if (it.dataset.img) bg.style.background = `url("${it.dataset.img}") center / cover no-repeat`;
  });

  const stepGuess = Math.min(o.imageWidth, window.innerWidth * 0.62) + o.gap;
  const need = Math.ceil(Math.max(screen.width, window.innerWidth) / stepGuess) + 3;
  const want = count * Math.ceil(need / count);              // only as many clones as the screen needs, so the loop never shows a gap
  for (let k = 0; track.children.length < want; k++) {
    const c = items[k % count].cloneNode(true);
    c.setAttribute('aria-hidden', 'true');
    track.appendChild(c);
  }
  items = [...track.children];

  // Videos play only while on screen AND while the carousel is calm. While you drag fast they freeze on their current frame
  // (decoding many videos while moving is what caused the lag) and start again right after.
  const seen = new Set();
  let held = false, calm = 0;
  const players = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { seen.add(e.target); if (!held) e.target.play().catch(() => {}); }
    else { seen.delete(e.target); e.target.pause(); }
  }), { threshold: 0.2 });
  items.forEach(it => {
    const src = it.dataset.reel;
    if (!src) return;
    const v = document.createElement('video');
    v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true; v.preload = 'metadata';
    v.src = src; v.setAttribute('aria-hidden', 'true');
    it.querySelector('.svc-bg').appendChild(v);
    if (!reduced) players.observe(v);
  });

  let vw = 0, W = 0, H = 0, step = 0, total = 0;
  let pos = 0, target = 0, dragging = false, lastX = 0, hovering = false, visible = true, last = performance.now();

  function layout() {
    vw = root.clientWidth;
    W = Math.min(o.imageWidth, vw * 0.62);
    H = Math.round(W * 16 / 9);                            // 9:16
    step = W + o.gap; total = step * items.length;
    track.style.height = H + 'px';
    const bgW = W * (1 + o.parallaxIntensity);
    items.forEach(it => {
      it.style.width = W + 'px'; it.style.height = H + 'px';
      const bg = it.querySelector('.svc-bg'); bg.style.width = bgW + 'px'; bg.style.left = -(bgW - W) / 2 + 'px';
    });
  }

  function render() {
    for (let i = 0; i < items.length; i++) {
      let d = i * step - pos;
      d = ((d + total / 2) % total + total) % total - total / 2;
      const x = d + (vw - W) / 2;
      const c = Math.max(-1.2, Math.min(1.2, (x + W / 2 - vw / 2) / (vw / 2 + W / 2)));
      items[i].style.transform = `translate3d(${x.toFixed(1)}px,0,0)`;
      items[i].firstElementChild.style.transform = `translate3d(${(-c * o.parallaxIntensity * W / 2).toFixed(1)}px,0,0)`;
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!visible) return;
    if (!dragging && !reduced && o.autoplaySpeed && !(o.pauseOnHover && hovering)) target += o.autoplaySpeed * dt;
    pos += (target - pos) * (1 - Math.pow(1 - o.lerp, dt * 60));
    const moving = dragging || Math.abs(target - pos) > 30;      // 30px = fast movement, slow drifting does not count
    if (moving) { calm = 0; if (!held) { held = true; seen.forEach(v => v.pause()); } }
    else if (held && (calm += dt) > 0.2) { held = false; seen.forEach(v => v.play().catch(() => {})); }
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
