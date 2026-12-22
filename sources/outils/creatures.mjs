// Modèles 3D des ennemis, décrits en GLSL (champs de distance).
// Repère : y vers le haut, sol à 0, regard vers -x. a = phase du cycle, 0 à 2π.
// U = pose un volume, S = le fond dans le précédent, L = matière lumineuse.
export const creatures = [
  // ---- La clairière
  [
    "escargot",
    `
    float w=sin(a)*.06; vec3 o=vec3(1.,.55,.16);
    S(cap(p,vec3(-.62-w,.17,0),vec3(.72+w,.1,0),.17+.03*sin(p.x*7.+a)),o,.05);
    vec3 h=vec3(-.62-w,.62+.03*sin(a+1.),0);
    S(cap(p,vec3(-.55-w,.2,0),h,.2),o,.12); S(ell(p-h-vec3(-.04,.06,0),vec3(.27,.25,.27)),o,.08);
    for(float s=-1.;s<2.;s+=2.){vec3 e=h+vec3(-.08+.03*sin(a+s),.52,s*.17);U(cap(p,h+vec3(0,.15,s*.1),e,.045),o,.3);eye(p,e,.12,s);}
    mouth(p,h+vec3(-.27,.02,0),.09);
    vec3 q=p-vec3(.2,.68+.025*sin(a-.8),0); q.xy*=R(.06*sin(a-.8));
    float r=length(q.xy),sp=fract(atan(q.y,q.x)/6.2832+r*3.1);
    vec3 c=mix(vec3(.86,.09,.08),vec3(1.,.72,.15),smoothstep(.1,.16,sp)*smoothstep(.46,.4,sp)*step(r,.52));
    U(ell(q,vec3(.58,.58,.42))-.012*smoothstep(.1,.16,sp)*smoothstep(.46,.4,sp),c,.9);`,
  ],
  [
    "coccinelle",
    `
    vec3 k=vec3(.09,.08,.11); float b=.03*abs(sin(a));
    for(float i=0.;i<3.;i++)for(float s=-1.;s<2.;s+=2.){float f=a+i*2.1+s*1.57;vec3 g=vec3(-.35+i*.36+.14*sin(f),max(0.,.12*cos(f))+.05,s*.52);
      U(cap(p,vec3(-.3+i*.33,.35,s*.3),g,.06),k,.3);U(ell(p-g,vec3(.11,.06,.09)),k,.3);}
    vec3 q=p-vec3(.1,.38+b,0);
    float d=max(ell(q,vec3(.68,.62,.6)),-q.y-.06);
    vec3 c=vec3(.93,.1,.07); if(abs(q.z)<.022&&q.x>-.42)c=k;
    vec3 t=vec3(q.x,q.y,abs(q.z)); if(length(t-vec3(-.2,.45,.33))<.13||length(t-vec3(.22,.5,.25))<.14||length(t-vec3(.05,.2,.56))<.13||length(t-vec3(.48,.22,.36))<.12||length(t-vec3(-.4,.17,.45))<.09)c=k;
    U(d,c,1.); U(ell(q-vec3(0,-.05,0),vec3(.6,.13,.52)),k,.2);
    vec3 h=vec3(-.6,.45+b,0); U(ell(p-h,vec3(.28,.28,.32)),k,.6);
    for(float s=-1.;s<2.;s+=2.){vec3 e=h+vec3(-.17,.38+.03*sin(a*2.+s),s*.2);U(cap(p,h+vec3(-.03,.2,s*.1),e,.028),k,.3);U(length(p-e)-.065,vec3(1.,.72,.15),.8);eye(p,h+vec3(-.17,.1,s*.15),.13,s);}`,
  ],
  // ---- Les îles mouvantes
  [
    "crabe",
    `
    vec3 o=vec3(1.,.36,.17),l=vec3(1.,.72,.45); float b=.04*abs(sin(a));p*=1.12;p.x-=.12;
    for(float i=0.;i<3.;i++)for(float s=-1.;s<2.;s+=2.){float f=a+i*2.1+s*1.57;vec3 m=vec3(-.2+i*.34,.5,s*.72),g=vec3(-.32+i*.42+.1*sin(f),.04+max(0.,.13*cos(f)),s*.86);
      U(cap(p,vec3(-.15+i*.24,.38+b,s*.35),m,.065),o,.5);U(tap(p,m,g,.065,.03),o,.5);}
    vec3 q=p-vec3(.05,.45+b,0); vec3 c=mix(l,o,smoothstep(-.12,.02,q.y));
    if(length(vec2(q.x-.1,q.z-.2))<.09||length(vec2(q.x-.3,q.z+.1))<.11||length(vec2(q.x+.15,q.z+.15))<.07)if(q.y>.1)c=l;
    U(ell(q,vec3(.62,.36,.56)),c,.8);
    for(float s=-1.;s<2.;s+=2.){float r=.16*sin(a+s*1.2);vec3 h=vec3(-.78,.72+r+b,s*.6);
      U(cap(p,vec3(-.35,.42+b,s*.4),vec3(-.62,.4+b,s*.66),.09),o,.5);U(cap(p,vec3(-.62,.4+b,s*.66),h,.09),o,.5);
      vec3 z=p-h;float cl=ell(z,vec3(.25,.29,.17));cl=max(cl,-ell(z-vec3(-.12,.21,0),vec3(.1+.03*sin(a*2.+s),.24,.3)));U(cl,o,.8);
      vec3 e=vec3(-.32,.98+b+.03*sin(a+s),s*.2);U(cap(p,vec3(-.28,.62+b,s*.17),e,.05),o,.4);eye(p,e,.14,s);}
    mouth(p,vec3(-.53,.45+b,0),.12);`,
  ],
  [
    "abeille",
    `
    vec3 y=vec3(1.,.74,.08),k=vec3(.1,.07,.08); float b=.05*sin(a); p.y-=.18+b;
    vec3 q=p-vec3(.18,.5,0);q.xy*=R(-.18); vec3 c=mix(y,k,smoothstep(.02,-.02,abs(fract(q.x*2.6+.2)-.5)-.2)*step(-.32,q.x));
    U(ell(q,vec3(.6,.39,.39)),c,.8); U(tap(q,vec3(.52,0,0),vec3(.82,.02,0),.09,.01),k,.7);
    U(ell(p-vec3(-.3,.66,0),vec3(.2,.27,.29)),vec3(1.,.95,.82),.1);
    vec3 h=vec3(-.52,.72,0);U(ell(p-h,vec3(.33,.32,.33)),y,.7);
    for(float s=-1.;s<2.;s+=2.){vec3 e=h+vec3(-.25,.5+.03*sin(a+s),s*.17);U(cap(p,h+vec3(-.03,.26,s*.1),e,.025),k,.4);U(length(p-e)-.06,k,.8);
      eye(p,h+vec3(-.2,.08,s*.16),.13,s);
      vec3 z=p-vec3(.1,.85,s*.12);z.yz*=R(s*(.35+.75*sin(a*2.)));z.xy*=R(-.35);L(ell(z-vec3(.12,.42,0),vec3(.25,.44,.03)),vec3(.66,.86,.98),.6);
      for(float i=0.;i<2.;i++)U(cap(p,vec3(-.1+i*.28,.2,s*.18),vec3(-.16+i*.3+.05*sin(a+i),.02,s*.22),.045),k,.4);}
    mouth(p,h+vec3(-.31,-.1,0),.09);`,
  ],
  [
    "grenouille",
    `
    vec3 g=vec3(.32,.76,.22),l=vec3(.93,.96,.62); float j=max(0.,sin(a)),c0=max(0.,-sin(a)); float b=.12*j-.08*c0;
    for(float s=-1.;s<2.;s+=2.){vec3 k=vec3(.22+.2*j,.42+b+.05*c0,s*.55),f=vec3(.35+.4*j,.04,s*.6);
      U(cap(p,vec3(.35,.32+b,s*.3),k,.17),g,.7);U(cap(p,k,f,.09),g,.6);U(ell(p-f-vec3(-.12,.01,0),vec3(.24,.055,.15)),g,.6);
      vec3 m=vec3(-.42-.12*j,.05+.1*j,s*.36);U(cap(p,vec3(-.28,.36+b,s*.3),m,.075),g,.6);U(ell(p-m,vec3(.14,.05,.12)),g,.6);}
    vec3 q=p-vec3(0,.48+b,0);q.xy*=R(.18+.2*j); S(ell(q,vec3(.6,.42,.46)),mix(l,g,smoothstep(-.16,-.02,q.y+q.x*.25)),.06);
    vec3 h=vec3(-.4,.72+b,0);S(ell(p-h,vec3(.4,.3,.44)),mix(l,g,smoothstep(-.12,-.05,p.y-h.y)),.1);
    if(abs(D)<.02&&abs(p.y-h.y+.07-.12*p.z*p.z)<.022&&p.x<h.x)C=vec3(.25,.07,.09);
    for(float s=-1.;s<2.;s+=2.){vec3 e=h+vec3(-.06,.29,s*.24);S(length(p-e)-.18,g,.06);eye(p,e+vec3(-.08,.03,s*.02),.15,s);}
    if(D<.02&&(length(q-vec3(.2,.38,.15))<.12||length(q-vec3(.42,.2,.2))<.1||length(q-vec3(0,.4,-.1))<.1))C=vec3(.17,.5,.12);`,
  ],
  // ---- La mine oubliée
  [
    "scarabee",
    `
    vec3 k=vec3(.13,.1,.24),t=vec3(.08,.55,.6),v=vec3(.78,.32,1.); float b=.03*abs(sin(a));
    for(float i=0.;i<3.;i++)for(float s=-1.;s<2.;s+=2.){float f=a+i*2.1+s*1.57;vec3 m=vec3(-.35+i*.36,.42,s*.62),g=vec3(-.42+i*.42+.12*sin(f),.04+max(0.,.12*cos(f)),s*.7);
      U(cap(p,vec3(-.25+i*.3,.33+b,s*.3),m,.06),k,.5);U(tap(p,m,g,.06,.03),k,.5);}
    vec3 q=p-vec3(.14,.4+b,0);U(max(ell(q,vec3(.66,.56,.54)),-q.y-.08)+.012*smoothstep(.03,.0,abs(q.z)),mix(t,vec3(.1,.3,.62),smoothstep(-.4,.6,q.x)),1.6);
    U(ell(q-vec3(0,-.06,0),vec3(.6,.13,.48)),k,.3);
    L(gem(q-vec3(-.02,.5,.12),.13,.34,-.2),v,.45);L(gem(q-vec3(.27,.42,-.05),.12,.3,.35),v,.45);L(gem(q-vec3(.24,.38,.3),.09,.22,.3),v,.45);
    vec3 h=vec3(-.6,.42+b,0);U(ell(p-h,vec3(.27,.27,.32)),k,1.);
    U(tap(p,h+vec3(-.12,.2,0),h+vec3(-.32,.52,0),.09,.03),t,1.4);U(tap(p,h+vec3(-.32,.52,0),h+vec3(-.24,.72,0),.045,.01),t,1.4);
    for(float s=-1.;s<2.;s+=2.){eye(p,h+vec3(-.17,.08,s*.17),.12,s);U(tap(p,h+vec3(-.2,-.12,s*.13),h+vec3(-.42,-.14,s*(.05+.03*sin(a))),.05,.015),t,1.);}`,
  ],
  [
    "chauvesouris",
    `
    vec3 v=vec3(.42,.2,.62),l=vec3(.85,.45,.75),d=vec3(.25,.11,.4); float f=sin(a); p.y-=.3-.07*f;
    S(ell(p-vec3(0,.48,0),vec3(.36,.4,.36)),v,.05); if(p.x<-.1&&length(p.yz-vec2(.4,0.))<.22)C=mix(C,vec3(.75,.55,.88),.8);
    for(float s=-1.;s<2.;s+=2.){
      U(tap(p,vec3(0,.78,s*.2),vec3(.04,1.18,s*.32),.15,.02),v,.4);U(tap(p,vec3(-.08,.82,s*.21),vec3(-.05,1.08,s*.29),.09,.01),l,.3);
      eye(p,vec3(-.29,.6,s*.15),.13,s);U(tap(p,vec3(-.33,.36,s*.08),vec3(-.35,.25,s*.08),.035,.006),vec3(1.),.8);
      U(cap(p,vec3(0,.12,s*.12),vec3(-.03,.02,s*.13),.04),d,.3);
      vec3 z=p-vec3(.05,.55,s*.28);z.z*=s;z.yz*=R(.75*f-.1);
      float sc=.3+.07*abs(sin(z.z*7.5));float w=max(ell(z-vec3(.06,0,.48),vec3(.42,.035,.58)),z.x-sc);L(w*.8,mix(v,l,.45),.35);
      U(cap(z,vec3(-.02,.0,0),vec3(-.26,.03,.45),.04),d,.4);U(cap(z,vec3(-.26,.03,.45),vec3(-.02,.0,1.),.03),d,.4);}
    mouth(p,vec3(-.35,.4,0),.1);`,
  ],
  [
    "rat",
    `
    vec3 g=vec3(.5,.43,.46),r=vec3(1.,.6,.62),c=vec3(1.,.72,.1); float b=.04*abs(sin(a));
    for(float s=-1.;s<2.;s+=2.){vec3 f=vec3(.25+.2*sin(a+s*1.57),.05+max(0.,.12*cos(a+s*1.57)),s*.28);U(cap(p,vec3(.25,.3+b,s*.25),f,.09),g,.3);U(ell(p-f-vec3(-.08,0,0),vec3(.17,.06,.09)),r,.4);
      vec3 m=vec3(-.38-.12*sin(a+s*1.57),.05+max(0.,-.12*cos(a+s*1.57)),s*.22);U(cap(p,vec3(-.28,.32+b,s*.2),m,.065),g,.3);U(ell(p-m,vec3(.11,.05,.08)),r,.4);}
    S(ell(p-vec3(.17,.42+b,0),vec3(.52,.38,.38)),g,.05);
    vec3 h=vec3(-.42,.62+b,0);S(ell(p-h,vec3(.33,.3,.31)),g,.1);S(tap(p,h+vec3(-.15,-.06,0),h+vec3(-.45,-.1,0),.17,.07),g,.08);U(length(p-h-vec3(-.53,-.07,0))-.085,r,1.);
    U(box(p-h-vec3(-.4,-.23,0),vec3(.025,.07,.055)),vec3(1.),.6);
    for(float s=-1.;s<2.;s+=2.){vec3 z=p-h-vec3(.1,.2,s*.31);U(ell(z,vec3(.06,.2,.19)),g,.3);U(ell(z-vec3(-.035,0,0),vec3(.045,.14,.13)),r,.3);eye(p,h+vec3(-.22,.1,s*.14),.11,s);}
    vec3 z=p-h-vec3(.03,.2,0);z.xy*=R(-.12);U(max(ell(z,vec3(.3,.27,.3)),-z.y),c,1.2);U(ell(z,vec3(.42,.035,.36)),c,1.);U(cap(z,vec3(-.24,.16,0),vec3(-.32,.17,0),.085),vec3(.35),1.);L(length(z-vec3(-.36,.17,0))-.075,vec3(1.,.95,.6),1.);
    vec3 t=p-vec3(.66,.3+b,0);for(float i=0.;i<4.;i++){float x=i*.14;U(cap(t,vec3(x,.25*sin(x*4.+a)*x,.0),vec3(x+.14,.25*sin(x*4.+.56+a)*(x+.14)+.02,0),.05-.009*i),r,.4);}`,
  ],
  // ---- Les cimes gelées
  [
    "pingouin",
    `
    vec3 n=vec3(.13,.19,.4),w=vec3(.97,.98,1.),o=vec3(1.,.58,.08); float r=.13*sin(a);p.zy*=R(r);p.xy*=R(.05*sin(a*2.));
    for(float s=-1.;s<2.;s+=2.){float l=max(0.,.14*sin(a*1.+(s>0.?0.:3.14)));U(ell(p-vec3(-.12,.05+l,s*.2),vec3(.23,.06,.15)),o,.5);
      vec3 z=p-vec3(.02,.72,s*.4);z.yz*=R(s*(-.45-.3*sin(a+s)));U(ell(z-vec3(0,-.2,0),vec3(.14,.3,.05)),n,.6);}
    vec3 q=p-vec3(0,.55,0);float f=length(vec2(q.z,(q.y+.05)*.8));U(ell(q,vec3(.42,.52,.42)),q.x<-.1&&f<.31?w:n,.7);
    vec3 h=vec3(-.03,1.05,0);vec3 z=p-h;bool m=z.x<-.1&&min(length(z.yz-vec2(.0,.13)),length(z.yz-vec2(.0,-.13)))<.17;S(ell(z,vec3(.34,.32,.35)),m?w:n,.05);if(m&&D<.02)C=w;
    U(tap(p,h+vec3(-.3,-.05,0),h+vec3(-.52,-.09,0),.095,.02),o,.8);
    U(tor(p-vec3(-.01,.83,0),vec2(.33,.075)),vec3(.92,.16,.2),.1);U(cap(p,vec3(-.3,.8,.18),vec3(-.4,.5+.03*sin(a),.24),.075),vec3(.92,.16,.2),.1);
    for(float s=-1.;s<2.;s+=2.)eye(p,h+vec3(-.27,.08,s*.13),.095,s);`,
  ],
  [
    "lievre",
    `
    vec3 w=vec3(.94,.97,1.),i=vec3(.62,.8,1.),r=vec3(1.,.62,.7);float j=max(0.,sin(a)),c0=max(0.,-sin(a));float b=.12*j-.07*c0;
    for(float s=-1.;s<2.;s+=2.){vec3 f=vec3(.28+.35*j,.06,s*.27);S(ell(p-vec3(.25,.28+b,s*.24),vec3(.26,.24,.15)),w,.05);U(cap(p,vec3(.3,.2+b,s*.26),f,.09),w,.2);U(ell(p-f-vec3(-.14,0,0),vec3(.27,.075,.11)),w,.2);
      U(cap(p,vec3(-.24,.35+b,s*.16),vec3(-.36-.18*j,.07+.14*j,s*.17),.08),w,.2);}
    S(ell(p-vec3(.1,.42+b,0),vec3(.47,.36,.35)),w,.08);U(length(p-vec3(.58,.45+b,0))-.15,i,.1);
    vec3 h=vec3(-.35,.72+b,0);S(ell(p-h,vec3(.32,.3,.31)),w,.06);S(ell(p-h-vec3(-.22,-.1,0),vec3(.17,.13,.2)),w,.05);U(ell(p-h-vec3(-.38,-.04,0),vec3(.05,.045,.06)),r,.8);
    for(float s=-1.;s<2.;s+=2.){vec3 z=p-h-vec3(.06,.22,s*.13);z.xy*=R(-.25-.55*j+.25*c0);z.yz*=R(s*.12);U(ell(z-vec3(0,.36,0),vec3(.075,.4,.12)),mix(w,i,smoothstep(.35,.7,z.y)),.2);U(ell(z-vec3(-.045,.35,0),vec3(.05,.3,.075)),r,.2);eye(p,h+vec3(-.23,.08,s*.15),.1,s);}
    U(tor(p-vec3(-.17,.54+b,0),vec2(.24,.07)),vec3(.2,.5,.95),.1);`,
  ],
  [
    "herisson",
    `
    vec3 f=vec3(.93,.84,.76),i=vec3(.45,.85,1.);float b=.03*abs(sin(a));
    for(float s=-1.;s<2.;s+=2.)for(float k=0.;k<2.;k++){float t=a+k*3.14+s*1.57;U(cap(p,vec3(-.25+k*.5,.25,s*.24),vec3(-.27+k*.5+.12*sin(t),.05+max(0.,.1*cos(t)),s*.26),.085),f,.3);}
    S(ell(p-vec3(-.1,.36+b,0),vec3(.56,.31,.38)),f,.05);S(tap(p,vec3(-.45,.38+b,0),vec3(-.78,.34+b,0),.24,.08),f,.08);U(length(p-vec3(-.87,.36+b,0))-.075,vec3(.15,.13,.2),1.);
    S(ell(p-vec3(.12,.43+b,0),vec3(.5,.37,.41)),vec3(.25,.52,.86),.03);
    for(float n=0.;n<19.;n++){float y=n<1.?1.:n<7.?.72:.3,t=n*2.4;vec3 d=normalize(vec3(cos(t)*sqrt(1.-y*y)+.25,y,sin(t)*sqrt(1.-y*y)));vec3 o=vec3(.12,.43+b,0)+d*vec3(.42,.32,.34);if(d.x>-.55)U(tap(p,o,o+d*(.4+.03*sin(a+n)),.12,.012),mix(vec3(.4,.76,1.),vec3(.93,1.,1.),clamp(dot(p-o,d)*2.4,0.,1.)),2.);}
    for(float s=-1.;s<2.;s+=2.){eye(p,vec3(-.55,.52+b,s*.15),.105,s);U(ell(p-vec3(-.33,.67+b,s*.24),vec3(.06,.1,.1)),f,.3);}`,
  ],
  // ---- Le volcan écarlate
  [
    "slime",
    `
    float q0=.13*sin(a);vec3 s0=vec3(1.+q0*.8,1.-q0,1.+q0*.8);p/=s0;float hot=.5+.5*sin(p.x*6.+p.y*7.+sin(p.z*6.)*1.5);
    vec3 c=mix(vec3(.93,.16,.03),vec3(1.,.63,.08),smoothstep(.7,.1,p.y));
    L(smin(max(ell(p-vec3(0,.38,0),vec3(.6,.56,.54)),-p.y),max(ell(p-vec3(0,.05,0),vec3(.8,.15,.68)),-p.y),.16)-.012*hot,c,.28);
    S(tap(p,vec3(.02,.85,0),vec3(.12+.06*sin(a+1.),1.2,0),.17,.02),vec3(1.,.4,.05),.1);
    U(max(ell(p-vec3(.08,.52,0),vec3(.575,.5,.545)),.7+.07*sin(p.x*13.)+.06*cos(p.z*15.)-p.y+.12*step(p.x,-.25)),vec3(.24,.1,.12),.3);
    for(float s=-1.;s<2.;s+=2.)eye(p,vec3(-.46,.55,s*.21),.15,s);mouth(p,vec3(-.6,.3,0),.15);`,
  ],
  [
    "braise",
    `
    vec3 o=vec3(1.,.38,.05),y=vec3(1.,.8,.2),r=vec3(.85,.1,.05);float f=sin(a);p.y-=.25-.06*f;
    S(ell(p-vec3(.05,.46,0),vec3(.42,.34,.33)),mix(y,o,smoothstep(.25,.5,p.y)),.04);vec3 h=vec3(-.34,.72,0);S(ell(p-h,vec3(.27,.27,.27)),o,.07);
    U(tap(p,h+vec3(-.2,-.02,0),h+vec3(-.47,-.1,0),.11,.015),vec3(1.,.86,.3),1.);
    for(float i=0.;i<3.;i++){float t=.05*sin(a+i*2.);L(tap(p,h+vec3(.02+i*.09,.18-i*.03,0),h+vec3(.12+i*.17+t,.6-i*.14,0),.11,.01),mix(y,o,i*.45),.6);L(tap(p,vec3(.4,.46,(i-1.)*.1),vec3(.95-abs(i-1.)*.12,.5+.12*(i-1.)+t*2.,(i-1.)*.28),.13,.01),mix(o,y,.25+i*.2),.5);}
    for(float s=-1.;s<2.;s+=2.){eye(p,h+vec3(-.18,.07,s*.13),.11,s);vec3 z=p-vec3(.05,.58,s*.25);z.z*=s;z.yz*=R(.8*f);
      for(float i=0.;i<4.;i++)L(tap(z,vec3(-.1+i*.08,0,.02),vec3(-.12+i*.2,.0,.9-i*.16),.12,.02),mix(r,y,i*.28),.3);
      U(cap(p,vec3(.05,.18,s*.12),vec3(.12,.04,s*.12),.035),y,.3);}`,
  ],
  [
    "diablotin",
    `
    vec3 r=vec3(.86,.12,.13),d=vec3(.35,.05,.12),k=vec3(.98,.88,.7);float b=.05*abs(sin(a));
    for(float s=-1.;s<2.;s+=2.){float t=a+(s>0.?0.:3.14);vec3 f=vec3(.02-.24*sin(t),.05+max(0.,.14*cos(t)),s*.17);U(cap(p,vec3(.02,.35+b,s*.14),f,.085),r,.4);U(ell(p-f-vec3(-.06,0,0),vec3(.16,.06,.1)),d,.4);
      vec3 m=vec3(-.32+.2*sin(t),.5+b+.06*cos(t),s*.42);U(cap(p,vec3(0,.6+b,s*.24),m,.07),r,.4);U(length(p-m)-.1,r,.4);}
    S(ell(p-vec3(.02,.48+b,0),vec3(.28,.3,.28)),r,.05);if(p.x<-.12&&length(p.yz-vec2(.45+b,0.))<.17)C=vec3(1.,.6,.42);
    vec3 h=vec3(-.05,.95+b,0);S(ell(p-h,vec3(.36,.33,.36)),r,.04);
    for(float s=-1.;s<2.;s+=2.){U(tap(p,h+vec3(0,.22,s*.2),h+vec3(-.04,.45,s*.34),.1,.055),k,.8);U(tap(p,h+vec3(-.04,.45,s*.34),h+vec3(-.12,.62,s*.29),.055,.008),k,.8);U(tap(p,h+vec3(.04,.02,s*.3),h+vec3(.12,.14,s*.6),.09,.01),r,.4);eye(p,h+vec3(-.27,.06,s*.15),.125,s);U(tap(p,h+vec3(-.31,-.17,s*.09),h+vec3(-.34,-.08,s*.1),.03,.005),vec3(1.),.8);}
    mouth(p,h+vec3(-.32,-.15,0),.14);
    vec3 t1=vec3(.5,.35+b,0),t2=vec3(.72,.72+b+.07*sin(a),0);U(cap(p,vec3(.22,.36+b,0),t1,.05),r,.4);U(cap(p,t1,t2,.04),r,.4);U(tap(p,t2,t2+vec3(.05,.24,0),.13,.01),d,.5);`,
  ],
  [
    "tortue",
    `
    vec3 g=vec3(.98,.62,.25),k=vec3(.24,.13,.16),l=vec3(1.,.42,.05);float b=.025*abs(sin(a));
    for(float s=-1.;s<2.;s+=2.)for(float i=0.;i<2.;i++){float t=a+i*3.14+s*1.57;U(cap(p,vec3(-.28+i*.62,.26,s*.32),vec3(-.32+i*.66+.12*sin(t),.08+max(0.,.1*cos(t)),s*.38),.13),g,.4);}
    vec3 h=vec3(-.76,.45+b+.03*sin(a),0);U(cap(p,vec3(-.4,.32+b,0),h,.14),g,.4);S(ell(p-h-vec3(-.04,.06,0),vec3(.25,.23,.24)),g,.06);U(tap(p,vec3(.62,.24,0),vec3(.9,.2,.05*sin(a)),.09,.01),g,.4);
    for(float s=-1.;s<2.;s+=2.)eye(p,h+vec3(-.17,.14,s*.13),.1,s);mouth(p,h+vec3(-.28,-.02,0),.08);
    vec3 q=p-vec3(.1,.34+b,0);float cr=min(abs(sin(q.x*5.+1.2*sin(q.z*4.))),abs(sin(q.z*5.2+1.1*sin(q.x*4.+1.))));float m=smoothstep(.16,.06,cr);
    float d=max(ell(q,vec3(.62,.53,.54)),-q.y)+.03*m;if(m>.5)L(d,l,.9);else U(d,k,.4);U(tor(q,vec2(.53,.07)),k*1.5,.4);
    for(float n=0.;n<9.;n++){float y=n<1.?1.:n<5.?.78:.42,t=n*2.4+.4;vec3 e=normalize(vec3(cos(t)*sqrt(1.-y*y),y,sin(t)*sqrt(1.-y*y)));vec3 o=vec3(.1,.34+b,0)+e*vec3(.56,.47,.48);U(tap(p,o,o+e*.33,.12,.012),mix(k*1.6,vec3(1.,.5,.1),clamp(dot(p-o,e)*2.8-.1,0.,1.)),.7);}`,
  ],
];
