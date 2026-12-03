/**
 * The space behind the vault: orbit at sunrise. Earth's night side with amber city lights, a thin
 * teal atmosphere and the sun cresting the limb, all in one fragment shader.
 * Raw WebGL2 on purpose. The intro has to run before the three.js chunk has arrived.
 */

const VERT = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;

/** Half-width, in radians, of the patch of globe that gets baked. The camera never sees past it. */
const SPAN = "1.15";

/**
 * Runs once per channel: land, cloud, city lights and plain noise for the visible patch of the
 * planet. One tiny noise program driven by uniforms, because a single shader doing all four at
 * once takes seconds to compile on Direct3D.
 */
const BAKE = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 r;
uniform vec4 f;     // scale, offset, warp, octaves
uniform vec2 edge;  // smoothstep range
float h3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x){
  vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z);
}
void main(){
  vec2 ll = (gl_FragCoord.xy / r * 2. - 1.) * ${SPAN};
  vec3 s = vec3(sin(ll.x) * cos(ll.y), sin(ll.y), cos(ll.x) * cos(ll.y));
  vec3 p = s * f.x + f.y;
  if (f.z > 0.) p += f.z * noise(s * 4. + noise(s * 9.));   // swirl, for cloud
  float v = 0., a = .5;
  for (int i = 0; i < 6; i++) { if (float(i) >= f.w) break; v += a * noise(p); p = p * 2.03 + 7.1; a *= .5; }
  o = vec4(smoothstep(edge.x, edge.y, v));
}`;

// [scale, offset, warp, octaves, lo, hi] for r, g, b, a
const CHANNELS = [
  [4.2, 2, 0, 6, 0.49, 0.555], // land
  [7, 0, 1.6, 6, 0.44, 0.76], // cloud
  [60, 5, 0, 4, 0.5, 0.68], // city (the shader masks it to land)
  [9, 4, 0, 4, 0, 1], // noise; also gates where the cities are
] as const;

const FRAG = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 r;      // resolution, px
uniform vec2 c;      // centre of the doorway, 0..1 (y up)
uniform float t;     // seconds
uniform float z;     // distance travelled; raises the sun and closes on the planet
uniform float hole;  // exit radius, 0 = closed
uniform sampler2D map; // land, cloud, city, noise

// brand palette
const vec3 TEAL  = vec3(.000, .698, .737);
const vec3 AMBER = vec3(1.00, .560, .040);  // #ffba08 before tone mapping, which lifts it
const vec3 NAVY  = vec3(.039, .086, .157);
const vec3 INK   = vec3(.941, .957, 1.00);

float h1(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
mat2 rot(float a){ float s = sin(a), k = cos(a); return mat2(k, -s, s, k); }

vec3 stars(vec2 q){
  vec3 col = vec3(0.);
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    float n = 7. + fi * 8.;
    vec2 g = (q + vec2(t * .010, -t * .004) * (1. - fi * .2)) * n + fi * 17.3;
    vec2 id = floor(g);
    float k = h1(id);
    if (k < .55) continue;
    vec2 off = vec2(h1(id + 3.1), h1(id + 8.7)) * .7 + .15;
    float d = length(fract(g) - off) / n;
    float mag = pow(h1(id + 5.5), 4.);
    float size = .0011 + .0016 * mag;
    float tw = .75 + .25 * sin(t * (1. + k * 3.) + k * 50.);
    vec3 tint = mix(INK, k > .93 ? AMBER : k < .62 ? TEAL : INK, .55);
    col += tint * tw * (.25 + mag) * (smoothstep(size, 0., d) + .10 * mag * exp(-d * 190.));
  }
  return col;
}

void main(){
  float m = min(r.x, r.y);
  vec2 q0 = (gl_FragCoord.xy - c * r) * 2. / m;
  vec2 q = rot(-.20 + .025 * sin(t * .25)) * q0;       // nobody holds a camera level up here
  vec3 rd = normalize(vec3(q * .62, -1.));

  // Earth
  float near = 1. - .035 * min(z, 4.);
  vec3 C = vec3(.45, -4.62, -3.25) * near;
  const float R = 4.05;
  float tc = dot(C, rd);
  float miss = length(C - rd * tc) - R;
  vec3 S = normalize(vec3(-.30, -.235 + .046 * min(z, 4.), -1.));   // sunrise
  float sd = max(dot(rd, S), 0.);

  vec3 col = NAVY * .10;
  // a whisper of milky way
  float band = exp(-pow((q.y - .55 - q.x * .35) * 1.5, 2.));
  col += (NAVY * .5 + TEAL * .05) * band * texture(map, q * .16 + .5).a;
  col += stars(q) * smoothstep(-.01, .05, miss) * (1. + band * .5);

  if (miss < 0.) {
    float th = tc - sqrt(max(R * R - dot(C, C) + tc * tc, 0.));
    vec3 n = normalize(rd * th - C);
    vec3 s = n; s.yz = rot(-.957) * s.yz;                // bring the near side round to +z
    vec2 uv = vec2(atan(s.x, s.z), asin(clamp(s.y, -1., 1.))) / ${SPAN} * .5 + .5;
    uv += vec2(.004, -.011) * t;                        // the ground slides by underneath
    vec4 k = texture(map, uv);
    float land = k.r;
    float cl = texture(map, uv + vec2(.0016, .0008) * t).g;
    float sun = dot(n, S);
    float day = smoothstep(-.10, .42, sun);
    float dusk = smoothstep(-.16, .04, sun) * smoothstep(.30, .04, sun);

    vec3 sea = mix(NAVY * .55, TEAL * .16 + NAVY * .5, .5);
    vec3 ground = NAVY * .95 + vec3(.015, .02, .02);
    vec3 surf = mix(sea, ground, land);
    surf *= .62 + 2.6 * day;
    surf = mix(surf, (NAVY * 1.5 + TEAL * .10) + INK * .85 * day, cl * .72);
    surf += AMBER * .42 * dusk * (.30 + cl);

    // city lights, only on land, hidden by cloud and by daylight
    surf += AMBER * k.b * k.r * smoothstep(.38, .54, k.a) * (1. - cl * .85) * (1. - day) * 2.0;

    float fres = pow(1. - max(dot(n, -rd), 0.), 3.5);
    surf += (TEAL * 1.25 + INK * .12) * fres * (.35 + 1.7 * smoothstep(.80, 1., sd));
    col = surf;
  }

  // atmosphere: thin teal shell, hot where the sun is behind it
  float shell = miss > 0. ? exp(-miss * 13.) : exp(miss * 34.);
  float toward = pow(sd, 12.);
  col += TEAL * shell * (.40 + 1.5 * toward);
  col += INK * exp(-abs(miss) * 70.) * (.10 + 1.1 * pow(sd, 40.));

  // the sun, occluded by the planet but bleeding round the edge
  float open = smoothstep(-.015, .035, length(C - S * dot(C, S)) - R);   // how far it has cleared the limb
  float clear = smoothstep(-.02, .01, miss);
  col += vec3(1., .97, .88) * smoothstep(.99955, .9998, sd) * clear * 2.5 * open;
  col += AMBER * pow(sd, 900.) * 1.2 * (.25 + open);
  col += mix(AMBER, INK, .25) * pow(sd, 90.) * .36 * (.25 + open);
  col += mix(NAVY * 2.5, TEAL, .35) * pow(sd, 9.) * .12 * (.3 + open);
  // anamorphic streak
  vec2 sp = S.xy / -S.z / .62;
  vec2 dv = q - sp;
  col += (TEAL * .6 + INK * .5) * exp(-abs(dv.y) * 85.) * exp(-abs(dv.x) * 1.3) * .75 * open;

  col *= 1. - .28 * smoothstep(1., 2.3, length(q0));

  // the way out: an eclipse. The disc is the site, the corona is ours.
  float alpha = 1.;
  if (hole > 0.) {
    float R2 = hole * (length(max(c, 1. - c) * r) * 2. / m + .15);
    float e = length(q0) - R2;
    float a = atan(q0.y, q0.x);
    float side = pow(.5 + .5 * cos(a - 2.2), 6.);        // diamond ring, upper left
    float ray = .8 + .2 * sin(a * 7. + t * 1.3) * sin(a * 3. - t * .7);
    col += TEAL * exp(-max(e, 0.) * 5.) * .8 * ray;
    col += INK * exp(-abs(e) * 48.) * (.55 + 1.4 * side);
    col += AMBER * exp(-max(e, 0.) * 7.) * side * 1.5;
    alpha = smoothstep(-.006, .006, e);
  }
  col = 1. - exp(-col * 1.55);
  col += (h1(gl_FragCoord.xy + fract(t)) - .5) * .022;   // film grain, hides banding
  o = vec4(max(col, 0.) * alpha, alpha);
}`;

