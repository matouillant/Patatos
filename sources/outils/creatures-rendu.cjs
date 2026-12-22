// Rend les ennemis de creatures.mjs en images. Usage : node outils/creatures-rendu.cjs <dossier> [images par cycle] [taille] [filtre]
const { chromium } = require("playwright"),
  fs = require("fs"),
  path = require("path");
const [, , out, N = 8, SIZE = 160, filter = ""] = process.argv;
const frag = (
  body,
) => `precision highp float;uniform vec2 res;uniform float a;uniform vec2 jit;
float D,G,E;vec3 C;mat2 R(float t){float c=cos(t),s=sin(t);return mat2(c,-s,s,c);}
float ell(vec3 p,vec3 r){float k=length(p/r);return k*(k-1.)/max(length(p/(r*r)),1e-4);}
float cap(vec3 p,vec3 b,vec3 c,float r){vec3 q=p-b,d=c-b;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.))-r;}
float tap(vec3 p,vec3 b,vec3 c,float r,float s){vec3 q=p-b,d=c-b;float h=clamp(dot(q,d)/dot(d,d),0.,1.);return (length(q-d*h)-mix(r,s,h))*.9;}
float box(vec3 p,vec3 b){vec3 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-.01;}
float tor(vec3 p,vec2 t){return length(vec2(length(p.xz)-t.x,p.y))-t.y;}
float gem(vec3 p,float r,float h,float t){p.xy*=R(t);p.y-=h*.25;vec3 q=abs(p);return max(max(q.x*.866+q.z*.5,q.z)-r*(1.-smoothstep(0.,h,p.y)*.8),q.y-h)*.75;}
float smin(float x,float y,float k){float h=clamp(.5+.5*(y-x)/k,0.,1.);return mix(y,x,h)-k*h*(1.-h);}
void U(float d,vec3 c,float g){if(d<D){D=d;C=c;G=g;E=0.;}}
void L(float d,vec3 c,float e){if(d<D){D=d;C=c;G=.6;E=e;}}
void S(float d,vec3 c,float k){float h=clamp(.5+.5*(D-d)/k,0.,1.);if(D>50.){D=d;C=c;}else{D=mix(D,d,h)-k*h*(1.-h);C=mix(C,c,smoothstep(.2,.8,h));}G=.35;if(h>.5)E=0.;}
void eye(vec3 p,vec3 e,float r,float s){vec3 q=p-e;U(length(q)-r,vec3(1.),1.6);vec3 n=normalize(vec3(-1.,-.08,.28));float m=dot(normalize(q),n);if(D>=length(q)-r-1e-4){if(m>.8)C=vec3(.05,.04,.08);if(length(normalize(q)-normalize(vec3(-.85,.42,.5)))<.2)C=vec3(1.);}
 vec3 b=e+vec3(-r*.55,r*1.02,0);U(cap(p,b+vec3(-r*.35,-r*.22,-s*r*.75),b+vec3(r*.1,r*.24,s*r*.75),r*.2),vec3(.13,.08,.12),.2);}
void mouth(vec3 p,vec3 m,float w){vec3 q=p-m;q.y+=q.z*q.z*1.6/max(w,.01)*.35;U(ell(q,vec3(.035,w*.35,w)),vec3(.3,.05,.09),.3);}
float map(vec3 p){D=99.;C=vec3(1.);G=.3;E=0.;${body}
 return D;}
float n3(vec3 p){return fract(sin(dot(floor(p),vec3(12.9,78.2,37.7)))*43758.5);}
void main(){vec2 u=(gl_FragCoord.xy+jit)/res;vec2 s=(u-.5)*2.3;float yaw=.7,pit=.17;
 vec3 f=normalize(vec3(sin(yaw)*cos(pit),-sin(pit),-cos(yaw)*cos(pit))),r=normalize(cross(f,vec3(0,1,0))),up=cross(r,f);
 vec3 ro=vec3(0,.8,0)-f*4.+r*s.x+up*s.y;float t=1.5;bool hit=false;
 for(int i=0;i<110;i++){float d=map(ro+f*t);if(d<.0015){hit=true;break;}t+=d*.75;if(t>7.)break;}
 if(!hit){gl_FragColor=vec4(0);return;}
 vec3 p=ro+f*t;map(p);vec3 c=C;float g=G,e=E;vec2 h=vec2(.003,0);
 vec3 n=normalize(vec3(map(p+h.xyy)-map(p-h.xyy),map(p+h.yxy)-map(p-h.yxy),map(p+h.yyx)-map(p-h.yyx)));
 n=normalize(n+.05*(vec3(n3(p*70.),n3(p*70.+9.),n3(p*70.+21.))-.5));
 float ao=1.;for(float i=1.;i<5.;i++)ao-=(.07*i-map(p+n*.07*i))*.55/i;ao=clamp(ao,.25,1.);
 vec3 l=normalize(vec3(-.45,.85,.55));float sh=1.,q=.05;for(int i=0;i<18;i++){float d=map(p+n*.01+l*q);sh=min(sh,9.*d/q);q+=clamp(d,.03,.14);}sh=clamp(sh,0.,1.);sh=mix(.35,1.,sh);
 float df=max(dot(n,l),0.),wr=.5+.5*dot(n,l),rim=pow(1.-max(dot(n,-f),0.),3.);
 vec3 col=c*(df*sh*vec3(1.2,1.12,1.)*.85+(.5+.5*n.y)*vec3(.5,.6,.72)*.85*ao+wr*.12*vec3(1.,.8,.7));
 col+=g*.35*pow(max(dot(n,normalize(l-f)),0.),38.)*sh+rim*.28*vec3(1.,.95,.85)*ao;col=mix(col,c*1.25+rim*.3,e);
 col=pow(clamp(col,0.,1.),vec3(.92));gl_FragColor=vec4(col,1.);}`;
