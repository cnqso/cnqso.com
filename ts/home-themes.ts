// Homepage themes. Clicking the CNQSO.COM title cycles to the next look;
// the links and layout stay the same, only the styling changes.
// The choice persists in localStorage (applied early by an inline <head> script).

const THEMES = ["brut", "liquid", "bauhaus", "aero", "crochet", "flip"];
const THEME_KEY = "cnqso-theme";
// One face per theme, so a switch can re-fit rows once the new font has loaded.
const THEME_FONTS: Record<string, string> = {
  brut: '1em "Coral Pixels"',
  liquid: '900 1em "Unbounded"',
  bauhaus: '1em "Archivo Black"',
  aero: '700 1em "Helvetica Neue", Helvetica, Arial',
  crochet: '1em "Archivo Black"',
  flip: "1em sans-serif",
};
// Heavier themes live in their own modules, fetched and prepared ahead of time (see
// prepareAhead below), so every switch starts instantly.
const SCENES: Record<string, { module: string; create: string }> = {
  aero: { module: "/static/js/aero.js?v=29", create: "createAero" },
  crochet: { module: "/static/js/crochet.js?v=8", create: "createCrochet" },
  flip: { module: "/static/js/flip.js?v=11", create: "createFlip" },
};

// ---- Liquid shader: holographic foil from fitted gradient noise ----
// Multi-scale gradient-noise lattices whose (value, gradient) pairs were fitted to a
// reference image, read through a simplex-noise domain warp plus fitted displacement
// lattices, and shaded as lit thin-film foil. Time flows the warp along closed loops.
// The lattices live in static/data/foil.bin: [u32 header length][JSON header][float16 RGBA atlas].

const FOIL_DATA = "/static/data/foil.bin?v=1";
const START_T = 300; // shader time at which the theme starts
const SPEED = 3; // shader seconds per real second
const FLOW = 2; // amplitude of the animated warp
const MAX_PIXELS = 300000; // render small and let CSS upscale; it's soft by design

