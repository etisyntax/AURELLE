// The homepage film: five photographs on one WebGL canvas, joined by kitchen steam
// that climbs the frame as the guest scrolls. No library, one shader.
//
// Scroll position (0 to 1) is the only input. Everything on screen is worked out from
// it, so scrolling back plays the film backwards exactly.

/** Where each change of scene starts, and how long the steam takes to pass. */
export const CUTS = [0.17, 0.4, 0.6, 0.8];
export const CUT_LENGTH = 0.095;

// Camera positions are measured in picture widths: the centre of the view, then its height.
type View = [x: number, y: number, height: number];
type Scene = { src: string; width: [phone: number, laptop: number]; phone: [View, View]; laptop: (aspect: number) => [View, View] };

export type FilmPhotos = { room: string; ribeye: string; prawns: string; drink: string };

const scenes = (p: FilmPhotos): Scene[] => [
  // The dining room: starts wide on the lamp, moves in towards the tables.
  { src: p.room, width: [1400, 2200], phone: [[0.72, 0.333, 0.66], [0.4, 0.36, 0.56]],
    laptop: (a) => { const h = Math.min(0.66, 1 / a); return [[0.5, 0.333, h], [0.46, 0.31, h * 0.76]]; } },
  // Jollof by candlelight. Its alpha channel marks the table, so the word can slip behind the plate.
  { src: "/film/jollof.webp", width: [0, 0], phone: [[0.55, 0.6, 1.6], [0.61, 0.69, 1.15]],
    laptop: (a) => [[0.496 + 0.16 * 0.95 * a, 0.525, 0.95], [0.6 + 0.18 * 0.66 * a, 0.545, 0.66]] },
  { src: p.ribeye, width: [1400, 2200], phone: [[0.68, 0.37, 0.6], [0.735, 0.40, 0.47]],
    laptop: (a) => { const h = Math.min(0.66, 1 / a); return [[0.5, 0.34, h], [0.6, 0.385, h * 0.78]]; } },
  // Plate centre sits at (0.503, 0.7565); the shader drops everything outside its rim into the dark.
  { src: p.prawns, width: [1100, 1700], phone: [[0.503, 0.99, 2], [0.503, 0.94, 1.6]],
    laptop: (a) => [[0.503 + 0.17 * 1.1 * a, 0.7565, 1.1], [0.503 + 0.17 * 0.9 * a, 0.7565, 0.9]] },
  { src: p.drink, width: [1100, 1700], phone: [[0.5, 0.86, 1.4], [0.5, 0.94, 1.2]],
    // Never past the right edge of the picture, however wide the screen.
    laptop: (a) => [1.06, 0.92].map((h, i): View => [Math.min(0.5 - 0.18 * h * a, 1 - (h * a) / 2), 0.8 + i * 0.01, h]) as [View, View] },
];

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
/** 0 before a, 1 after b, eased in between. */
export const ramp = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const VERTEX = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;

const FRAGMENT = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 res, par; uniform float time, front, hero, wisp, phone; uniform int A, B;
uniform sampler2D t0, t1, t2, t3, t4, word; uniform vec3 V[5];
float rnd;
float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<5;i++){ s+=a*noise(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.3; a*=.5; } return s; }

// One photograph. q is measured in picture widths.
vec4 tap(sampler2D s, vec2 q){ vec2 sz = vec2(textureSize(s,0)); return texture(s, q*vec2(1., sz.x/sz.y)); }