(async () => {
  const { creatures } = await import("./creatures.mjs");
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({
    args: [
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
    ],
  });
  const page = await b.newPage();
  page.on(
    "console",
    (m) => /ERROR/.test(m.text()) && console.log(m.text().slice(0, 600)),
  );
  for (const [name, body] of creatures) {
    if (filter && !filter.split(",").includes(name)) continue;
    const url = await page.evaluate(
      ({ src, N, SIZE }) => {
        const mk = (w, h) =>
          Object.assign(document.createElement("canvas"), {
            width: w,
            height: h,
          });
        const c = mk(SIZE * 2, SIZE * 2),
          gl = c.getContext("webgl", {
            antialias: false,
            preserveDrawingBuffer: true,
            premultipliedAlpha: false,
          });
        const sh = (t, s) => {
          const o = gl.createShader(t);
          gl.shaderSource(o, s);
          gl.compileShader(o);
          if (!gl.getShaderParameter(o, gl.COMPILE_STATUS))
            console.log(gl.getShaderInfoLog(o));
          return o;
        };
        const P = gl.createProgram();
        gl.attachShader(
          P,
          sh(
            gl.VERTEX_SHADER,
            "attribute vec2 p;void main(){gl_Position=vec4(p,0,1);}",
          ),
        );
        gl.attachShader(P, sh(gl.FRAGMENT_SHADER, src));
        gl.linkProgram(P);
        gl.useProgram(P);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(
          gl.ARRAY_BUFFER,
          new Float32Array([-1, -1, 3, -1, -1, 3]),
          gl.STATIC_DRAW,
        );
        gl.enableVertexAttribArray(0);
        gl.bindAttribLocation(P, 0, "p");
        gl.vertexAttribPointer(
          gl.getAttribLocation(P, "p"),
          2,
          gl.FLOAT,
          false,
          0,
          0,
        );
        const strip = mk(SIZE * N, SIZE),
          x = strip.getContext("2d");
        x.imageSmoothingQuality = "high";
        gl.uniform2f(gl.getUniformLocation(P, "res"), SIZE * 2, SIZE * 2);
        for (let i = 0; i < N; i++) {
          gl.uniform1f(gl.getUniformLocation(P, "a"), (i / N) * Math.PI * 2);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          x.drawImage(c, i * SIZE, 0, SIZE, SIZE);
        }
        return strip.toDataURL("image/png");
      },
      { src: frag(body), N: +N, SIZE: +SIZE },
    );
    fs.writeFileSync(
      path.join(out, name + ".png"),
      Buffer.from(url.split(",")[1], "base64"),
    );
  }
  await b.close();
})();
