/* MoltenMetal – vanilla JS port of the React Bits component (WebGL2 shader background).
   Usage: const bg = MoltenMetal(document.getElementById('molten-bg'), { ...options }); bg.destroy() to remove. */
(function () {
  const MAX_COLORS = 6, TRAIL = 16, MAX_FLARES = 8;
  const SAMPLE_SECONDS = 0.06, TRAIL_SECONDS = 0.9, FLARE_SECONDS = 1.8, INTRO_SECONDS = 2.4, FLOW_START = 0.4;
  const BALANCE = { molten: 0.5, ember: 0.3, frost: 0.7 };

  const VERTEX = `#version 300 es
in vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

  const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uResolution;
uniform float uTime;
uniform float uClock;
uniform float uScale;
uniform float uDetail;
uniform float uGlow;
uniform float uThickness;
uniform float uSwirl;
uniform float uFold;
uniform float uBlackPoint;
uniform float uBrightness;
uniform float uBalance;
uniform float uGrain;
uniform float uOpacity;
uniform vec2 uOffset;
uniform vec2 uRotation;
uniform vec2 uDrift;
uniform vec3 uColors[${MAX_COLORS}];
uniform int uColorCount;
uniform vec3 uBackground;
uniform float uOpaque;
uniform float uLight;
uniform vec3 uReveal;
uniform vec4 uTrail[${TRAIL}];
uniform float uTrailWeight[${TRAIL}];
uniform int uTrailCount;
uniform vec4 uFlares[${MAX_FLARES}];
uniform int uFlareCount;
uniform vec4 uHeat;
out vec4 outColor;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

vec3 palette(float g) {
  if (uColorCount <= 1) return uColors[0];
  float t = g < uBalance ? 0.5 * g / uBalance : 0.5 + 0.5 * (g - uBalance) / (1.0 - uBalance);
  float scaled = t * float(uColorCount - 1);
  int index = int(min(floor(scaled), float(uColorCount - 2)));
  return mix(uColors[index], uColors[index + 1], smoothstep(0.0, 1.0, scaled - float(index)));
}

float warmth(float age, float weight, vec2 offset) {
  float life = clamp(age / ${TRAIL_SECONDS.toFixed(2)}, 0.0, 1.0);
  vec2 spread = offset / (uHeat.z * (1.0 + 0.8 * life));
  return weight * (1.0 - life) * (1.0 - life) * exp(-dot(spread, spread));
}

float trailHeat(vec2 q) {
  float heat = 0.0;
  for (int k = 0; k < ${TRAIL}; k++) {
    if (k >= uTrailCount) break;
    vec4 a = uTrail[k];
    float weight = uTrailWeight[k];
    heat = max(heat, warmth(a.z, weight, q - a.xy));
    int next = min(k + 1, ${TRAIL - 1});
    if (next == k || next >= uTrailCount) continue;
    vec4 b = uTrail[next];
    float older = uTrailWeight[next];
    vec2 ab = b.xy - a.xy;
    float span = dot(ab, ab);
    float t = span > 1e-10 ? clamp(dot(q - a.xy, ab) / span, 0.0, 1.0) : 0.0;
    float even = smoothstep(0.0, uHeat.z, sqrt(span));
    float age = mix(min(a.w, b.z), mix(a.w, b.z, t), even);
    float strength = mix(max(weight, older), mix(weight, older, t), even);
    heat = max(heat, warmth(age, strength, q - a.xy - ab * t));
  }
  return heat;
}

float flareHeat(vec2 q) {
  float heat = 0.0;
  for (int k = 0; k < ${MAX_FLARES}; k++) {
    if (k >= uFlareCount) break;
    vec4 f = uFlares[k];
    float life = clamp(f.z / ${FLARE_SECONDS.toFixed(2)}, 0.0, 1.0);
    float rise = 1.0 - exp(-f.z / 0.07);
    float fall = exp(-3.0 * life) * (1.0 - life) * (1.0 - life);
    vec2 offset = (q - f.xy) / (uHeat.z * (0.9 + 1.6 * sqrt(life)));
    heat += rise * fall * exp(-dot(offset, offset));
  }
  return heat;
}

void main() {
  float time = uTime;
  vec2 uv = (gl_FragCoord.xy - 0.5 * uResolution) / uResolution.y;
  vec2 q = uv - uOffset;
  vec2 view = vec2(q.x * uRotation.x - q.y * uRotation.y, q.x * uRotation.y + q.y * uRotation.x);
  vec2 p = uScale * view - 0.5;
  p += uDrift;

  float heat = 0.0;
  float flare = 0.0;
  if (uHeat.w > 0.5) {
    heat = trailHeat(uv) * uHeat.x;
    flare = flareHeat(uv) * uHeat.y;
  }
  float power = uThickness * (1.0 + (heat + flare) * 0.45);

  vec2 i = p;
  float c = 0.0;
  float blurred = 0.0;
  float r = length(p + vec2(sin(time), sin(time * 0.3 + 5.0)) * 0.5);
  float d = length(p);
  float rot = d + time + p.x * uSwirl;
  float cosRot = cos(rot);
  mat2 warp = mat2(cos(rot - sin(time / 5.0)), sin(rot), -sin(cosRot - time), cosRot) * uFold;
  float layers = ceil(uDetail);

  for (float n = 0.0; n < 8.0; n++) {
    if (n >= layers) break;
    p *= warp;
    float t = r - time / (n + 3.0);
    i -= p + vec2(cos(t - i.x - r) + sin(t + i.y), sin(t - i.y) + cos(t + i.x) + r);
    float l = length(vec2(sin(i.x + t), cos(i.y + t)));
    float footprint = 0.5 * length(vec2(dFdx(l), dFdy(l)));
    l = sqrt(l * l + footprint * footprint);
    float weight = clamp(uDetail - n, 0.0, 1.0);
    c += weight * uGlow / (power == 1.0 ? l : pow(max(l, 1e-6), power));
    if (uReveal.y > 0.5) blurred += weight * uGlow / sqrt(l * l + 0.0025);
  }

  c /= 6.0;
  c *= 1.0 + heat * 0.25 + flare * 0.6;

  float reveal = 1.0;
  float front = 0.0;
  if (uReveal.y > 0.5) {
    float level = log(max(blurred / 6.0, 1e-5)) - uReveal.x;
    reveal = smoothstep(-1.0, 1.0, level) * smoothstep(0.0, 0.08, uReveal.z);
    front = 0.2 * exp(-level * level * 1.5) * smoothstep(-2.6, -0.6, uReveal.x);
  }

  float g = clamp(max(c - uBlackPoint, 0.0) * uBrightness + front, 0.0, 1.0);
  vec3 col = palette(g);
  float noise = hash(gl_FragCoord.xy + fract(uClock) * 97.0) - 0.5;
  float a;
  if (uLight < 0.5) {
    a = g + noise * uGrain;
  } else {
    float lift = max(g - 0.03, 0.0) / 0.97;
    a = (1.0 - exp(-6.0 * lift)) / (1.0 - exp(-6.0)) + noise * uGrain * g;
  }
  a = clamp(a + noise / 255.0, 0.0, 1.0) * reveal * uOpacity;

  if (uOpaque > 0.5) {
    outColor = vec4(mix(uBackground, col, a), 1.0);
  } else {
    outColor = vec4(col * a, a);
  }
}`;

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  let probe = null;
  const parseColor = (value, fallback) => {
    if (value === 'transparent') return null;
    if (!probe) probe = document.createElement('canvas').getContext('2d');
    if (!probe) return fallback;
    probe.fillStyle = '#000000';
    probe.fillStyle = value;
    const text = probe.fillStyle;
    if (text.startsWith('#')) {
      const hex = parseInt(text.slice(1), 16);
      return [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
    }
    const m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/.exec(text);
    if (!m) return fallback;
    if (m[4] !== undefined && Number(m[4]) === 0) return null;
    return [Number(m[1]) / 255, Number(m[2]) / 255, Number(m[3]) / 255];
  };
  const compile = (gl, type, src) => {
    const sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, src); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { gl.deleteShader(sh); return null; }
    return sh;
  };
  const prefersReduced = () => (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) || false;

  window.MoltenMetal = function (container, opts) {
    const o = Object.assign({
      colors: ['#5227FF', '#FF9FFC'], coreColor: '#FFFFFF', backgroundColor: 'transparent', lightMode: false,
      speed: 0.35, scale: 4, detail: 3, glow: 1.6, thickness: 1, swirl: 1, turbulence: 0.2, haze: 0.75,
      brightness: 1.3, colorMode: 'molten', rotation: 0, offsetX: 0, offsetY: 0, drift: 0.3, grain: 0.05,
      opacity: 1, intro: true, mouseInteraction: true, mouseStrength: 0.5, flareOnClick: true, paused: false, dpr: 2
    }, opts || {});
    const s = {
      palette: o.colors.slice(0, MAX_COLORS - 1).concat(o.coreColor).map(v => parseColor(v, [1, 1, 1]) || [1, 1, 1]),
      paper: parseColor(o.backgroundColor, null), lightMode: o.lightMode, speed: o.speed,
      scale: Math.max(0.1, o.scale), detail: clamp(o.detail, 1, 8), glow: Math.max(0, o.glow),
      thickness: clamp(o.thickness, 0.2, 3), swirl: o.swirl, fold: -o.turbulence,
      blackPoint: 0.2 * (1 - clamp(o.haze, 0, 1)), brightness: Math.max(0, o.brightness),
      balance: BALANCE[o.colorMode] !== undefined ? BALANCE[o.colorMode] : 0.5,
      rotation: (o.rotation * Math.PI) / 180, offset: [o.offsetX, o.offsetY], drift: Math.max(0, o.drift),
      grain: Math.max(0, o.grain), opacity: clamp(o.opacity, 0, 1), intro: o.intro,
      mouseInteraction: o.mouseInteraction, mouseStrength: clamp(o.mouseStrength, 0, 1),
      flareOnClick: o.flareOnClick, paused: o.paused, dpr: Math.max(0.5, o.dpr)
    };

    const canvas = document.createElement('canvas');
    canvas.className = 'molten-metal-canvas';
    container.appendChild(canvas);
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: true, powerPreference: 'high-performance' });
    const noop = { destroy() { canvas.remove(); } };
    if (!gl) { canvas.remove(); return noop; }
    const vs = compile(gl, gl.VERTEX_SHADER, VERTEX), fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT), program = gl.createProgram();
    if (!vs || !fs || !program) { canvas.remove(); return noop; }
    gl.attachShader(program, vs); gl.attachShader(program, fs);
    gl.bindAttribLocation(program, 0, 'aPosition');
    gl.linkProgram(program); gl.deleteShader(vs); gl.deleteShader(fs);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { gl.deleteProgram(program); canvas.remove(); return noop; }

    const u = {};
    ['uResolution','uTime','uClock','uScale','uDetail','uGlow','uThickness','uSwirl','uFold','uBlackPoint','uBrightness','uBalance','uGrain','uOpacity','uOffset','uRotation','uDrift','uColors','uColorCount','uBackground','uOpaque','uLight','uReveal','uTrail','uTrailWeight','uTrailCount','uFlares','uFlareCount','uHeat']
      .forEach(n => { u[n] = gl.getUniformLocation(program, n); });

    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.useProgram(program);

    const colorData = new Float32Array(MAX_COLORS * 3), trailData = new Float32Array(TRAIL * 4),
          weightData = new Float32Array(TRAIL), flareData = new Float32Array(MAX_FLARES * 4);
    const st = { width: 1, height: 1, time: FLOW_START, clock: 0, last: 0, raf: 0, visible: true, introAt: -1,
      pointer: [0.5, 0.5], inside: false, presence: 0, drift: [0, 0], trail: [], flares: [], quiet: 0 };

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, s.dpr);
      const w = Math.max(1, Math.round(container.clientWidth * ratio)), h = Math.max(1, Math.round(container.clientHeight * ratio));
      if (w === st.width && h === st.height) return;
      st.quiet = 0; st.width = w; st.height = h; canvas.width = w; canvas.height = h;
    };
    const toView = p => [(p[0] - 0.5) * (st.width / Math.max(st.height, 1)), 0.5 - p[1]];
    const introProgress = reduced => (!s.intro || reduced || st.introAt < 0) ? 1 : clamp((st.clock - st.introAt) / INTRO_SECONDS, 0, 1);

    const render = reduced => {
      const progress = introProgress(reduced), aspect = st.width / Math.max(st.height, 1);
      gl.viewport(0, 0, st.width, st.height);
      gl.uniform2f(u.uResolution, st.width, st.height);
      gl.uniform1f(u.uTime, st.time); gl.uniform1f(u.uClock, st.clock);
      gl.uniform1f(u.uScale, s.scale); gl.uniform1f(u.uDetail, s.detail);
      gl.uniform1f(u.uGlow, s.glow * 0.1); gl.uniform1f(u.uThickness, s.thickness);
      gl.uniform1f(u.uSwirl, s.swirl); gl.uniform1f(u.uFold, s.fold);
      gl.uniform1f(u.uBlackPoint, s.blackPoint); gl.uniform1f(u.uBrightness, s.brightness);
      gl.uniform1f(u.uBalance, s.balance); gl.uniform1f(u.uGrain, s.grain); gl.uniform1f(u.uOpacity, s.opacity);
      gl.uniform2f(u.uOffset, s.offset[0] * aspect, -s.offset[1]);
      gl.uniform2f(u.uRotation, Math.cos(s.rotation), Math.sin(s.rotation));
      gl.uniform2f(u.uDrift, st.drift[0], st.drift[1]);
      colorData.fill(0); s.palette.forEach((rgb, i) => colorData.set(rgb, i * 3));
      gl.uniform3fv(u.uColors, colorData); gl.uniform1i(u.uColorCount, s.palette.length);
      const pc = s.paper || [0, 0, 0];
      gl.uniform3f(u.uBackground, pc[0], pc[1], pc[2]); gl.uniform1f(u.uOpaque, s.paper ? 1 : 0);
      gl.uniform1f(u.uLight, s.lightMode ? 1 : 0);
      gl.uniform3f(u.uReveal, Math.log(1.6) + Math.log(0.01 / 1.6) * progress, progress < 1 ? 1 : 0, progress);
      trailData.fill(0); weightData.fill(0);
      st.trail.forEach((pt, i) => { const v = toView(pt.at); trailData.set([v[0], v[1], st.clock - pt.time, st.clock - pt.arrive], i * 4); weightData[i] = pt.weight; });
      gl.uniform4fv(u.uTrail, trailData); gl.uniform1fv(u.uTrailWeight, weightData); gl.uniform1i(u.uTrailCount, st.trail.length);
      flareData.fill(0);
      st.flares.forEach((f, i) => { const v = toView(f.at); flareData.set([v[0], v[1], st.clock - f.time, 1], i * 4); });
      gl.uniform4fv(u.uFlares, flareData); gl.uniform1i(u.uFlareCount, st.flares.length);
      gl.uniform4f(u.uHeat, s.mouseStrength * 2, 3.2, 0.2, (st.trail.length > 0 || st.flares.length > 0) ? 1 : 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const updateTrail = dt => {
      const wanted = s.mouseInteraction && st.inside && s.mouseStrength > 0;
      st.presence += ((wanted ? 1 : 0) - st.presence) * (1 - Math.exp(-dt / 0.25));
      st.trail = st.trail.filter(p => p.live || st.clock - p.time < TRAIL_SECONDS);
      const head = st.trail[0];
      if (!wanted) { if (head && head.live) head.live = false; return st.trail.length > 0; }
      if (!head || !head.live) {
        st.trail.unshift({ at: st.pointer.slice(), time: st.clock, arrive: st.clock, weight: st.presence, live: true });
      } else {
        if (head.at[0] !== st.pointer[0] || head.at[1] !== st.pointer[1]) {
          const last = st.trail[1];
          const gap = last ? Math.hypot(last.at[0] - head.at[0], last.at[1] - head.at[1]) : Infinity;
          const settled = st.clock - head.arrive > SAMPLE_SECONDS;
          if (gap > 0.004 && (!last || settled || st.clock - last.time >= SAMPLE_SECONDS)) {
            st.trail.splice(1, 0, Object.assign({}, head, { at: head.at.slice(), time: st.clock, live: false }));
          }
          head.at = st.pointer.slice(); head.arrive = st.clock;
        }
        head.time = st.clock; head.weight = st.presence;
      }
      if (st.trail.length > TRAIL) st.trail.length = TRAIL;
      return st.trail.length > 0;
    };

    const tick = now => {
      st.raf = requestAnimationFrame(tick);
      if (!st.visible || document.hidden) { st.last = now; return; }
      const dt = st.last ? Math.min((now - st.last) / 1000, 0.1) : 0;
      st.last = now;
      const reduced = prefersReduced();
      st.clock += dt;
      if (st.introAt < 0) st.introAt = st.clock;
      if (!s.paused && !reduced) st.time += dt * s.speed;
      const leaning = s.mouseInteraction && st.inside && !reduced;
      const gx = leaning ? (st.pointer[0] - 0.5) * s.drift * 2 : 0, gy = leaning ? (0.5 - st.pointer[1]) * s.drift * 2 : 0;
      const ease = 1 - Math.exp(-dt / 0.33);
      st.drift[0] += (gx - st.drift[0]) * ease; st.drift[1] += (gy - st.drift[1]) * ease;
      const drifting = Math.abs(gx - st.drift[0]) + Math.abs(gy - st.drift[1]) > 0.0005;
      const heating = updateTrail(dt);
      st.flares = st.flares.filter(f => st.clock - f.time < FLARE_SECONDS);
      const still = s.paused || reduced;
      const transient = heating || drifting || st.flares.length > 0 || introProgress(reduced) < 1;
      if (transient || !still) st.quiet = 0; else st.quiet += 1;
      if (st.quiet > 3) return;
      resize(); render(reduced);
    };

    const local = e => {
      const r = container.getBoundingClientRect();
      return { x: (e.clientX - r.left) / Math.max(r.width, 1), y: (e.clientY - r.top) / Math.max(r.height, 1),
        inside: e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom };
    };
    const onMove = e => { const p = local(e); st.inside = p.inside; if (p.inside) st.pointer = [p.x, p.y]; };
    const onLeave = () => { st.inside = false; };
    const onDown = e => {
      if (!s.flareOnClick || e.button !== 0 || prefersReduced()) return;
      if (e.target instanceof Element && e.target.closest('a, button, input, textarea, select, label, [role="button"], [data-video], .pc')) return;
      const p = local(e); if (!p.inside) return;
      st.flares.push({ at: [p.x, p.y], time: st.clock });
      if (st.flares.length > MAX_FLARES) st.flares.shift();
    };

    const vis = new IntersectionObserver(es => { st.visible = es.some(x => x.isIntersecting); });
    vis.observe(container);
    const sizes = new ResizeObserver(() => { st.quiet = 0; });
    sizes.observe(container);
    resize();
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown);
    document.documentElement.addEventListener('pointerleave', onLeave);
    st.raf = requestAnimationFrame(tick);

    return {
      destroy() {
        cancelAnimationFrame(st.raf); vis.disconnect(); sizes.disconnect();
        window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerdown', onDown);
        document.documentElement.removeEventListener('pointerleave', onLeave);
        gl.deleteProgram(program); gl.deleteBuffer(buffer); gl.deleteVertexArray(vao);
        const ext = gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext();
        canvas.remove();
      }
    };
  };
})();
