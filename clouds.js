// Full-frame smoke field: fixed viewpoint, ever-moving turbulent vapor. Dense enough that nothing shows through.
(()=>{
const canvas=document.querySelector('#clouds');
const gl=canvas.getContext('webgl',{alpha:false,antialias:false,powerPreference:'low-power'});
if(!gl){document.body.classList.add('cloud-fallback');return}
const vertex='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const fragment=`precision mediump float;
uniform vec2 resolution;uniform float time;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.55;for(int i=0;i<6;i++){v+=a*noise(p);p=mat2(1.55,1.15,-1.15,1.55)*p;a*=.55;}return v;}
void main(){
float t=time;
vec2 uv=(gl_FragCoord.xy-.5*resolution)/min(resolution.x,resolution.y);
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
function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
try{
const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Cloud shader link failed');gl.useProgram(program);
const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);const p=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0);
const res=gl.getUniformLocation(program,'resolution'),clock=gl.getUniformLocation(program,'time');const reduced=matchMedia('(prefers-reduced-motion: reduce)');let frame,last=0,elapsed=0;
function resize(){const factor=Math.min(1,1100/innerWidth,1400/innerHeight);canvas.width=Math.round(innerWidth*factor);canvas.height=Math.round(innerHeight*factor);gl.viewport(0,0,canvas.width,canvas.height);gl.uniform2f(res,canvas.width,canvas.height);if(reduced.matches)paint(0)}
function paint(t){if(last&&t-last<32){frame=requestAnimationFrame(paint);return}if(last)elapsed+=Math.min(t-last,70)/1000;last=t;gl.uniform1f(clock,elapsed);gl.drawArrays(gl.TRIANGLES,0,6);if(!reduced.matches&&!document.hidden)frame=requestAnimationFrame(paint)}
addEventListener('resize',resize);document.addEventListener('visibilitychange',()=>{cancelAnimationFrame(frame);last=0;if(!document.hidden)paint(performance.now())});reduced.addEventListener('change',()=>{cancelAnimationFrame(frame);last=0;paint(performance.now())});resize();if(!reduced.matches)paint(performance.now());
}catch(error){console.warn('Cloud fallback:',error);canvas.style.display='none';document.body.classList.add('cloud-fallback')}
})();