export type Portal = {
  /** Target drift speed; the camera eases toward it. */
  speed: (v: number) => void;
  /** Open the exit (0 → 1) over `ms`. */
  exit: (ms: number) => void;
  destroy: () => void;
};

function link(gl: WebGL2RenderingContext, frag: string): WebGLProgram {
  const prog = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]] as const) {
    const sh = gl.createShader(type)!;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    gl.attachShader(prog, sh);
  }
  gl.bindAttribLocation(prog, 0, "a");
  gl.linkProgram(prog);
  return prog;
}

/**
 * Kicks off shader compilation and returns a `start` function. Compiling takes a few hundred ms
 * on integrated GPUs; doing it early, without asking for the result, lets the driver work in
 * parallel so nothing hitches when the door opens. The planet texture is baked as soon as its
 * shader is ready.
 * Both steps return null when WebGL2 is unavailable, so the caller can fall back to CSS.
 */
export function preparePortal(canvas: HTMLCanvasElement, centreY: number): (() => Portal | null) | null {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, premultipliedAlpha: true });
  if (!gl) return null;

  const par = gl.getExtension("KHR_parallel_shader_compile");
  const baker = link(gl, BAKE);
  const prog = link(gl, FRAG);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  let baked = false;
  const bakeOnce = () => {
    if (baked) return;
    baked = true;
    bake(gl, baker);
  };
  const poll = () => {
    if (baked || gl.isContextLost()) return;
    if (gl.getProgramParameter(baker, par!.COMPLETION_STATUS_KHR)) bakeOnce();
    else setTimeout(poll, 60);
  };
  if (par) poll();

  return () => {
    bakeOnce();
    return run(gl, prog, canvas, centreY);
  };
}

