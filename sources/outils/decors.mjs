// Objets des mondes en 3D. Repère : sol à 0, regard de face.
const rock = `vec3 facet(vec3 p,float k){return floor(p*k+.5*vec3(noise(p*3.),noise(p*3.+7.),noise(p*3.+13.)))/k;}
float boulder(vec3 p,vec3 c,vec3 r,float s){vec3 u=p-c;float d=ell(u,r);
 for(int i=0;i<7;i++){float a=float(i)*2.4+s;vec3 n=normalize(vec3(cos(a),sin(a*1.7+s)*.8,abs(sin(a))+.35));d=max(d,dot(u,n)-min(r.x,min(r.y,r.z))*(.78+.12*sin(a*3.)));}
 return d-.05*fbm(p*4.+s);}
float gem(vec3 p,vec3 b,float tilt,float tz,float r,float h){p-=b;p.xy*=R(tilt);p.yz*=R(tz);vec3 u=abs(p);float t=smoothstep(h*.55,h,p.y);
 return max(max(u.x*.866+u.z*.5,u.z)-r*(1.-t*.97),max(p.y-h,-p.y-.2))*.7;}`;
const v = (width, ground = 0.05, more = {}) => ({
  width,
  ground,
  pitch: 0.12,
  step: 0.55,
  soft: 0.35,
  shadow: 0.5,
  ...more,
});
export const decors = [
  {
    name: "cristaux",
    w: 384,
    h: 300,
    view: v(3.6, 0.07),
    lib: rock,
    map: `
   vec3 st=mix(vec3(.2,.16,.32),vec3(.34,.27,.48),fbm(p*3.));
   U(boulder(p,vec3(-.75,.1,0),vec3(.55,.32,.4),1.),st,.3);U(boulder(p,vec3(.7,.12,.1),vec3(.62,.36,.4),4.),st,.3);U(boulder(p,vec3(0,.06,.3),vec3(.5,.25,.35),7.),st,.3);
   vec3 a=vec3(.56,.2,.95),b=vec3(.16,.72,.95),c=vec3(.95,.35,.85);float g=.25+.5*smoothstep(1.8,0.,p.y);
   #define G(B,T,Z,W,H,K) {float d=gem(p,B,T,Z,W,H);vec3 k=mix(K*.75,K*1.25,clamp(p.y/1.8,0.,1.))+.12*step(.7,fract((p.x+p.y)*2.));if(d<D){D=d;C=k;G=2.4;E=.42*g;}}
   G(vec3(0,.05,0),.04,.0,.25,2.,a) G(vec3(-.42,.05,.1),.38,.1,.18,1.35,b) G(vec3(.42,.05,.05),-.34,.05,.2,1.55,a) G(vec3(.78,.1,.2),-.7,.1,.13,.95,c)
   G(vec3(-.8,.1,.15),.78,.1,.13,.9,a) G(vec3(.18,.02,.42),-.14,.3,.13,.8,b) G(vec3(-.2,.02,.45),.2,.3,.1,.62,c) G(vec3(1.15,.05,.25),-.3,.1,.08,.5,b) G(vec3(-1.2,.05,.2),.25,.1,.08,.46,c)`,
  },
  {
    name: "sapin",
    w: 320,
    h: 384,
    view: v(3.4, 0.05),
    lib: "",
    map: `
   U(cap(p,vec3(0,0,0),vec3(0,.7,0),.13),vec3(.4,.24,.15),.2);
   for(int i=0;i<4;i++){float f=float(i),y=.48+f*.72,r=1.2-f*.25,h=1.1-f*.1;vec3 u=p-vec3(0,y,0);float a=atan(u.z,u.x);
    float lob=.1*abs(sin(a*4.5+f*1.3))*(1.-u.y/h);float q=length(u.xz)-(r*(1.-u.y/h)+lob*r)+.06*noise(p*9.);float droop=u.y+.16*length(u.xz);
    float d=max(q*.66,-droop)*.75;d=max(d,u.y-h);vec3 c=mix(vec3(.05,.27,.25),vec3(.16,.47,.38),noise(p*vec3(12,5,12)));
    float sn=smoothstep(.0,.25,noise(p*3.4+f*5.)-.36+u.y/h*.55);c=mix(c,vec3(.95,.99,1.1),sn);U(d-.045*sn,c,.25+.4*sn);}
   U(ell(p-vec3(0,3.5,0),vec3(.07,.12,.07)),vec3(.95,.99,1.1),.5);
   {float d=ell(p-vec3(0,.02,0),vec3(1.05,.2+.05*noise(p*3.),.6));U(d,vec3(.9,.96,1.08),.4);}`,
  },
  {
    name: "braises",
    w: 384,
    h: 270,
    view: v(3.6, 0.07),
    lib: rock,
    map: `
   vec3 st=mix(vec3(.1,.07,.1),vec3(.27,.17,.2),fbm(p*3.));float cr=abs(fbm(p*2.3)-.5);float hot=smoothstep(.035,.0,cr)*smoothstep(1.5,.1,p.y);
   #define B(P,Q,K) {float d=boulder(p,P,Q,K);if(d<D){D=d;C=mix(st,mix(vec3(1.,.28,.05),vec3(1.,.8,.25),hot),hot);G=.5;E=hot*.9;}}
   B(vec3(-.55,.3,0),vec3(.68,.68,.5),1.) B(vec3(.5,.22,.1),vec3(.7,.5,.5),3.) B(vec3(1.2,.08,.2),vec3(.4,.28,.35),6.) B(vec3(-1.25,.08,.2),vec3(.4,.3,.35),9.) B(vec3(0,.05,.5),vec3(.4,.22,.3),2.)
   {vec3 u=p-vec3(-.15,.5,-.2);u.xy*=R(.12);U(max(tap(u,vec3(0),vec3(0,1.25,0),.3,.07),-u.y)+.05*noise(p*6.),st*.9,.4);}
   {vec3 u=p-vec3(.55,.4,-.2);u.xy*=R(-.3);U(tap(u,vec3(0),vec3(0,.8,0),.24,.05)+.05*noise(p*6.),st*.9,.4);}`,
  },
  {
    name: "planche",
    w: 480,
    h: 130,
    view: v(4.8, 0.62, { pitch: 0.42 }),
    lib: "",
    map: `
   for(int i=0;i<4;i++){float f=float(i);vec3 u=p-vec3(-1.68+f*1.12,-.02+.03*sin(f*2.3),.0);u.xy*=R(.035*sin(f*3.1));u.xz*=R(.03*cos(f*2.));
    float jag=.09*(noise(vec3(p.z*9.,f,1.))-.5);u.x+=jag;float d=box(u,vec3(.55,.12,.52),.04);
    float g=noise(vec3(u.x*1.6,u.y*14.,u.z*17.)+f*9.)*.6+.4*noise(vec3(u.x*4.,u.y*30.,u.z*40.)+f*5.);vec3 c=mix(vec3(.45,.23,.1),vec3(.92,.58,.27),g);
    float k=abs(u.x-.1*sin(u.z*9.+f*2.)-.18*sin(f*4.))-.012-.02*noise(u*9.);c=mix(vec3(.15,.07,.04),c,smoothstep(0.,.035,k));if(k<.012)d=max(d,-(u.y-.06)+.0)+.0;
    vec2 n=abs(u.xz)-vec2(.44,.36);if(length(n)<.05)c=vec3(.35,.33,.36);U(d*.8,c,.3);}
   for(float s=-1.;s<2.;s+=2.)U(cap(p,vec3(-2.2,-.2,s*.33),vec3(2.2,-.2,s*.33),.075),vec3(.4,.21,.11)*(.8+.4*noise(p*vec3(3,20,20))),.2);
   for(float s=-1.;s<2.;s+=2.){float d=ring((p-vec3(s*2.12,-.06,0)).zyx/vec3(1.,.5,1.),.6,.05)*.5;U(d,mix(vec3(.6,.42,.22),vec3(.85,.66,.38),step(.5,fract((p.y+p.z)*7.))),.2);}`,
  },
  {
    name: "glace",
    w: 480,
    h: 170,
    view: v(4.8, 0.7, { pitch: 0.3 }),
    lib: "",
    map: `
   float n=fbm(p*2.2);float d=box(p-vec3(0,-.12,0),vec3(2.2+.06*sin(p.y*20.+p.z*5.),.2,.5),.09)-.03*n;
   vec3 c=mix(vec3(.25,.66,.93),vec3(.75,.95,1.12),smoothstep(-.3,.1,p.y));float cr=abs(noise(p*vec3(3.,5.,3.)+3.)-.5);c=mix(vec3(1.1,1.15,1.2),c,smoothstep(.0,.03,cr));U(d*.8,c,2.2);
   for(int i=0;i<11;i++){float f=float(i),x=-2.+f*.4+.07*sin(f*5.),h=.3+.42*abs(sin(f*2.7));U(tap(p,vec3(x,-.25,.28*sin(f*3.)),vec3(x+.02,-.3-h,.28*sin(f*3.)),.13,.012),mix(vec3(.4,.78,1.),vec3(.9,1.,1.15),clamp(-p.y*.9,0.,1.)),2.);}
   for(int i=0;i<6;i++){float f=float(i);U(ell(p-vec3(-1.9+f*.76,.06,.1*sin(f*4.)),vec3(.5,.1+.03*sin(f*3.),.42)),vec3(.97,1.,1.12),.4);}`,
  },
  {
    name: "rocher",
    w: 160,
    h: 160,
    view: v(2.3, 0.5, { cx: 0.5 }),
    lib: rock,
    map: `
   vec3 c=mix(vec3(.32,.24,.4),vec3(.62,.5,.68),fbm(p*2.6));c=mix(c,vec3(.2,.13,.27),smoothstep(.05,.0,abs(fbm(p*2.+4.)-.48)));
   U(boulder(p,vec3(0),vec3(1.,.95,.9),2.),c,.4);{float d=gem(p,vec3(.38,.2,.62),-.5,.7,.13,.5);if(d<D){D=d;C=vec3(.7,.35,1.);G=2.;E=.5;}}{float d=gem(p,vec3(-.42,-.2,.66),.7,.8,.1,.4);if(d<D){D=d;C=vec3(.3,.8,1.);G=2.;E=.5;}}`,
  },
  {
    name: "dard",
    w: 160,
    h: 80,
    view: v(2.3, 0.5, { pitch: 0.25 }),
    lib: "",
    map: `
   float x=p.x;vec3 g=vec3(1.,.72,.12),k=vec3(.13,.08,.09);vec3 c=mix(g,k,step(.5,fract(x*2.3+.1))*step(x,.35));
   U(tap(p,vec3(-.6,0,0),vec3(.35,0,0),.2,.3),c,.9);U(tap(p,vec3(.35,0,0),vec3(1.05,0,0),.3,.01),mix(vec3(.95,.9,.85),vec3(.35,.3,.36),smoothstep(.4,1.,x)),1.6);U(ring((p-vec3(.36,0,0)).zyx,.29,.05),vec3(.85,.42,.1),.9);
   for(float s=-1.;s<2.;s+=2.){vec3 u=p-vec3(-.75,s*.2,0);u.xy*=R(-s*.5);U(ell(u,vec3(.32,.1,.03)),vec3(.8,.95,1.05),1.4);}`,
  },
  {
    name: "glacon",
    w: 90,
    h: 170,
    view: v(1.15, 0.5, { pitch: 0.05 }),
    lib: "",
    map: `
   vec3 c=mix(vec3(.9,1.05,1.15),vec3(.3,.7,.95),smoothstep(-.95,.6,p.y));float n=.05*noise(p*6.);c+=.25*smoothstep(.06,0.,abs(noise(p*vec3(4,2,4))-.5));
   U(tap(p,vec3(0,.62,0),vec3(.03,-1.,0),.32,.01)+n,c,2.4);U(tap(p,vec3(-.24,.68,.05),vec3(-.3,-.1,.05),.17,.01)+n,c,2.2);U(tap(p,vec3(.25,.68,.05),vec3(.3,.05,.05),.16,.01)+n,c,2.2);U(ell(p-vec3(0,.82,0),vec3(.45,.17,.36))+n,vec3(.97,1.,1.12),.5);`,
  },
  {
    name: "boule",
    w: 160,
    h: 160,
    view: v(2.3, 0.5),
    lib: "",
    map: `
   float n=fbm(p*2.7);vec3 c=mix(vec3(.72,.86,1.02),vec3(1.02,1.05,1.12),smoothstep(.3,.62,n));U(length(p)-1.+.13*n,c,.4);
   for(int i=0;i<5;i++){float f=float(i)*1.9;vec3 u=normalize(vec3(cos(f),sin(f*1.3)*.8,.6+.3*sin(f)))*.93;U(ell(p-u,vec3(.13,.1,.12)),vec3(.35,.3,.36),.3);}`,
  },
  // Ronces : même dessin dans tous les mondes, les pointes rouges signalent le danger.
  {
    name: "ronces",
    w: 400,
    h: 180,
    view: {
      width: 4.4,
      cx: 0.5,
      ground: 0.06,
      pitch: 0.1,
      step: 0.6,
      soft: 0.3,
      shadow: 0.55,
    },
    lib: "",
    map: `
   vec3 st=mix(vec3(.12,.04,.15),vec3(.4,.15,.36),noise(p*6.));
   #define ARC(X,Z,R) S(ring(p-vec3(X,0.,Z),R,.15),st,.05);
   ARC(-1.15,0.,.62) ARC(0.,-.1,.78) ARC(1.15,0.,.62) ARC(-.58,.32,.4) ARC(.6,.32,.4)
   #define PIC(X,Z,R,A,H) {vec3 n=vec3(sin(A),cos(A),.0),b=vec3(X,0.,Z)+n*R,e=b+n*(H)+vec3(0.,0.,.1);float k=clamp(dot(p-b,e-b)/dot(e-b,e-b),0.,1.); float d=tap(p,b,e,.2,.012);vec3 c=mix(st,mix(vec3(1.,.12,.1),vec3(1.,.75,.35),smoothstep(.72,1.,k)),smoothstep(.12,.42,k));if(d<D){D=d;C=c;G=1.2;E=.4*smoothstep(.3,1.,k);}}
   PIC(0.,-.1,.78,.02,.95) PIC(0.,-.1,.78,-.62,.8) PIC(0.,-.1,.78,.66,.8)
   PIC(-1.15,0.,.62,-.95,.62) PIC(-1.15,0.,.62,-.2,.85) PIC(1.15,0.,.62,.95,.62) PIC(1.15,0.,.62,.22,.85)
   PIC(-.58,.32,.4,.1,.7) PIC(.6,.32,.4,-.08,.7)
   U(ell(p-vec3(0,-.05,0),vec3(1.95,.2+.05*noise(p*5.),.5)),st*.8,.2);`,
  },
];
