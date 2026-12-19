/* Contact card that tilts in 3D, follows your cursor and flips on click (plain JavaScript, no libraries) */
const CARD = {
  rotationIntensity: 1,   // how far the card tilts (0 = none, 2 = a lot)
  parallaxIntensity: 1,   // how much the text layers float above the card (0 = flat)
  scaleOnHover: 1.05,     // zoom when the mouse is over the card
  showShine: true,        // moving light reflection
  showShadow: true,       // soft shadow that follows the tilt
  maxTilt: 14             // degrees at full tilt
};

(function () {
  const root = document.getElementById('cc');
  if (!root) return;
  const o = CARD;
  const tilt = root.querySelector('.cc-tilt');
  const flip = root.querySelector('.cc-flip');
  const layers = [...root.querySelectorAll('[data-depth]')];
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!o.showShine) root.classList.add('no-shine');
  if (!o.showShadow) root.classList.add('no-shadow');

  let tx = 0, ty = 0, cx = 0, cy = 0, amount = 0, goal = 0, raf = 0, last = 0;

  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const k = 1 - Math.pow(1 - 0.12, dt * 60);
    cx += (tx - cx) * k; cy += (ty - cy) * k; amount += (goal - amount) * k;
    const rx = -cy * o.maxTilt * o.rotationIntensity, ry = cx * o.maxTilt * o.rotationIntensity;
    tilt.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(${(1 + (o.scaleOnHover - 1) * amount).toFixed(4)})`;
    layers.forEach(l => {
      const d = parseFloat(l.dataset.depth) * o.parallaxIntensity;
      l.style.transform = `translate3d(${(cx * d).toFixed(2)}px,${(cy * d).toFixed(2)}px,0)`;
    });
    root.style.setProperty('--sx', (-cx * 22).toFixed(1) + 'px');
    root.style.setProperty('--sy', (22 - cy * 16).toFixed(1) + 'px');
    root.style.setProperty('--shine', amount.toFixed(3));
    const moving = Math.abs(tx - cx) + Math.abs(ty - cy) + Math.abs(goal - amount) > 0.002;
    raf = moving ? requestAnimationFrame(loop) : 0;
  }
  const wake = () => { if (!raf && !reduced) { last = performance.now(); raf = requestAnimationFrame(loop); } };

  function point(e) {
    const r = root.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
    tx = Math.max(-1, Math.min(1, (px - 0.5) * 2)); ty = Math.max(-1, Math.min(1, (py - 0.5) * 2));
    root.style.setProperty('--mx', (px * 100).toFixed(1) + '%'); root.style.setProperty('--my', (py * 100).toFixed(1) + '%');
    goal = 1; wake();
  }
  root.addEventListener('pointermove', point);
  root.addEventListener('pointerenter', point);
  root.addEventListener('pointerleave', () => { tx = 0; ty = 0; goal = 0; wake(); });

  // click or Enter flips the card (links on the back keep working)
  const toggle = () => { flip.classList.toggle('flipped'); root.setAttribute('aria-pressed', flip.classList.contains('flipped')); };
  root.addEventListener('click', e => { if (!e.target.closest('a')) toggle(); });
  root.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest('a')) { e.preventDefault(); toggle(); }
  });
})();