vec3 shot(int s, vec2 p){
  vec3 v = V[s]; vec2 q = v.xy + vec2(p.x,-p.y)*v.z + par*.008*v.z; vec3 c; float behind = 1.;
  if(s==0){ c = tap(t0,q).rgb; c = c*c*(3.-2.*c)*.35 + c*.65; c *= 1.-.55*(1.-hero)*(1.-phone)*smoothstep(.12,.62,p.x)*smoothstep(.24,.05,p.y); }
  else if(s==1){ vec4 t = tap(t1,q); c = t.rgb; behind = t.a; }
  else if(s==2){ c = tap(t2,q).rgb*vec3(.97,.90,.82)*.92; c *= mix(mix(.07,1.,smoothstep(-.62,.20,p.x)), 1., phone); }
  else if(s==3){
    c = tap(t3,q).rgb*vec3(1.04,.98,.92);
    float d = distance(q, vec2(.503,.7565)); float table = .5*exp(-pow(max(d-.42,0.)/.30,2.)*2.2);
    c = mix(c, vec3(.060,.047,.040)*(.9+table), smoothstep(.4515,.4555,d));
  }
  else { c = tap(t4,q).rgb; c *= mix(vec3(1.), vec3(.80,.72,.63), smoothstep(.35,.75,dot(c,vec3(.333)))); }
  if(s<2){ vec2 w = vec2(gl_FragCoord.x/res.x, (.5-p.y)/.42); if(w.y<1.) c = mix(c, vec3(.96,.93,.88), texture(word,w).r*behind*.96); }
  c *= 1.-mix(.50,.74,hero)*smoothstep(.22,.47,p.y);                                                  // the header stays readable
  c *= 1.-phone*(s==0?.35*(1.-hero):.90)*smoothstep(.02,-.20,p.y);                       // and so do captions on a phone
  c *= 1.-.72*hero*smoothstep(.16,-.42,p.y);
  return c;
}

