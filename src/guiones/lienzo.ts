// Lienzo WebGL2: dos capas (foto con profundidad o cuadros de la maqueta), transiciones entre ellas y la línea dorada encima.
export type Punto = [number, number];
export type Img = { t: WebGLTexture; w: number; h: number };
export type Capa = { a: Img; b?: Img; fr?: number; z?: Img; foco?: Punto; pos?: Punto; zoom?: number; dolly?: number; par?: Punto; dx?: number; k?: number; centro?: Punto };
export type Trazo = { pts: Float32Array; n: number; capa: Capa; desde: number; hasta: number; ancho: number; alfa: number };
const V = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv=vec2(p.x*.5+.5,.5-p.y*.5); gl_Position=vec4(p,0.,1.); }`;
const comun = `
struct C{vec4 m;vec2 f;vec2 par;float dolly;float fr;float hz;float dx;float k;vec2 c;};
vec2 base(C c,vec2 u){ u.x+=c.dx; u=.5+(u-c.c)*c.k; return u*c.m.xy+c.m.zw; }
`;
const F = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; ${comun}
uniform C A,B; uniform sampler2D a0,a1,az,b0,b1,bz; uniform float mez; uniform int modo; uniform vec4 puerta; uniform float asp;
vec2 donde(C c,sampler2D z,vec2 u,out float zz){ vec2 q0=base(c,u),q=q0; zz=0.; if(c.hz>.5){ for(int i=0;i<4;i++){ zz=texture(z,q).r; q=c.f+(q0-c.f)*(1.-c.dolly*zz)+c.par*(zz-.35); } } return q; }
vec3 color(C c,sampler2D x,sampler2D y,vec2 q){ vec3 r=texture(x,q).rgb; return c.fr>.002?mix(r,texture(y,q).rgb,c.fr):r; }
float ruido(vec2 p){ return fract(sin(dot(floor(p),vec2(12.9898,78.233)))*43758.5453); }
float suave(vec2 p){ vec2 f=fract(p); f=f*f*(3.-2.*f); return mix(mix(ruido(p),ruido(p+vec2(1,0)),f.x),mix(ruido(p+vec2(0,1)),ruido(p+1.),f.x),f.y); }
void main(){
  float za,zb; vec3 r;
  if(modo==2){ float s=uv.x+A.dx; if(s<1.){ r=color(A,a0,a1,donde(A,az,uv,za)); r*=1.-.5*smoothstep(.86,1.,s)*smoothstep(0.,.1,mez); } else { r=color(B,b0,b1,donde(B,bz,uv,zb)); r*=1.-.5*(1.-smoothstep(1.,1.14,s))*(1.-smoothstep(.9,1.,mez)); } o=vec4(r,1.); return; }
  vec2 qa=donde(A,az,uv,za); vec3 ca=color(A,a0,a1,qa); if(mez<=0.){ o=vec4(ca,1.); return; }
  vec2 qb=donde(B,bz,uv,zb); vec3 cb=color(B,b0,b1,qb);
  if(modo==1){ vec2 d=abs(qa-puerta.xy)-puerta.zw; float m=1.-smoothstep(-.004,.004,max(d.x,d.y)); m*=smoothstep(0.,.3,mez); m=mix(m,1.,smoothstep(.82,1.,mez)); r=mix(ca,cb,m); }
  else if(modo==3){ float n=suave(uv*vec2(asp,1.)*5.)*.5+suave(uv*vec2(asp,1.)*60.)*.5; float h=(A.hz>.5?za:zb)*.5+(1.-abs(uv.x-.5)*1.4)*.12+uv.y*.2+n*.18; float t=mez*1.4-.2; r=mix(cb,ca,smoothstep(t-.085,t+.085,h)); float e=exp(-pow((h-t)/.03,2.)); r+=vec3(1.,.72,.32)*e*.2*smoothstep(0.,.15,mez)*(1.-smoothstep(.8,1.,mez)); }
  else r=mix(ca,cb,smoothstep(0.,1.,mez));
  o=vec4(r,1.);
}`;
const VL = `#version 300 es
in vec4 q; in vec4 e; out float v; out float s; out vec2 im; out float z; void main(){ v=e.x; s=e.y; z=e.z; im=q.zw; gl_Position=vec4(q.x*2.-1.,1.-q.y*2.,0.,1.); }`;
const FL = `#version 300 es
precision highp float; in float v,s,z; in vec2 im; out vec4 o; uniform float desde,hasta,alfa,hz,fin; uniform sampler2D mz;
void main(){ if(s>hasta||s<desde) discard; float a=abs(v); float n=exp(-a*a*90.); float h=exp(-a*a*9.)*.42+exp(-a*a*2.6)*.16; float c=exp(-pow((hasta-s)/.02,2.))*(1.-fin); h*=1.-smoothstep(.75,1.,a);
 float oc=hz>.5?1.-smoothstep(.1,.2,texture(mz,im).r-z):1.; vec3 col=mix(vec3(1.,.62,.16),vec3(1.,.9,.62),n); float al=(n+h*(1.+c*1.2))*alfa*oc; o=vec4(col*al,min(1.,n*.9+h*.35)*alfa*oc); }`;