const VERTEX_SHADER = "#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
const FRAGMENT_SHADER = `#version 300 es
precision highp float;precision highp int;
uniform vec2 R;uniform float T,FL;
uniform highp sampler2D A;
uniform vec3 LEV[5],DLEV[3]; // per level: lattice size N, first atlas row, rotation
uniform vec2 woff,wo1,wo2,light;
uniform float wrot,wscale,kw,bump,spec,shin;
uniform vec3 ph,hw;
out vec4 o;
vec3 m289(vec3 x){return x-floor(x*(1./289.))*289.;}
vec2 m289(vec2 x){return x-floor(x*(1./289.))*289.;}
vec3 perm(vec3 x){return m289(((x*34.)+10.)*x);}
// 2D simplex noise, Ashima Arts / Stefan Gustavson (MIT)
float sn(vec2 v){const vec4 C=vec4(.211324865405187,.366025403784439,-.577350269189626,.024390243902439);
  vec2 i=floor(v+dot(v,C.yy)),x0=v-i+dot(i,C.xx),i1=(x0.x>x0.y)?vec2(1,0):vec2(0,1);
  vec4 x12=x0.xyxy+C.xxzz;x12.xy-=i1;i=m289(i);
  vec3 p=perm(perm(i.y+vec3(0,i1.y,1))+i.x+vec3(0,i1.x,1));
  vec3 m=max(.5-vec3(dot(x0,x0),dot(x12.xy,x12.xy),dot(x12.zw,x12.zw)),0.);m*=m;m*=m;
  vec3 x=2.*fract(p*C.www)-1.,h=abs(x)-.5,a0=x-floor(x+.5);
  m*=1.79284291400159-.85373472095314*(a0*a0+h*h);
  return 130.*dot(m,vec3(a0.x*x0.x+h.x*x0.y,a0.yz*x12.xz+h.yz*x12.yw));}
float fbm(vec2 p,int oc){float v=0.,a=.5,n=0.;
  for(int i=0;i<3;i++){if(i==oc)break;v+=a*sn(p);n+=a;p=vec2(.8*p.x-.6*p.y,.6*p.x+.8*p.y)*2.02+vec2(1.7,9.2);a*=.5;}
  return v/n;}
vec2 lp(float w,float p0){return vec2(cos(w*T+p0),sin(w*T+p0))-vec2(cos(p0),sin(p0));}
// Lattice level L at w: interpolated value+gradient per channel. k texels per point.
vec2 cell(vec3 L,vec2 w,out vec2 f,out vec2 u){float N=L.x,s=(N-1.)/1.25,c=cos(L.z),z=sin(L.z);
  vec2 x=vec2(c*w.x-z*w.y,z*w.x+c*w.y)*s+N*.5,i=floor(x);f=x-i;u=f*f*f*(f*(f*6.-15.)+10.);return i;}
ivec2 at(vec3 L,vec2 i,int a,int b,int k){int n=int(L.x);
  int ix=(int(i.x)+a)%n;ix+=ix<0?n:0;int iy=(int(i.y)+b)%n;iy+=iy<0?n:0;return ivec2(ix*k,int(L.y)+iy);}
void main(){
  vec2 uv=(gl_FragCoord.xy-.5*R)/R.y;
  // warp: the fitted simplex warp, flowed along slow loops, plus an animated flow field
  float cr=cos(wrot),sr=sin(wrot);
  vec2 p=vec2(cr*uv.x-sr*uv.y,sr*uv.x+cr*uv.y)/wscale+woff;
  vec2 w=uv+kw*vec2(fbm(p+wo1+.25*FL*lp(.13,0.),3),fbm(p+wo2+.25*FL*lp(.11,2.),3));
  vec2 s=uv*1.6+vec2(3.1,7.7);
  w+=FL*.07*vec2(fbm(s+.45*lp(.071,1.),2),fbm(s+vec2(5.2,1.3)+.45*lp(.053,4.),2));
  vec2 D=vec2(0),f,u;
  for(int l=0;l<3;l++){vec2 i=cell(DLEV[l],w,f,u);
    for(int b=0;b<2;b++)for(int a=0;a<2;a++){ivec2 q=at(DLEV[l],i,a,b,2);
      vec4 t0=texelFetch(A,q,0),t1=texelFetch(A,q+ivec2(1,0),0);
      float dx=f.x-float(a),dy=f.y-float(b),wt=(a==1?u.x:1.-u.x)*(b==1?u.y:1.-u.y);
      D+=wt*vec2(t0.x+t0.y*dx+t0.z*dy,t0.w+t1.x*dx+t1.y*dy);}}
  w+=.05*D;
  // fields: height, hue vector (2), saturation logit, brightness
  vec4 F=vec4(0);float B=0.;
  for(int l=0;l<5;l++){vec2 i=cell(LEV[l],w,f,u);
    for(int b=0;b<2;b++)for(int a=0;a<2;a++){ivec2 q=at(LEV[l],i,a,b,4);
      vec4 t0=texelFetch(A,q,0),t1=texelFetch(A,q+ivec2(1,0),0),t2=texelFetch(A,q+ivec2(2,0),0),t3=texelFetch(A,q+ivec2(3,0),0);
      float dx=f.x-float(a),dy=f.y-float(b),wt=(a==1?u.x:1.-u.x)*(b==1?u.y:1.-u.y);
      F+=wt*vec4(t0.x+t0.y*dx+t0.z*dy,t0.w+t1.x*dx+t1.y*dy,t1.z+t1.w*dx+t2.x*dy,t2.y+t2.z*dx+t2.w*dy);
      B+=wt*(t3.x+t3.y*dx+t3.z*dy);}}
  // normals from screen-space derivatives of the height (one field evaluation per pixel)
  float e=1./R.y;
  vec3 n=normalize(vec3(-dFdx(F.x)/e*bump,-dFdy(F.x)/e*bump,1.));
  float d=6.2831853*(hw.x*n.x+hw.y*n.y+hw.z*(1.-n.z));
  vec2 z=vec2(F.y*cos(d)-F.z*sin(d),F.y*sin(d)+F.z*cos(d));
  vec3 phi=6.2831853*ph;
  vec3 col=1.-(1./(1.+exp(-F.w)))*(.5-.5*(z.x*cos(phi)-z.y*sin(phi)));
  vec3 Lt=vec3(light,sqrt(max(1.-dot(light,light),.05)));
  float ndh=clamp(dot(n,normalize(Lt+vec3(0,0,1))),0.,1.);
  o=vec4(clamp(col*B+spec*pow(ndh+1e-6,exp(shin)*4.),0.,1.),1.);}`;

