// Shader-Ansicht des Kerns. Fällt still auf die 2D-Zeichnung zurück, wenn WebGL fehlt oder verloren geht.
const FS = `
precision highp float;
uniform vec2 r; uniform float t, sc, heat, pul; uniform int s; uniform vec3 A, B; uniform vec2 m;
#define TAU 6.2831853
float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*ns(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return v;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float edge(float d){return smoothstep(1.24,.7,d);}
vec3 fire(float x){return clamp(vec3(x*2.6,x*x*2.1,x*x*x*x*1.7),0.,1.6);}

vec4 aura(vec2 p){float d=length(p);vec3 q=vec3(p*rot(d*1.3-t*.12)*1.7,t*.13);float f=fbm(q+fbm(q*1.4)*1.4);f=pow(f,2.2)*2.4;
 return vec4(mix(B,A,smoothstep(.2,.9,f))*f*(.55+heat*.6)*edge(d)*smoothstep(1.2,.0,d),0.);}
vec4 spark(vec2 p){float d=length(p)+.001;vec2 n=p/d;float w=fbm(vec3(n*1.9,d*1.4-t*.55));float ray=pow(fbm(vec3(n*4.5,t*.22)),3.)*3.2;
 float g=.085/pow(d,1.35);vec3 c=A*g*(.5+w)+mix(B,A,w)*ray*exp(-d*2.1)*1.5+vec3(1.,.96,.88)*(.018/(d*d+.006))*(.8+.2*sin(t*3.));
 float fil=abs(sin(atan(p.y,p.x)*3.+fbm(vec3(p*3.,t*.3))*7.+t*.3));c+=B*pow(1.-fil,9.)*exp(-d*2.4)*1.2;return vec4(c*edge(d)*(1.+heat),0.);}

vec4 planet(vec2 p){vec3 L=normalize(vec3(-.62,.5,.55));float R=.6,d=length(p);vec4 o=vec4(0);
 o.rgb+=vec3(.25,.75,.85)*exp(-max(d-R,0.)*11.)*step(R-.013,d)*(.35+.65*smoothstep(-.6,.7,dot(p/d,L.xy)))*.75;
 float ma=t*.35;vec3 mp=vec3(cos(ma)*1.04,sin(ma)*.2+.12*cos(ma),sin(ma));bool front=mp.z<0.;
 if(d<R){vec3 n=vec3(p,sqrt(R*R-d*d))/R;vec3 q=n;q.xz*=rot(t*.09);q.xy*=rot(.35);
  float h=fbm(q*2.3+3.),e=fbm(q*7.),cl=smoothstep(.5,.75,fbm(q*3.2+vec3(t*.03,0,fbm(q*2.)*1.3)));
  float land=smoothstep(.5,.54,h+e*.08);vec3 sea=mix(vec3(.02,.13,.24),vec3(.05,.42,.5),smoothstep(.3,.52,h));
  vec3 gr=mix(vec3(.16,.42,.24),vec3(.66,.5,.28),smoothstep(.54,.68,h+e*.1));vec3 c=mix(sea,gr,land);c=mix(c,vec3(.92,.97,1.),smoothstep(.72,.86,abs(q.y)+e*.16));
  float dif=max(dot(n,L),0.),day=smoothstep(-.12,.3,dot(n,L));vec3 H=normalize(L+vec3(0,0,1));c+=(1.-land)*pow(max(dot(n,H),0.),50.)*vec3(1.,.9,.7)*.9;
  c=mix(c,vec3(1.),cl*.82);c*=.05+1.18*dif;c+=vec3(1.,.72,.3)*(1.-day)*land*(1.-cl)*smoothstep(.62,.78,ns(q*26.))*1.1;
  c+=vec3(.3,.8,.95)*pow(1.-n.z,3.)*(.15+day)*.95;float aa=smoothstep(R,R-.012,d);o=mix(o,vec4(c,1.),aa);}
 vec2 q=p*rot(-.28);q.y/=.24;float rd=length(q);float band=smoothstep(.8,.84,rd)*smoothstep(1.17,1.1,rd);
 if(band>0.&&!(d<R&&q.y>0.)){float g=.35+.65*ns(vec3(rd*34.,1.,1.));g*=smoothstep(.0,.02,abs(rd-.985));float sh=(dot(normalize(p),L.xy)<-.25&&abs(dot(p,vec2(L.y,-L.x)))<R*.8)?.25:1.;
  vec4 c=vec4(mix(vec3(.95,.78,.5),vec3(.7,.86,.84),ns(vec3(rd*11.,5.,2.)))*sh,1.)*band*g*.85;o=c+o*(1.-c.a);}
 vec2 mq=p-mp.xy;float md=length(mq);if(md<.095&&!(d<R&&!front)){vec3 n=vec3(mq,sqrt(.009025-md*md))/.095;vec3 c=vec3(.8,.79,.75)*(.55+.6*ns(n*5.))*(.05+1.1*max(dot(n,L),0.));o=mix(o,vec4(c,1.),smoothstep(.095,.085,md));}
 return o;}

vec4 star(vec2 p){float R=.56,d=length(p);vec2 u=p/max(d,.001);vec4 o=vec4(0);
 float c1=fbm(vec3(u*2.2,d*1.6-t*.28)),c2=fbm(vec3(u*6.,d*3.-t*.5));float co=exp(-(d-R)*4.6)*(.35+1.1*c1)+pow(c2,3.)*exp(-(d-R)*3.)*1.7;
 o.rgb=fire(clamp(co,0.,1.)*.95)*edge(d)*step(R-.02,d);
 if(d<R){vec3 n=vec3(p,sqrt(R*R-d*d))/R;vec3 q=n;q.xz*=rot(t*.1);float w=fbm(q*3.+t*.09),g=fbm(q*6.+w*2.6-t*.13),sp=smoothstep(.3,.42,fbm(q*2.1+7.));
  float x=.42+g*.72;x*=mix(.55,1.,sp);x*=.62+.5*n.z;x+=pow(1.-n.z,3.)*.35;x+=heat*.12;o=mix(o,vec4(fire(x),1.),smoothstep(R,R-.015,d));}
 return o;}

vec4 galaxy(vec2 p){vec2 q=p*rot(.42);q.y/=.46;float d=length(q),an=atan(q.y,q.x);vec3 c=vec3(0);
 float sw=an*2.+log(d+.06)*5.2-t*.16;float arm=pow(.5+.5*cos(sw),2.4),sub=pow(.5+.5*cos(sw*1.+1.9),6.);
 vec2 tw=q*rot(log(d+.06)*2.6-t*.08);float n=fbm(vec3(tw*3.2,1.)),n2=fbm(vec3(tw*8.,4.));float f=exp(-d*2.3)*smoothstep(1.2,.75,d);
 float den=(arm*1.2+sub*.35+.1)*n*f*3.2;c+=den*mix(vec3(.45,.66,1.),vec3(1.,.82,.6),exp(-d*3.4));
 c+=vec3(1.,.3,.52)*pow(n2,5.)*arm*f*26.*step(.18,d);c*=1.-.62*smoothstep(.45,.75,n2)*(1.-arm)*smoothstep(.08,.3,d);
 for(int i=0;i<3;i++){float z=26.+float(i)*21.;vec2 g=tw*z,id=floor(g),fr=fract(g)-.5;float h=h2(id+float(i)*7.);if(h>.72){float tk=.6+.4*sin(t*2.+h*90.);c+=mix(vec3(.7,.85,1.),vec3(1.,.85,.6),fract(h*31.))*smoothstep(.34,.0,length(fr-(vec2(fract(h*57.),fract(h*91.))-.5)*.5))*tk*(arm*.9+.22)*smoothstep(1.18,.3,d)*1.1;}}
 float b=length(p*rot(.42)*vec2(1.,1.35));c+=vec3(1.,.86,.62)*(.028/(b*b+.02))*smoothstep(.8,.0,b)+A*exp(-b*3.6)*.32;return vec4(c*(1.+heat*.5),clamp(den*.5,0.,.6));}

vec3 disk(vec3 h,float R){float a=atan(h.z,h.x),v=1.7/sqrt(R);float w=a-t*v*.55;float n=fbm(vec3(cos(w)*R*1.1,sin(w)*R*1.1,R*2.6))*.75+.5*ns(vec3(R*7.,cos(w)*2.,sin(w)*2.));
 float I=smoothstep(2.1,2.9,R)*smoothstep(6.4,3.6,R)*pow(n,1.7)*2.;float dop=1.+.72*sin(a)*0.+.7*cos(a);float x=I*(3.3/R)*pow(max(dop,.12),1.35);
 return fire(clamp(x*.62,0.,1.15))*1.25;}
vec4 hole(vec2 p){vec3 ro=vec3(0.,1.35,-9.),f=normalize(-ro),rt=normalize(cross(vec3(.16,1,0),f)),up=cross(f,rt);vec3 rd=normalize(f*1.62+(p.x*rt+p.y*up));vec3 q=ro,v=rd;vec3 hv=cross(q,v);float hh=dot(hv,hv);vec3 c=vec3(0);float al=0.,mr=99.;bool cap=false;
 for(int i=0;i<110;i++){float R=length(q);mr=min(mr,R);if(R<1.){cap=true;break;}if(R>11.&&dot(q,v)>0.)break;float st=.05*R+.03;vec3 ac=-1.5*hh*q/pow(R,5.);v+=ac*st;vec3 k=q+v*st;
  if(q.y*k.y<0.){vec3 h=mix(q,k,q.y/(q.y-k.y));float D=length(h);if(D>2.&&D<6.4){vec3 e=disk(h,D);c+=e*(1.-al);al=min(1.,al+max(e.r,max(e.g,e.b))*.75);}}q=k;}
 float pr=exp(-abs(mr-1.5)*16.)*.5;if(!cap)c+=vec3(1.,.78,.5)*pr*(1.-al);float d=length(p);c+=vec3(1.,.42,.15)*exp(-d*2.7)*.09*(cap?0.:1.);
 return vec4(c*(1.+heat*.35),cap?1.:al);}

vec3 inner(vec3 q,vec3 c1,vec3 c2){float n=fbm(q*1.9+t*.03),w=1.-abs(2.*fbm(q*2.6+n*1.5)-1.);w=pow(w,11.);float k=smoothstep(.28,.72,n);return mix(c2*.16,c1*.62,k)*(.25+k)+c2*pow(fbm(q*3.1+9.),3.)*1.5+w*mix(c1,vec3(1.),.4)*.5;}
vec4 cosmos(vec2 p){float R=.94,d=length(p);vec4 o=vec4(mix(A,B,.4)*exp(-max(d-R,0.)*13.)*.55*step(R-.015,d)*edge(d*.95),0.);
 if(d<R){float z=sqrt(R*R-d*d);vec3 c=vec3(0);for(int i=0;i<3;i++){float k=1.-float(i)*.8;vec3 q=vec3(p,z*k);q.xz*=rot(t*.07);q.xy*=rot(.3);c+=inner(q*1.25+float(i)*3.,A,B)*(.5-.12*float(i));}
  vec3 q=vec3(p,z)/R;q.xz*=rot(t*.07);vec3 g=q*17.,id=floor(g);float h=h1(id+3.);if(h>.8)c+=vec3(1.,.95,.88)*smoothstep(.3,.0,length(fract(g)-.5))*(.6+.6*sin(t*2.+h*60.));
  float fr=pow(1.-z/R,2.6);c+=mix(A,vec3(1.),.35)*fr*.95;c+=vec3(1.)*pow(max(dot(vec3(p,z)/R,normalize(vec3(-.5,.6,.65))),0.),70.)*.55;o=mix(o,vec4(c,.9),smoothstep(R,R-.014,d));}
 return o;}
vec4 multi(vec2 p){vec4 o=vec4(A*.13*exp(-length(p)*1.6),0.);
 for(int i=0;i<9;i++){float f=float(i);float a=f*TAU/8.+t*.09,rr=i==8?0.:.74+.1*sin(f*2.4+t*.4),R=i==8?.4:.15+.055*fract(f*.618);vec2 c=i==8?vec2(0):vec2(cos(a),sin(a))*rr;vec2 q=p-c;float d=length(q);
  if(d<R){float z=sqrt(R*R-d*d);vec3 n=vec3(q,z)/R;vec3 h1c=.55+.45*cos(TAU*(f*.137+vec3(0.,.33,.67)));vec3 h2c=.5+.5*cos(TAU*(f*.137+.3+vec3(0.,.33,.67)));vec3 k=n;k.xz*=rot(t*.15+f);vec3 col=inner(k*1.1+f*5.,h1c,h2c);col+=mix(h1c,vec3(1.),.4)*pow(1.-n.z,2.4)*1.15;col+=pow(max(dot(n,normalize(vec3(-.5,.6,.65))),0.),50.)*.9;o=mix(o,vec4(col,.92),smoothstep(R,R-.014,d));}
  else o.rgb+=(.5+.5*cos(TAU*(f*.137+vec3(0.,.33,.67))))*exp(-(d-R)*16.)*.22;}
 return o;}

// Kristall: gebrochene Gruppe aus sechsseitigen Spitzen
float gem(vec3 q,float r,float h){q=abs(q);float s=max(q.x*.866+q.z*.5,q.z);return max(max(s-r,(s*.82+q.y*.52)-h*.52),q.y-h);}
float cry(vec3 q){q.xz*=rot(t*.35);q.y-=.08;float d=gem(q,.25,.98);for(int i=0;i<5;i++){float a=float(i)*TAU/5.+.3;float H=.52+.14*cos(a*2.+1.);vec3 k=q-vec3(cos(a)*.1,-.8,sin(a)*.1);k.xz*=rot(a);k.xy*=rot(-.62-.12*sin(a*3.));k.y-=H*.8;d=min(d,gem(k,.12+.03*sin(a*3.),H));}return d*.72;}
vec4 crystal(vec2 p){vec4 o=vec4(0);vec3 ro=vec3(p.x,p.y+.02,3.),rd=vec3(0,0,-1);ro.yz*=rot(.25);rd.yz*=rot(.25);float z=1.6;bool hit=false;float md=9.;for(int i=0;i<64;i++){float d=cry(ro+rd*z);md=min(md,d);if(d<.0015){hit=true;break;}z+=d;if(z>4.6)break;}
 o.rgb=mix(vec3(.2,.85,.8),A,.35)*exp(-length(p)*2.6)*.4+vec3(.35,.9,.95)*exp(-md*55.)*.6;
 if(hit){vec3 q=ro+rd*z;vec2 e=vec2(.004,0);vec3 n=normalize(vec3(cry(q+e.xyy)-cry(q-e.xyy),cry(q+e.yxy)-cry(q-e.yxy),cry(q+e.yyx)-cry(q-e.yyx)));vec3 L=normalize(vec3(-.6,.8,.7)),rf=reflect(rd,n);float fr=pow(1.-max(dot(n,-rd),0.),2.5);
  vec3 g=refract(rd,n,.7);float in1=fbm(q*2.6+g*1.6),in2=pow(1.-abs(2.*fbm(q*4.+g*2.5+t*.05)-1.),8.);vec3 c=mix(vec3(.01,.1,.2),vec3(.06,.5,.58),in1*in1*1.9)*(.35+.9*max(dot(n,L),0.));c+=mix(vec3(.6,1.,.95),A,.4)*in2*.3;c+=vec3(.5,.95,1.)*pow(max(dot(n,L),0.),2.)*.42;c+=pow(max(dot(rf,L),0.),40.)*1.3;c+=mix(vec3(.6,.9,1.),B,.35)*fr*.8;c+=.5*pow(fbm(rf*2.4),2.)*vec3(.5,.8,1.);o=vec4(c,.96);}
 return o;}
// Weltmaschine: drei verzahnte Ringe als Metallrelief
float gh(vec2 p,float R,float n,float hole,float a){p*=rot(a);float d=length(p),k=atan(p.y,p.x)*n;float o=R+.055*smoothstep(-.35,.35,cos(k))-.03;return min(o-d,d-hole);}
vec3 metal(vec2 p,float h,vec2 g,vec3 col){float bv=smoothstep(.035,.0,h);vec3 n=normalize(vec3(-g*bv*1.3,1.));vec3 L=normalize(vec3(-.6,.7,.55));float br=.5+.5*ns(vec3(length(p)*95.,1.,2.)),an=pow(abs(cos(atan(p.y,p.x)-1.9)),6.);return col*(.22+.6*max(dot(n,L),0.)+.3*an*br)+pow(max(dot(n,normalize(L+vec3(0,0,1))),0.),40.)*.55;}
vec4 machine(vec2 p){vec4 o=vec4(0);float d=length(p);for(int i=0;i<3;i++){float R=i==0?.98:i==1?.74:.5,n=i==0?24.:i==1?18.:12.,H=i==0?.73:i==1?.5:.31,a=(i==1?-1.:1.)*t*(i==0?.12:i==1?.2:.34);vec3 col=i==0?vec3(.26,.46,.52):i==1?vec3(.85,.56,.24):vec3(.6,.75,.74);
  float h=gh(p,R,n,H,a);float sh=gh(p-vec2(.03,.05),R,n,H,a);if(i>0)o.rgb*=1.-.6*smoothstep(-.02,.04,sh);if(h>0.){vec2 e=vec2(.004,0);vec2 g=vec2(gh(p+e.xy,R,n,H,a)-gh(p-e.xy,R,n,H,a),gh(p+e.yx,R,n,H,a)-gh(p-e.yx,R,n,H,a))/.008;vec3 c=metal(p,h,g,col);vec2 b=p*rot(a);float ba=mod(atan(b.y,b.x),TAU/6.)-TAU/12.;float bd=length(vec2(cos(ba),sin(ba))*d-vec2((R+H)*.5,0));c*=smoothstep(.022,.034,bd)*.85+.15;c+=A*smoothstep(.022,.0,bd)*(.7+.5*sin(t*3.+float(i)));o=mix(o,vec4(c,1.),smoothstep(0.,.012,h));}}
 float f=fbm(vec3(p*rot(t*.8+d*5.)*5.,t*.5));vec3 k=(mix(B,A,f)*(.4+f*1.7)+vec3(1.,.95,.85)*.012/(d*d+.008))*smoothstep(.33,.2,d);o.rgb+=k*1.2+A*exp(-abs(d-.3)*14.)*.35;o.a=max(o.a,smoothstep(.33,.3,d));return o;}

void main(){vec2 p=(gl_FragCoord.xy-.5*r)/(.4*min(r.x,r.y))/max(sc,.001);p-=m*.05;vec4 c;
 if(s==0)c=spark(p);else if(s==4)c=crystal(p);else if(s==5)c=machine(p*1.04);else if(s==6)c=planet(p)+aura(p*.95)*.3*step(.6,length(p));else if(s==7)c=star(p);else if(s==8)c=galaxy(p);else if(s==9){c=hole(p*1.22);c*=smoothstep(1.24,.95,abs(p.x));}else if(s==10)c=cosmos(p);else if(s==11)c=multi(p);else c=aura(p);
 c.rgb*=1.+pul*.35;c.rgb=c.rgb/(1.+max(c.rgb-.8,0.)*.45);float a=clamp(max(c.a,max(c.r,max(c.g,c.b))),0.,1.);gl_FragColor=vec4(min(c.rgb,vec3(a)),a);}`;
