// Patatos en 3D : un corps d'œuf, des lunettes, un nez en carotte et une jambe de bois.
// Repère : 1 unité = 1/4,48 de l'image, sol à 0, face vers +z, marche vers +x.
export const view = {
  width: 4.48,
  cx: 0.54,
  ground: 0.123,
  pitch: 0.05,
  near: 5,
  step: 0.72,
  soft: 1,
  shadow: 0.8,
};
export const lib = `
const vec3 skin=vec3(1.0,.825,.585),plum=vec3(.36,.1,.22),pink=vec3(.98,.47,.55),ink=vec3(.09,.1,.17);
float poly(vec2 p,vec2 a,vec2 b,vec2 c,vec2 d,vec2 e){
 vec2 v[5];v[0]=a;v[1]=b;v[2]=c;v[3]=d;v[4]=e;float m=dot(p-a,p-a),s=1.;vec2 w=e;
 for(int i=0;i<5;i++){vec2 x=v[i],g=w-x,h=p-x,k=h-g*clamp(dot(h,g)/dot(g,g),0.,1.);m=min(m,dot(k,k));
  bool A=p.y>=x.y,B=p.y<w.y,F=g.x*h.y>g.y*h.x;if((A&&B&&F)||(!A&&!B&&!F))s=-s;w=x;}
 return s*sqrt(m);}
float smin2(float x,float y){float h=clamp(.5+.5*(y-x)/.1,0.,1.);return mix(y,x,h)-.03*h*(1.-h);}
float smile(vec2 p,float w,float b){return abs(p.y-b*(p.x*p.x/(w*w)-1.)*w)*.8+max(0.,abs(p.x)-w);}
vec3 face(vec3 p,vec3 c){ // bouche peinte sur le corps
 if(p.z<0.)return c; vec2 u=p.xy; float k=q[18],o=q[19];
 if(k<.5){ // grand sourire
  float d=poly(u,vec2(-.72,2.03),vec2(.1,1.77),vec2(.7,1.95),vec2(.12,mix(1.5,1.17,o)),vec2(-.42,mix(1.62,1.36,o)));
  if(d<0.){c=plum;if(length((u-vec2(-.04,mix(1.5,1.32,o)))/vec2(.25,.33*o+.03))<1.)c=pink;}
  if(abs(d)<.02)c=mix(c,plum*.8,.8);
 }else if(k<1.5){ // sourire fermé
  if(smile(u-vec2(0.,1.72),.46,.42)<.042)c=plum;
  for(float s=-1.;s<2.;s+=2.)if(length(u-vec2(s*.47,1.75))<.055)c=plum;
 }else if(k<2.5){ // bouche ronde
  float d=length((u-vec2(0.,1.56))/vec2(.25+.05*o,.24+.14*o));if(d<1.){c=plum;if(length((u-vec2(0.,1.4-.1*o))/vec2(.17,.13))<1.)c=pink;}
 }else if(k<3.5){ // dents serrées
  vec2 v=abs(u-vec2(0.,1.62));float d=length(max(v-vec2(.38,.09),0.))-.08;if(d<0.)c=vec3(1.2,1.18,1.12);
  if(abs(d)<.03||(d<0.&&(v.y<.016||abs(fract((u.x+.6)/.19)-.5)>.45)))c=plum;
 }else if(k<4.5){ // grimace ondulée
  if(abs(u.y-1.62-.075*sin(u.x*15.))<.05&&abs(u.x)<.46)c=plum;
 }else if(k<5.5){ // moue inquiète
  if(smile(u-vec2(0.,1.52),.34,-.4)<.042)c=plum;
 }else{ // langue tirée
  float d=length((u-vec2(0.,1.66))/vec2(.42,.13));if(d<1.)c=plum;
  vec2 v=u-vec2(.14,1.47);if(length(vec2(v.x,max(0.,abs(v.y)-.1)))<.15)c=abs(v.x)<.014&&v.y>-.12?pink*.8:pink;
 }
 for(float s=-1.;s<2.;s+=2.){float d=length((u-vec2(s*.56,2.12))/vec2(.17,.11));c=mix(c,vec3(1.,.5,.34),.35*smoothstep(1.,.2,d)*q[20]);}
 return c;}
void eye(vec3 p,vec3 e,float r,float s){
 vec3 u=(p-e)/r;float d=length(p-e)-r*mix(1.,q[15],.55),m=q[12];
 if(d<D){vec3 c=vec3(1.);
  if(m<.5){vec2 g=u.xy-vec2(q[13],q[14])*.5;if(length(g)<.34/q[15])c=ink;if(length(g-vec2(-.12,.13))<.12)c=vec3(1.);
   if(u.y>.62+q[17])c=skin*.94;}
  else{c=skin*.97;float l=9.;
   if(m<1.5)l=abs(u.y+.1-.3*(u.x*u.x-.5));               // paupières closes
   else if(m<2.5)l=min(seg(u.xy,vec2(s*.5,.42),vec2(-s*.35,0.)),seg(u.xy,vec2(s*.5,-.42),vec2(-s*.35,0.))); // > <
   else if(m<3.5)l=min(seg(u.xy,vec2(-.45),vec2(.45)),seg(u.xy,vec2(-.45,.45),vec2(.45,-.45)));             // K.-O.
   else l=abs(u.y-.12+.55*(u.x*u.x-.35));                 // joie
   if(l<.13&&abs(u.x)<.78)c=ink;}
  U(d,c,m<.5?1.6:.4);}
 U(ring(p-e-vec3(0,0,r*.45),r*1.1,.026),ink,1.2);
 // sourcils
 if(q[16]>-8.){vec3 b=e+vec3(0.,r*1.5+q[17]*.12,r*.5);float a=q[16]*s;U(cap(p,b+vec3(-r*.75,-a*r*.75,0),b+vec3(r*.75,a*r*.75,0),.038),vec3(.42,.24,.12),.2);}
}`;
export const map = `
 vec3 o=p; o.y-=q[3]; 
 float sy=1.-q[2],sx=1.+q[2]*.6;
 // jambes, dessinées dans le plan de marche
 vec3 hp=vec3(-.33,.98*sy,.2),hf=vec3(.2,.98*sy,-.12);
 vec2 dp=vec2(sin(q[8]),-cos(q[8]));vec3 tp=hp+vec3(dp*.9*(1.-q[9])*sy,0);
 vec3 kn=hf+vec3(vec2(sin(q[10]),-cos(q[10]))*.42*sy,0),an=kn+vec3(vec2(sin(q[10]-q[11]),-cos(q[10]-q[11]))*.4*sy,0);
 vec3 b=o; b.y-=1.; b.xy*=R(q[1]); b.y+=1.; b/=vec3(sx,sy,sx);
 vec3 l=b; l.xz*=R(q[0]);
 // corps en œuf
 float k=(b.y-2.11)/1.245;vec3 e=vec3(.825-.035*k,1.245,.76-.03*k);
 float d=ell(b-vec3(0,2.11,0),e)*min(sy,1.);
 U(d,skin,.25); if(D==d)C=face(l,skin);
 // peg : bois tourné, bagues dorées, embout
 {vec3 u=o-hp,w=tp-hp;float h=clamp(dot(u,w)/dot(w,w),0.,1.);vec3 c=mix(vec3(.72,.36,.17),vec3(.82,.46,.22),step(.5,fract(o.x*9.+noise(o*vec3(9,2,9))*1.5)));
  if(h<.2)c=vec3(.25,.12,.12);if(h>.93)c=vec3(.2,.1,.1);if(abs(h-.23)<.035||abs(h-.89)<.02)c=vec3(.95,.68,.28);
  U((length(u-w*h)-mix(.115,.06,h)-(abs(h-.23)<.035?.02:0.))*.8,c,.5);}
 // jambe et pied
 {float g=min(cap(o,hf+vec3(0,.12,0),kn,.112),cap(o,kn,an,.108));vec3 u=o-an-vec3(.17,-.03,.04);u.xy*=R(-q[21]);S(g,skin,.12);S(ell(u,vec3(.33,.135,.2)),skin,.1);}
 // bras : main à quatre doigts d'un côté, moignon rond de l'autre
 for(float s=-1.;s<2.;s+=2.){float a=s<0.?q[4]:q[6],f=a+(s<0.?q[5]:q[7]);
  vec3 h=vec3(s*.72,2.12,.05),m=h+vec3(s*cos(a),sin(a),.0)*.4,w=m+vec3(s*cos(f),sin(f),.12)*.4;
  S(min(cap(b,h,m,.078),cap(b,m,w,.078))-.02*smoothstep(.16,.0,length(b-m)),skin,.09);
  if(s>0.)S(ell(b-w-vec3(cos(f),sin(f),0)*.08,vec3(.19,.17,.17)),skin,.1);
  else{vec3 v=vec3(-cos(f),sin(f),0);vec3 c=w+v*.14;S(ell(b-c,vec3(.23,.23,.15)),skin,.1);
   for(float i=0.;i<4.;i++){float g=f+(i-1.5)*.62+(i>2.?.25:0.);vec3 y=c+vec3(-cos(g),sin(g),0)*.2;S(cap(b,y,y+vec3(-cos(g),sin(g),.05)*.21,.1),skin,.03);}}}
 // lunettes, yeux, nez
 float z=q[15];
 eye(l,vec3(-.31,2.62,.62),.175,-1.);eye(l,vec3(.33,2.55,.62),.215,1.);
 U(cap(l,vec3(-.11,2.63,.74),vec3(.09,2.6,.74),.028),ink,1.);
 U(cap(l,vec3(-.5,2.66,.68),vec3(-.8,2.86,.1),.024),ink,1.);U(cap(l,vec3(.57,2.6,.68),vec3(.84,2.86,.1),.024),ink,1.);
 {vec3 A=vec3(-.16,2.33,.62),B=vec3(.2,1.93,1.12);float h=dot(l-A,B-A)/dot(B-A,B-A);U(tap(l,A,B,.135,.025),mix(vec3(1.,.45,.2),vec3(.86,.34,.14),smoothstep(.75,1.,sin(h*24.+l.x*3.))),.4);}`;