void main(){
  vec2 p = (gl_FragCoord.xy-.5*res)/res.y; rnd = hash(gl_FragCoord.xy*.37);
  float line = mix(-1.05,1.15,front), st = 0.; vec3 c; vec2 sp = vec2(p.x*1.25, p.y*1.5-time*.18);
  if(front>.001 && front<.999){
    vec2 w = vec2(fbm(sp*1.3+vec2(0.,time*.05)), fbm(sp*1.3+9.)); float n = fbm(sp*1.5+w*1.7);
    float d = p.y-(line+(n-.5)*.62), body = smoothstep(.30,-.10,d)*smoothstep(-.62,-.14,d), core = exp(-pow((d+.16)/.13,2.));
    st = clamp(body*smoothstep(.30,.80,n+.16)*.95+core*.92, 0., 1.);
    float sw = smoothstep(.05,-.05,d+.16);
    if(sw<.001) c = shot(A,p); else if(sw>.999) c = shot(B,p); else c = mix(shot(A,p), shot(B,p), sw);
    float li = fbm(sp*1.5+w*1.7+vec2(-.10,.12))-n;                                       // lit from one side, like a lamp in the room
    vec3 steam = vec3(.50,.45,.40)+li*vec3(.95,.82,.68); c = mix(c, steam, st*.97);
  } else c = shot(front>=.999?B:A, p);
  if(wisp>.001){                                                                        // the little steam that comes off hot food
    vec3 v = V[A]; vec2 r = (p-(vec2(.47,.60)-v.xy)/v.z*vec2(1.,-1.))*v.z/.55;
    float n = fbm(vec2(r.x*7.+.6*sin(r.y*5.-time*.5), r.y*3.2-time*.42)+fbm(r*5.-vec2(0.,time*.3))*1.3);
    float sh = smoothstep(.02,.12,r.y)*smoothstep(.62,.18,r.y)*exp(-pow(r.x/(.09+.26*max(r.y,0.)),2.));
    c = mix(c, vec3(.80,.74,.66), clamp(sh*smoothstep(.40,.78,n)*.9,0.,.6)*wisp*(1.-st)); }
  o = vec4(c+(rnd-.5)/255., 1.);
}`;

type Options = {
  photos: FilmPhotos; family: string;
  /** Scroll position through the film, 0 to 1. */
  progress: () => number;
  /** Called with the eased position every frame, for the captions. */
  onFrame: (p: number) => void;
  onReady: () => void;
  /** Called if the first photograph cannot be loaded. */
  onFail: () => void;
};

/** Starts the film. Throws if the browser has no WebGL 2. Returns a function that stops it. */
export function startFilm(canvas: HTMLCanvasElement, { photos, family, progress, onFrame, onReady, onFail }: Options) {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" });
  if (!gl) throw new Error("WebGL 2 is not available");
  const abort = new AbortController();
  const { signal } = abort;

  const program = gl.createProgram()!;
  for (const [type, code] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, code); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
    gl.attachShader(program, s);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? "link");
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(program, "a");
  gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const u = (n: string) => gl.getUniformLocation(program, n);
  const loc = { res: u("res"), par: u("par"), time: u("time"), front: u("front"), hero: u("hero"), wisp: u("wisp"), phone: u("phone"), A: u("A"), B: u("B"), V: u("V") };

  // Photographs, then the word. All start as one dark pixel.
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  ["t0", "t1", "t2", "t3", "t4", "word"].forEach((name, i) => {
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, i < 5 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(i < 5 ? [16, 14, 13, 255] : [0, 0, 0, 255]));
    gl.uniform1i(u(name), i);
  });
  const upload = (unit: number, source: TexImageSource) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source);
    if (unit < 5) gl.generateMipmap(gl.TEXTURE_2D);
  };

  const list = scenes(photos);
  const small = Math.min(innerWidth, innerHeight) < 700 ? 0 : 1;
  const load = async (i: number) => {
    const s = list[i];
    const direct = s.width[small] ? `${s.src}?fm=webp&fit=max&q=72&w=${s.width[small]}` : s.src;
    // If the photo service will not hand the file to a script, ask our own image optimiser for it.
    const viaUs = s.width[small] ? `/_next/image?url=${encodeURIComponent(s.src)}&w=${small ? 1920 : 1200}&q=75` : s.src;
    for (let tries = 0; tries < 3; tries++) {
      const src = tries === 1 ? viaUs : direct;
      try {
        const r = await fetch(src, { signal });
        if (!r.ok) throw new Error(String(r.status));
        const bitmap = await createImageBitmap(await r.blob(), { premultiplyAlpha: "none" });
        if (!signal.aborted) upload(i, bitmap);
        bitmap.close();
        return;
      } catch (e) {
        if (signal.aborted || tries === 2) throw e;
        await new Promise((done) => setTimeout(done, tries ? 1000 : 50));
      }
    }
  };

  let now = progress();
  let mx = 0, my = 0, ex = 0, ey = 0;
  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5;
  }, { passive: true, signal });

  // --- The word. RESERVED loses two letters and becomes SERVED as the plate arrives.
  const word = document.createElement("canvas"), wx = word.getContext("2d")!;
  const ALL = [..."RESERVED"], KEPT = ALL.slice(2);
  let wordKey = "";
  const drawWord = (aspect: number) => {
    const shown = now > 0.045 && now < 0.385;
    const key = shown ? `${canvas.width}:${now.toFixed(4)}` : "off";
    if (key === wordKey || (shown && now > 0.125 && now < CUTS[0] && wordKey === `held:${canvas.width}`)) return;
    wordKey = now > 0.125 && now < CUTS[0] ? `held:${canvas.width}` : key;
    const w = Math.min(canvas.width, 1800), W = w, H = Math.round((w / aspect) * 0.42);
    if (word.width !== W || word.height !== H) { word.width = W; word.height = H; }
    wx.fillStyle = "#000"; wx.fillRect(0, 0, W, H);
    if (shown) {
      const tall = aspect < 0.9, font = (s: number) => `500 ${s}px ${family}`;
      wx.textAlign = "center"; wx.textBaseline = "alphabetic"; wx.fillStyle = "#fff"; wx.font = font(100);
      const layout = (letters: string[]) => {
        const ws = letters.map((c) => wx.measureText(c).width / 100 + 0.24), total = ws.reduce((a, b) => a + b); let x = -total / 2;
        return { total, xs: ws.map((v) => { x += v; return x - v / 2; }) };
      };
      const full = layout(ALL), kept = layout(KEPT);
      // Always smaller than the headings (.film-title), however large the screen.
      const css = canvas.clientWidth, size = clamp(css * (tall ? 0.088 : 0.04), 32, 60) * (W / css), grow = mix(1, tall ? 1.16 : 1.12, ramp(0.2, 0.3, now));
      const base = H * (tall ? 0.66 : 0.68), go = ramp(CUTS[0], 0.215, now), slide = ramp(0.19, 0.285, now), out = ramp(0.335, 0.385, now);
      wx.font = font(size * grow);
      ALL.forEach((c, i) => {
        const inn = ramp(0.05 + i * 0.005, 0.085 + i * 0.005, now), keep = i - 2;
        const x = keep < 0 ? full.xs[i] : mix(full.xs[i], kept.xs[keep], slide);
        wx.globalAlpha = inn * (keep < 0 ? 1 - go : 1) * (1 - out);
        if (wx.globalAlpha > 0.004) wx.fillText(c, W / 2 + x * size * grow, base + (1 - inn) * size * 0.16 - (keep < 0 ? go * size * 0.18 : 0));
      });
      wx.globalAlpha = 1;
    }
    upload(5, word);
  };

  // --- Size. Drops resolution by itself if the device cannot keep up.
  let scale = 1, slow = 0, aspect = 0;
  const resize = () => {
    const r = canvas.getBoundingClientRect();
    if (!r.width) return;
    const d = Math.min(devicePixelRatio || 1, r.width < 800 ? 2 : 1.5) * scale, w = Math.round(r.width * d), h = Math.round(r.height * d);
    if (w === canvas.width && h === canvas.height && aspect) return;
    aspect = r.width / r.height; canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); wordKey = "";
  };
  const watcher = new ResizeObserver(resize); watcher.observe(canvas); resize();
  let visible = true;
  const seen = new IntersectionObserver((e) => { visible = e[0].isIntersecting; }); seen.observe(canvas);

  const views = new Float32Array(15);
  const draw = (t: number) => {
    const phone = aspect < 0.9;
    list.forEach((s, i) => {
      const [a, b] = phone ? s.phone : s.laptop(aspect);
      const from = i ? CUTS[i - 1] : 0.02, to = i < CUTS.length ? CUTS[i] + CUT_LENGTH : 1, k = ramp(from, to, now);
      const h = Math.exp(mix(Math.log(a[2]), Math.log(b[2]), k)), j = a[2] === b[2] ? k : (a[2] - h) / (a[2] - b[2]);
      views.set([mix(a[0], b[0], j), mix(a[1], b[1], j), h], i * 3);
    });
    let A = 0, B = 0, front = 0;
    CUTS.forEach((c, i) => { if (now >= c + CUT_LENGTH) { A = B = i + 1; } else if (now > c) { A = i; B = i + 1; front = (now - c) / CUT_LENGTH; } });
    ex += (mx - ex) * 0.06; ey += (my - ey) * 0.06;
    drawWord(aspect);
    gl.uniform2f(loc.res, canvas.width, canvas.height);
    gl.uniform2f(loc.par, ex, ey);
    gl.uniform1f(loc.time, ((t / 1000) % 3600) + 20);
    gl.uniform1f(loc.hero, 1 - ramp(0.03, 0.08, now));
    gl.uniform1f(loc.front, front);
    gl.uniform1f(loc.wisp, A === 1 ? ramp(CUTS[0] + CUT_LENGTH * 0.7, CUTS[0] + CUT_LENGTH + 0.03, now) : 0);
    gl.uniform1f(loc.phone, phone ? 1 : 0);
    gl.uniform1i(loc.A, A); gl.uniform1i(loc.B, B);
    gl.uniform3fv(loc.V, views);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  let frame = 0, before = 0;
  const tick = (t: number) => {
    frame = requestAnimationFrame(tick);
    const dt = Math.min(100, t - before); before = t;
    if (!visible) return;
    const target = progress();
    now = Math.abs(target - now) > 0.5 ? target : now + (target - now) * (1 - Math.exp(-dt / 110));
    if (Math.abs(target - now) < 2e-4) now = target;
    onFrame(now);
    slow = dt > 24 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 40 && scale > 0.5) { scale -= 0.14; slow = 0; resize(); }
    if (canvas.width) draw(t);
  };

  Promise.all([load(0), document.fonts.load(`500 100px ${family}`, "RESERVED").catch(() => null)]).then(() => {
    if (signal.aborted) return;
    onReady();
    frame = requestAnimationFrame(tick);
    // The rest arrive in the order they are needed. One that fails stays dark; its caption still shows.
    return [1, 2, 3, 4].reduce<Promise<void>>((queue, i) => queue.then(() => load(i).catch(() => {})), Promise.resolve());
  }).catch(() => { if (!signal.aborted) onFail(); });

  return () => {
    abort.abort(); cancelAnimationFrame(frame); watcher.disconnect(); seen.disconnect();
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  };
}