let gl = null, cv = null, U = {}, res = 1, slow = 0, n = 0;
export let ok = false;
const hex = c => { const x = document.createElement('canvas').getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3).map(v => v / 255); };
function build() {
  const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 v;void main(){gl_Position=vec4(v,0.,1.);}')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link');
  gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'v');
  const l = gl.getAttribLocation(p, 'v'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
  for (const k of ['r', 't', 'sc', 'heat', 'pul', 's', 'A', 'B', 'm']) U[k] = gl.getUniformLocation(p, k);
}
export function init(el) {
  cv = el;
  try {
    gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' }); if (!gl) return;
    build(); ok = true;
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); ok = false; });
    cv.addEventListener('webglcontextrestored', () => { try { build(); colors(ca, cb); ok = true; } catch { ok = false; } });
  } catch (e) { console.warn('Shader nicht verfügbar', e); ok = false; }
}
let ca = '#fff', cb = '#fff', A = [1, 1, 1], B = [1, 1, 1];
export function colors(a, b) { ca = a; cb = b; A = hex(a); B = hex(b); }
export function clear() { if (gl && ok) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } }
export function draw(w, h, dpr, o, dt) {
  // Auflösung passt sich der Leistung an
  slow = slow * .95 + dt * .05; if (++n > 90) { n = 0; if (slow > .027 && res > .45) res *= .8; }
  const W = Math.max(2, Math.round(w * dpr * res)), H = Math.max(2, Math.round(h * dpr * res)); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  gl.viewport(0, 0, W, H); gl.uniform2f(U.r, W, H); gl.uniform1f(U.t, o.t % 5000); gl.uniform1f(U.sc, o.scale); gl.uniform1f(U.heat, o.heat); gl.uniform1f(U.pul, o.pulse); gl.uniform1i(U.s, o.stage); gl.uniform3fv(U.A, A); gl.uniform3fv(U.B, B); gl.uniform2f(U.m, o.mx, -o.my); gl.drawArrays(gl.TRIANGLES, 0, 3);
}