class Liquid {
  private canvas: HTMLCanvasElement;
  private gl: WebGL2RenderingContext | null = null;
  private uniforms: Record<string, WebGLUniformLocation | null> = {};
  private frame = 0;
  private running = false;
  private still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  private ready: Promise<boolean> | null = null; // the lattice model has loaded
  private startedAt = 0;

  // The finger's own copy of the liquid, used where it covers the black active row.
  private cursor = document.getElementById("cursor");
  private cursorCanvas = document.querySelector<HTMLCanvasElement>("#cursor .cursor-liquid");

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    window.addEventListener("resize", () => {
      if (this.running) this.draw(performance.now());
    });
    window.addEventListener("mousemove", () => {
      if (this.running && this.still) this.draw(performance.now());
    });
  }

  // Compile the shader and fetch the model ahead of time, so the first frame is instant.
  prepare() {
    return (this.ready ??= this.init());
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.startedAt = performance.now();
    // No WebGL2, or the model failed to load: the CSS background color shows instead.
    this.prepare().then((ok) => {
      if (ok && this.running) this.frame = requestAnimationFrame((t) => this.tick(t));
    });
  }

  stop() {
    this.running = false;
    const target = this.cursorCanvas;
    target?.getContext("2d")?.clearRect(0, 0, target.width, target.height);
    cancelAnimationFrame(this.frame);
  }

  private async init(): Promise<boolean> {
    const gl = this.canvas.getContext("webgl2");
    if (!gl) return false;
    const program = gl.createProgram()!;
    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    };
    compile(gl.VERTEX_SHADER, VERTEX_SHADER);
    compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);

    // One oversized triangle covers the screen.
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    for (const name of ["R", "T", "FL"]) this.uniforms[name] = gl.getUniformLocation(program, name);

    let data: ArrayBuffer;
    try {
      const response = await fetch(FOIL_DATA);
      if (!response.ok) return false;
      data = await response.arrayBuffer();
    } catch {
      return false;
    }
    const headerLength = new DataView(data).getUint32(0, true);
    const model = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, headerLength)));
    const atlasOffset = 4 + headerLength + ((4 + headerLength) % 2); // float16 data is 2-byte aligned
    const atlas = new Uint16Array(data, atlasOffset, model.atlasW * model.atlasH * 4);

    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, model.atlasW, model.atlasH, 0, gl.RGBA, gl.HALF_FLOAT, atlas);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.uniform1i(gl.getUniformLocation(program, "A"), 0);
    gl.uniform3fv(gl.getUniformLocation(program, "LEV"), model.levels.flat());
    gl.uniform3fv(gl.getUniformLocation(program, "DLEV"), model.dlevels.flat());
    const g = model.globals;
    for (const k of ["woff", "wo1", "wo2", "light"]) gl.uniform2fv(gl.getUniformLocation(program, k), g[k]);
    for (const k of ["wrot", "wscale", "kw", "bump", "spec", "shin"]) gl.uniform1f(gl.getUniformLocation(program, k), g[k][0]);
    for (const k of ["ph", "hw"]) gl.uniform3fv(gl.getUniformLocation(program, k), g[k]);
    this.gl = gl;
    return true;
  }

  private tick(now: number) {
    if (!this.running) return;
    this.draw(now);
    if (!this.still) this.frame = requestAnimationFrame((t) => this.tick(t));
  }

  private draw(now: number) {
    const gl = this.gl;
    if (!gl) return; // still loading the model

    const scale = Math.min(0.5, Math.sqrt(MAX_PIXELS / (window.innerWidth * window.innerHeight)));
    const width = Math.max(1, Math.round(window.innerWidth * scale));
    const height = Math.max(1, Math.round(window.innerHeight * scale));
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
    gl.viewport(0, 0, width, height);
    gl.uniform2f(this.uniforms.R, width, height);
    gl.uniform1f(this.uniforms.T, START_T + (this.still ? 0 : ((now - this.startedAt) / 1000) * SPEED));
    gl.uniform1f(this.uniforms.FL, FLOW);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.traceCursor();
  }

  // The black active row hides the liquid, so the finger's backdrop filter only sees
  // black there. Copy the liquid into the finger for just that overlap; CSS shows it
  // un-inverted, so the polarity flips wherever the finger is over black.
  // Must run right after drawArrays, while the WebGL frame is still readable.
  private traceCursor() {
    const target = this.cursorCanvas;
    if (!target || !this.cursor) return;
    const ctx = target.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, target.width, target.height);

    const finger = this.cursor.getBoundingClientRect();
    const row = document.querySelector(".row:hover") || document.querySelector(".row.title");
    if (!row || finger.width === 0) return;
    const black = row.getBoundingClientRect();
    const left = Math.max(finger.left, black.left);
    const top = Math.max(finger.top, black.top);
    const right = Math.min(finger.right, black.right);
    const bottom = Math.min(finger.bottom, black.bottom);
    if (right <= left || bottom <= top) return;

    const toLocal = target.width / finger.width;
    const toLiquid = this.canvas.width / window.innerWidth;
    ctx.save();
    ctx.beginPath();
    ctx.rect((left - finger.left) * toLocal, (top - finger.top) * toLocal, (right - left) * toLocal, (bottom - top) * toLocal);
    ctx.clip();
    ctx.drawImage(
      this.canvas,
      finger.left * toLiquid,
      finger.top * toLiquid,
      finger.width * toLiquid,
      finger.height * toLiquid,
      0,
      0,
      target.width,
      target.height,
    );
    ctx.restore();
  }
}