const orden = ['m', 'f', 'par', 'dolly', 'fr', 'hz', 'dx', 'k', 'c'] as const;

export class Lienzo {
  gl: WebGL2RenderingContext; w = 1; h = 1; private pf: WebGLProgram; private pl: WebGLProgram; private uf: Record<string, WebGLUniformLocation | null> = {}; private ul: Record<string, WebGLUniformLocation | null> = {}; private cinta: WebGLBuffer; private vq: WebGLVertexArrayObject; private vl: WebGLVertexArrayObject; private nada: Img; private datos = new Float32Array(0);
  constructor(public c: HTMLCanvasElement, private maxAncho = 1920) {
    const gl = c.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('sin webgl2'); this.gl = gl;
    this.pf = this.programa(V, F, ['p']); this.pl = this.programa(VL, FL, ['q', 'e']);
    for (const n of ['a0', 'a1', 'az', 'b0', 'b1', 'bz', 'mez', 'modo', 'puerta', 'asp', ...orden.flatMap((x) => ['A.' + x, 'B.' + x])]) this.uf[n] = gl.getUniformLocation(this.pf, n);
    for (const n of ['desde', 'hasta', 'alfa', 'hz', 'fin', 'mz']) this.ul[n] = gl.getUniformLocation(this.pl, n);
    this.vq = gl.createVertexArray()!; gl.bindVertexArray(this.vq); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.vl = gl.createVertexArray()!; gl.bindVertexArray(this.vl); this.cinta = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, this.cinta); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16);
    this.nada = { t: this.textura(), w: 1, h: 1 }; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([90, 90, 90, 255])); this.medir();
  }
  private programa(v: string, f: string, at: string[]) { const gl = this.gl, p = gl.createProgram()!; for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) { const x = gl.createShader(t)!; gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x) ?? ''); gl.attachShader(p, x); } at.forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); return p; }
  textura() { const gl = this.gl, t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; }
  subir(i: Img, b: ImageBitmap | HTMLImageElement) { const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, i.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b); i.w = b.width; i.h = b.height; }
  medir() { const r = this.c.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2, this.maxAncho / Math.max(r.width, 1)), k = Math.max(d, .6), w = Math.round(r.width * k), h = Math.round(r.height * k); if (w && h && (w !== this.c.width || h !== this.c.height)) { this.c.width = w; this.c.height = h; } this.w = this.c.width; this.h = this.c.height; }
  // De coordenadas de pantalla a coordenadas de la imagen, como «object-fit: cover»
  matriz(c: Capa) { const as = this.w / this.h, ai = c.a.w / c.a.h, sx = Math.min(1, as / ai), sy = Math.min(1, ai / as), p = c.pos ?? [.5, .5], f = c.foco ?? [.5, .5], z = c.zoom ?? 1; return [sx / z, sy / z, f[0] + ((1 - sx) * p[0] - f[0]) / z, f[1] + ((1 - sy) * p[1] - f[1]) / z]; }
  // De un punto de la foto, con su profundidad, a la pantalla (el camino inverso del sombreador)
  aPantalla(c: Capa, m: number[], x: number, y: number, z: number): Punto { const f = c.foco ?? [.5, .5], p = c.par ?? [0, 0], d = 1 - (c.dolly ?? 0) * z, qx = f[0] + (x - p[0] * (z - .35) - f[0]) / d, qy = f[1] + (y - p[1] * (z - .35) - f[1]) / d, k = c.k ?? 1, ce = c.centro ?? [.5, .5]; return [((qx - m[2]) / m[0] - .5) / k + ce[0] - (c.dx ?? 0), ((qy - m[3]) / m[1] - .5) / k + ce[1]]; }
  private poner(n: 'A' | 'B', c: Capa, u: number) {
    const gl = this.gl, l = n.toLowerCase(), g = (x: string) => this.uf[`${n}.${x}`]; gl.uniform4fv(g('m'), this.matriz(c)); gl.uniform2fv(g('f'), c.foco ?? [.5, .5]); gl.uniform2fv(g('par'), c.par ?? [0, 0]); gl.uniform1f(g('dolly'), c.dolly ?? 0); gl.uniform1f(g('fr'), c.b ? c.fr ?? 0 : 0); gl.uniform1f(g('hz'), c.z ? 1 : 0); gl.uniform1f(g('dx'), c.dx ?? 0); gl.uniform1f(g('k'), c.k ?? 1); gl.uniform2fv(g('c'), c.centro ?? [.5, .5]);
    [c.a, c.b ?? c.a, c.z ?? this.nada].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + u + i); gl.bindTexture(gl.TEXTURE_2D, t.t); gl.uniform1i(this.uf[l + ['0', '1', 'z'][i]], u + i); });
  }
  dibujar(A: Capa, B?: Capa, modo = 0, mez = 0, puerta: number[] = [.5, .5, .1, .1], trazos: Trazo[] = []) {
    const gl = this.gl; gl.viewport(0, 0, this.w, this.h); gl.disable(gl.BLEND); gl.useProgram(this.pf); gl.bindVertexArray(this.vq); this.poner('A', A, 0); this.poner('B', B ?? A, 3); gl.uniform1f(this.uf.mez, B ? mez : 0); gl.uniform1i(this.uf.modo, B ? modo : 0); gl.uniform4fv(this.uf.puerta, puerta); gl.uniform1f(this.uf.asp, this.w / this.h); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!trazos.length) return; gl.useProgram(this.pl); gl.bindVertexArray(this.vl); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    for (const t of trazos) if (t.alfa > .004 && t.hasta > t.desde) { this.tira(t); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, (t.capa.z ?? this.nada).t); gl.uniform1i(this.ul.mz, 0); gl.uniform1f(this.ul.hz, t.capa.z ? 1 : 0); gl.uniform1f(this.ul.desde, t.desde); gl.uniform1f(this.ul.hasta, t.hasta); gl.uniform1f(this.ul.fin, t.hasta >= .999 ? 1 : 0); gl.uniform1f(this.ul.alfa, t.alfa); gl.drawArrays(gl.TRIANGLE_STRIP, 0, t.n * 2); }
  }
  private tira(t: Trazo) {
    const { pts, n, capa } = t, m = this.matriz(capa), d = this.datos.length >= n * 16 ? this.datos : (this.datos = new Float32Array(n * 16)), P: Punto[] = [], esc = Math.min(this.h, this.w * 1.2) / 900; for (let i = 0; i < n; i++) P.push(this.aPantalla(capa, m, pts[i * 4], pts[i * 4 + 1], pts[i * 4 + 2]));
    for (let i = 0; i < n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)]; let tx = (b[0] - a[0]) * this.w, ty = (b[1] - a[1]) * this.h; const L = Math.hypot(tx, ty) || 1; tx /= L; ty /= L; const z = pts[i * 4 + 2], g = t.ancho * esc * (6 + 34 * z) * Math.min(capa.zoom ?? 1, 2.4); for (let j = 0; j < 2; j++) { const s = j ? 1 : -1, o = i * 16 + j * 8; d[o] = P[i][0] - ty * g * s / this.w; d[o + 1] = P[i][1] + tx * g * s / this.h; d[o + 2] = pts[i * 4]; d[o + 3] = pts[i * 4 + 1]; d[o + 4] = s; d[o + 5] = pts[i * 4 + 3]; d[o + 6] = z; d[o + 7] = 0; } }
    const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, this.cinta); gl.bufferData(gl.ARRAY_BUFFER, d.subarray(0, n * 16), gl.DYNAMIC_DRAW);
  }
}
export const mapaBits = async (url: string) => createImageBitmap(await (await fetch(url)).blob());
// Lee la profundidad para que la línea se mueva pegada al piso de la foto
export function leerZ(b: ImageBitmap) { const c = document.createElement('canvas'); c.width = 128; c.height = 86; const x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(b, 0, 0, 128, 86); const d = x.getImageData(0, 0, 128, 86).data; return (u: number, v: number) => d[(Math.max(0, Math.min(85, Math.round(v * 85))) * 128 + Math.max(0, Math.min(127, Math.round(u * 127)))) * 4] / 255; }
// Curva suave por los puntos dados: x, y, profundidad y largo recorrido (0 a 1)
export function curva(p: Punto[], z: (u: number, v: number) => number, n = 150) {
  const o = new Float32Array(n * 4), g = p.length - 1, q = (i: number) => p[Math.max(0, Math.min(g, i))];
  for (let i = 0; i < n; i++) { const s = (i / (n - 1)) * g, k = Math.min(g - 1, Math.floor(s)), u = s - k, [a, b, c, d] = [q(k - 1), q(k), q(k + 1), q(k + 2)]; for (let j = 0; j < 2; j++) o[i * 4 + j] = .5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u * u * u); }
  const zs = Array.from({ length: n }, (_, i) => z(o[i * 4], o[i * 4 + 1])); let L = 0; const l = [0]; for (let i = 1; i < n; i++) l.push(L += Math.hypot(o[i * 4] - o[i * 4 - 4], o[i * 4 + 1] - o[i * 4 - 3]));
  for (let i = 0; i < n; i++) { let s = 0, c = 0; for (let j = -9; j <= 9; j++) { const x = zs[i + j]; if (x !== undefined) { s += x; c++; } } o[i * 4 + 2] = s / c; o[i * 4 + 3] = l[i] / L; } return o;
}