// Une pose = les 24 réglages du modèle, à partir d'une pose neutre.
const base = {
  yaw: -0.12,
  lean: 0,
  squash: 0,
  up: 0,
  armL: 0.15,
  foreL: 0.35,
  armR: 0.1,
  foreR: 0.55,
  peg: -0.13,
  short: 0,
  hip: 0.02,
  knee: 0.03,
  eyes: 0,
  px: 0.25,
  py: -0.1,
  wide: 1,
  brow: -9,
  lid: 0.6,
  mouth: 1,
  open: 1,
  blush: 0.6,
  toe: 0,
};
const keys = Object.keys(base);
export const pose = (o) => {
  const p = { ...base, ...o };
  return keys.map((k) => p[k]);
};
const run = [...Array(8)].map((_, i) => {
  const a = (i / 8) * Math.PI * 2,
    s = Math.sin(a),
    c = Math.cos(a);
  return {
    yaw: 0.42,
    lean: 0.09,
    up: 0.1 * Math.abs(c) + 0.02,
    mouth: 0,
    open: 0.85,
    px: 0.5,
    peg: -0.62 * s,
    short: 0.2 * Math.max(0, c),
    hip: 0.62 * s,
    knee: 0.15 + 0.75 * Math.max(0, -c),
    toe: 0.35 * s,
    armL: 0.2 - 0.55 * s,
    foreL: 0.5,
    armR: 0.2 + 0.55 * s,
    foreR: 0.85,
  };
});
const smile = { mouth: 1 },
  joy = { mouth: 0, eyes: 4, blush: 1 };