// ---- Theme cycling ----

(function () {
  const root = document.documentElement;
  const title = document.querySelector<HTMLAnchorElement>(".row.title");
  const canvas = document.getElementById("liquid") as HTMLCanvasElement | null;
  const liquid = canvas ? new Liquid(canvas) : null;
  const rows = Array.prototype.slice.call(document.querySelectorAll(".row")) as HTMLElement[];
  const scenes: Record<string, Promise<any>> = {};

  // Each scene draws into the canvas of the same id. If it fails to load, the theme's
  // CSS fallback (plain type) stays.
  function scene(name: string) {
    if (!scenes[name]) {
      const canvas = document.getElementById(name);
      const { module, create } = SCENES[name];
      scenes[name] = canvas
        ? import(module).then((loaded) => loaded[create](canvas, rows)).catch(() => null)
        : Promise.resolve(null);
    }
    return scenes[name];
  }

  // The inline fit() in index.html listens for resize; re-run it for the new font.
  function refit(theme: string) {
    window.dispatchEvent(new Event("resize"));
    if (document.fonts) {
      document.fonts.load(THEME_FONTS[theme]).then(() => window.dispatchEvent(new Event("resize")));
    }
  }

  function apply(theme: string) {
    root.dataset.theme = theme;
    if (theme === "liquid") liquid?.start();
    else liquid?.stop();
    refit(theme);
    for (const name in SCENES) {
      // Re-check on load: the theme may have changed again while the scene was loading.
      if (name === theme) scene(name).then((loaded) => root.dataset.theme === name && loaded?.start());
      else scenes[name]?.then((loaded) => loaded?.stop());
    }
  }

  // In idle time, get the next two themes ready: their fonts, their modules and scenes,
  // liquid's shader. Two ahead, so even aero (three.js and a photo) is ready before its
  // turn; a plain visit only prepares liquid and two small fonts.
  function prepareAhead() {
    const w = window as any;
    const idle = (work: () => void) => (w.requestIdleCallback ? w.requestIdleCallback(work, { timeout: 2000 }) : setTimeout(work, 300));
    for (const step of [1, 2]) {
      const next = THEMES[(current + step) % THEMES.length];
      idle(() => {
        document.fonts?.load(THEME_FONTS[next]);
        if (next === "liquid") liquid?.prepare();
        if (SCENES[next]) scene(next);
      });
    }
  }

  let current = THEMES.indexOf(root.dataset.theme || "");
  if (current < 0) current = 0;
  apply(THEMES[current]);
  prepareAhead();

  title?.addEventListener("click", (event) => {
    // Let modified clicks (new tab, etc.) behave like a normal link.
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    current = (current + 1) % THEMES.length;
    apply(THEMES[current]);
    prepareAhead();
    try {
      localStorage.setItem(THEME_KEY, THEMES[current]);
    } catch {
      // storage unavailable: the theme still changes for this visit
    }
  });
})();