function bake(gl: WebGL2RenderingContext, prog: WebGLProgram) {
  const N = 1536;
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  const fb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  gl.viewport(0, 0, N, N);
  gl.useProgram(prog);
  gl.uniform2f(gl.getUniformLocation(prog, "r"), N, N);
  const f = gl.getUniformLocation(prog, "f");
  const edge = gl.getUniformLocation(prog, "edge");
  CHANNELS.forEach(([scale, offset, warp, oct, lo, hi], i) => {
    gl.colorMask(i === 0, i === 1, i === 2, i === 3);
    gl.uniform4f(f, scale, offset, warp, oct);
    gl.uniform2f(edge, lo, hi);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  });
  gl.colorMask(true, true, true, true);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.deleteFramebuffer(fb);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
  if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
}

function run(gl: WebGL2RenderingContext, prog: WebGLProgram, canvas: HTMLCanvasElement, centreY: number): Portal | null {
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    if (process.env.NODE_ENV !== "production") console.error("portal shader", gl.getProgramInfoLog(prog));
    return null;
  }
  gl.useProgram(prog);
  const U = (n: string) => gl.getUniformLocation(prog, n);
  const u = { r: U("r"), c: U("c"), t: U("t"), z: U("z"), hole: U("hole") };
  gl.uniform2f(u.c, 0.5, 1 - centreY);

  const resize = () => {
    // Fill-rate bound: cap the longest side rather than chase retina sharpness.
    const b = canvas.getBoundingClientRect();
    const k = Math.min(window.devicePixelRatio || 1, 1.5, 1280 / Math.max(b.width, b.height, 1));
    canvas.width = Math.max(1, Math.round(b.width * k));
    canvas.height = Math.max(1, Math.round(b.height * k));
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u.r, canvas.width, canvas.height);
  };
  resize();
  window.addEventListener("resize", resize);

  let raf = 0;
  let last = performance.now();
  const t0 = last;
  let z = 0;
  let sp = 0.2;
  let target = 0.2;
  let exitAt = 0;
  let exitMs = 1;

  const frame = (now: number) => {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    sp += (target - sp) * (1 - Math.exp(-dt * 2.6));
    z += sp * dt;
    const k = exitAt ? Math.min(1, Math.max(0, (now - exitAt) / exitMs)) : 0;
    gl.uniform1f(u.t, (now - t0) / 1000);
    gl.uniform1f(u.z, z);
    gl.uniform1f(u.hole, k * k * (2 - k) + (exitAt ? 0.0001 : 0));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);

  return {
    speed: (v) => (target = v),
    exit: (ms) => {
      exitAt = performance.now();
      exitMs = ms;
    },
    destroy: () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