// Ordre des images de hero.webp ; main.ts s'y réfère par numéro.
export const poses = [
  /* 0 */ smile,
  /* 1 */ { ...smile, eyes: 1 },
  /* 2 */ { ...smile, px: -0.75, yaw: -0.3 },
  /* 3 */ { ...smile, px: 0.8, yaw: 0.15 },
  /* 4 */ { mouth: 0, armL: 0.55, foreL: 0.75, armR: 0.3 },
  /* 5 */ { mouth: 0, armL: 0.75, foreL: 0.25, armR: 0.3 },
  /* 6 */ {
    mouth: 5,
    brow: -0.45,
    wide: 1.12,
    py: 0,
    px: 0.6,
    yaw: 0.2,
    blush: 0,
  },
  /* 7 */ { mouth: 2, open: 1.1, eyes: 1, armR: 0.5, foreR: 1.9, lean: -0.05 },
  ...run, // 8 à 15
  /* 16 */ {
    yaw: 0.35,
    mouth: 3,
    brow: 0.35,
    px: 0.4,
    py: 0.7,
    armL: 0.75,
    foreL: 0.4,
    armR: 0.8,
    foreR: 0.5,
    peg: -0.35,
    hip: 0.55,
    knee: 1.1,
    toe: -0.3,
    squash: -0.05,
  },
  /* 17 */ {
    yaw: 0.35,
    mouth: 0,
    px: 0.5,
    armL: 0.45,
    foreL: 0.3,
    armR: 0.5,
    foreR: 0.5,
    peg: -0.5,
    short: 0.2,
    hip: 0.6,
    knee: 0.7,
  },
  /* 18 */ {
    yaw: 0.3,
    mouth: 2,
    open: 1.1,
    wide: 1.3,
    brow: -0.3,
    px: 0.3,
    py: -0.8,
    armL: 1,
    foreL: 0.35,
    armR: 1,
    foreR: 0.4,
    peg: -0.3,
    hip: 0.3,
    knee: 0.5,
    blush: 0,
  },
  /* 19 */ {
    yaw: 0.3,
    mouth: 2,
    open: 0.9,
    wide: 1.3,
    brow: -0.3,
    px: 0.3,
    py: -0.8,
    armL: 0.7,
    foreL: 0.7,
    armR: 0.75,
    foreR: 0.7,
    peg: -0.12,
    hip: 0.45,
    knee: 0.8,
    blush: 0,
  },
  /* 20 */ {
    yaw: 0.15,
    mouth: 4,
    eyes: 2,
    armL: 0.85,
    foreL: -0.5,
    armR: 0.9,
    foreR: -0.4,
    peg: -0.3,
    hip: 0.4,
    knee: 0.2,
    lean: -0.12,
    squash: 0.05,
    blush: 0,
  },
  /* 21 */ {
    yaw: 0.05,
    mouth: 4,
    eyes: 2,
    armL: 0.4,
    foreL: 0.2,
    armR: 0.5,
    foreR: 0.1,
    lean: -0.05,
    squash: 0.08,
    blush: 0,
  },
  /* 22 */ {
    yaw: 0,
    mouth: 6,
    eyes: 3,
    armL: 0.5,
    foreL: 0.4,
    armR: 0.45,
    foreR: 0.4,
    peg: -0.35,
    hip: 0.4,
    knee: 0.1,
    blush: 0,
  },
  /* 23 */ {
    yaw: 0.45,
    mouth: 5,
    brow: -0.4,
    wide: 1.12,
    px: 0.6,
    armL: 0.35,
    foreL: 0.9,
    armR: 0.3,
    foreR: 1.1,
    lean: -0.06,
    blush: 0,
  },
  /* 24 */ {
    yaw: 0.4,
    mouth: 3,
    brow: 0.5,
    px: 0.6,
    lean: -0.1,
    squash: 0.08,
    armL: 0.9,
    foreL: 0.6,
    armR: 0.95,
    foreR: 0.6,
    peg: -0.25,
    hip: 0.3,
    knee: 0.35,
  },
  /* 25 */ {
    yaw: 0.4,
    mouth: 0,
    brow: 0.5,
    px: 0.6,
    lean: 0.16,
    squash: 0.12,
    armL: -0.35,
    foreL: 0.1,
    armR: -0.3,
    foreR: 0.15,
    peg: -0.3,
    hip: 0.35,
    knee: 0.3,
  },
  /* 26 */ { ...joy, armL: 0.8, foreL: 0.45, armR: 0.85, foreR: 0.45 },
  /* 27 */ {
    ...joy,
    up: 0.16,
    armL: 1,
    foreL: 0.35,
    armR: 1.05,
    foreR: 0.3,
    peg: -0.35,
    hip: 0.35,
    knee: 0.5,
  },
  /* 28 */ {
    yaw: 0.3,
    mouth: 1,
    px: 0.7,
    py: -0.9,
    lean: 0.22,
    squash: 0.1,
    armL: 0.2,
    foreL: 0.5,
    armR: -0.55,
    foreR: -0.4,
  },
  /* 29 */ {
    yaw: 0.3,
    mouth: 3,
    eyes: 1,
    squash: 0.2,
    armL: 0.55,
    foreL: 0.2,
    armR: 0.5,
    foreR: 0.2,
    peg: -0.3,
    hip: 0.25,
    knee: 0.5,
  },
  /* 30 */ {
    mouth: 0,
    open: 1,
    armL: 0.15,
    foreL: 0.35,
    armR: 0.15,
    foreR: 0.75,
  },
  /* 31 */ {
    mouth: 2,
    open: 0.2,
    eyes: 1,
    armL: -0.2,
    foreL: -0.4,
    armR: -0.2,
    foreR: -0.5,
    squash: 0.03,
  },
].map(pose);
export const portrait = [
  { mouth: 0, px: 0.25 },
  { mouth: 0, eyes: 1 },
  { mouth: 0, armL: 0.45, foreL: 0.75 },
].map(pose);
