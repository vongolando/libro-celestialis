/* ═══ Splash — nuvole turbolente (2026-12-05) ═══════════════════════════════
   Due copie dello STESSO campo di nuvole di clouds.js (#clouds, lo sfondo che
   sta dietro al libro), una per metà dello splash.
   · Stesso shader (fbm + domain-warp, colori identici, nessun nero).
   · Stessa SCALA: uFullRes = la risoluzione piena (cappata, identica a
     clouds.js), quindi le due metà combaciano al centro e sono indistinguibili
     dallo sfondo del libro.
   · Stesso CLOCK (un solo requestAnimationFrame che aggiorna entrambi i
     canvas) → le due metà restano in perfetta sincronia, onda continua.
   Al click (gestito in app.js) le due metà scorrono via a destra/sinistra.
   File SEPARATO: NON tocca clouds.js → sfoglio e sfondo del libro intatti.
   Fallback: se WebGL non c'è, i canvas restano nascosti e mostra il gradiente
   chiaro di #splash (copertura garantita, nessun nero). */
(() => {
const canvases = [document.querySelector('.veil-left'), document.querySelector('.veil-right')];
if (!canvases[0] || !canvases[1]) return;
const vertex = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const fragment = `precision mediump float;
uniform vec2 uRes;uniform vec2 uFullRes;uniform float uXOff;uniform float time;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.55;for(int i=0;i<6;i++){v+=a*noise(p);p=mat2(1.55,1.15,-1.15,1.55)*p;a*=.55;}return v;}
void main(){
float t=time;
float m=min(uFullRes.x,uFullRes.y);
vec2 uv=(vec2(gl_FragCoord.x+uXOff,gl_FragCoord.y)-.5*uFullRes)/m;
vec2 p=uv*2.4;
vec2 w1=vec2(fbm(p*1.5+vec2(t*.09,-t*.055)),fbm(p*1.5+vec2(3.7,7.1)-vec2(t*.06,t*.045)));
vec2 w2=vec2(fbm(p*3.0+w1*1.3+vec2(-t*.12,t*.08)),fbm(p*3.0-w1*1.1+vec2(9.4,2.6)+vec2(t*.05,t*.07)));
vec2 warp=w1*1.7+w2*.85;
vec2 q=p*2.1+warp+vec2(0.,-t*.10);
float d=fbm(q);
float d2=fbm(q+vec2(.32,.48));
float shade=clamp(.5+(d-d2)*2.,.0,1.);
vec3 dark=vec3(.56,.64,.73);
vec3 mid=vec3(.79,.85,.91);
vec3 bright=vec3(.97,.985,.995);
vec3 col=mix(dark,mid,smoothstep(.0,.5,d));
col=mix(col,bright,smoothstep(.45,.95,d));
col*=mix(.82,1.06,shade);
float grain=fbm(p*8.+warp*1.5+vec2(t*.25,-t*.18));
col+=(grain-.5)*.07;
gl_FragColor=vec4(col,1.);}`;
const insts = [];
function setup(canvas, side) {
const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
if (!gl) throw 0;
function shader(type, source) { const s = gl.createShader(type); gl.shaderSource(s, source); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
const program = gl.createProgram();
gl.attachShader(program, shader(gl.VERTEX_SHADER, vertex));
gl.attachShader(program, shader(gl.FRAGMENT_SHADER, fragment));
gl.linkProgram(program);
if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('Splash cloud link failed');
gl.useProgram(program);
const buffer = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
const loc = gl.getAttribLocation(program, 'p');
gl.enableVertexAttribArray(loc);
gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
return { gl, canvas, side, uRes: gl.getUniformLocation(program, 'uRes'), uFullRes: gl.getUniformLocation(program, 'uFullRes'), uXOff: gl.getUniformLocation(program, 'uXOff'), clock: gl.getUniformLocation(program, 'time') };
}
let ok = true;
try {
insts.push(setup(canvases[0], 0));
insts.push(setup(canvases[1], 1));
} catch (e) {
ok = false;
for (const c of canvases) c.style.visibility = 'hidden';
}
if (!ok) { document.body.classList.add('cloud-fallback'); return; }
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let frame = 0, last = 0, elapsed = 0, stopped = false;
function resize() {
const factor = Math.min(1, 1100 / innerWidth, 1400 / innerHeight);
const FW = Math.round(innerWidth * factor), FH = Math.round(innerHeight * factor);
const W = Math.max(1, Math.round(FW / 2)), H = Math.max(1, FH);
for (const i of insts) {
i.canvas.width = W; i.canvas.height = H;
i.gl.viewport(0, 0, W, H);
i.gl.uniform2f(i.uRes, W, H);
i.gl.uniform2f(i.uFullRes, FW, FH);
i.gl.uniform1f(i.uXOff, i.side === 0 ? 0 : FW / 2);
}
if (reduced.matches) paint(0);
}
function paint(t) {
if (stopped) return;
if (last && t - last < 32) { frame = requestAnimationFrame(paint); return; }
if (last) elapsed += Math.min(t - last, 70) / 1000;
last = t;
for (const i of insts) { i.gl.uniform1f(i.clock, elapsed); i.gl.drawArrays(i.gl.TRIANGLES, 0, 6); }
if (!reduced.matches && !document.hidden && !stopped) frame = requestAnimationFrame(paint);
}
function stop() { if (stopped) return; stopped = true; cancelAnimationFrame(frame); last = 0; }
addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => { cancelAnimationFrame(frame); last = 0; if (!document.hidden && !stopped) paint(performance.now()); });
reduced.addEventListener('change', () => { cancelAnimationFrame(frame); last = 0; if (!stopped) paint(performance.now()); });
window.addEventListener('splash-dismiss', stop);
resize();
if (!reduced.matches) paint(performance.now());
})();
