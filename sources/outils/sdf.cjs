// Petit moteur de rendu : dessine des volumes décrits en GLSL (champs de distance) dans Chromium.
const { chromium } = require("playwright");
const frag = (
  body,
  v,
) => `precision highp float;uniform vec2 res;uniform float q[24];
float D,G,E;vec3 C;mat2 R(float t){float c=cos(t),s=sin(t);return mat2(c,-s,s,c);}
float ell(vec3 p,vec3 r){float k=length(p/r);return k*(k-1.)/max(length(p/(r*r)),1e-4);}
float cap(vec3 p,vec3 b,vec3 c,float r){vec3 u=p-b,d=c-b;return length(u-d*clamp(dot(u,d)/dot(d,d),0.,1.))-r;}
float tap(vec3 p,vec3 b,vec3 c,float r,float s){vec3 u=p-b,d=c-b;float h=clamp(dot(u,d)/dot(d,d),0.,1.);return (length(u-d*h)-mix(r,s,h))*.9;}
float box(vec3 p,vec3 b,float r){vec3 u=abs(p)-b+r;return length(max(u,0.))+min(max(u.x,max(u.y,u.z)),0.)-r;}
float ring(vec3 p,float a,float b){return length(vec2(length(p.xy)-a,p.z))-b;}
float seg(vec2 p,vec2 a,vec2 b){vec2 u=p-a,d=b-a;return length(u-d*clamp(dot(u,d)/dot(d,d),0.,1.));}
float hash(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return noise(p)*.5+noise(p*2.1)*.27+noise(p*4.3)*.15+noise(p*8.7)*.08;}
void U(float d,vec3 c,float g){if(d<D){D=d;C=c;G=g;E=0.;}}
void L(float d,vec3 c,float e){if(d<D){D=d;C=c;G=.6;E=e;}}
void S(float d,vec3 c,float k){float h=clamp(.5+.5*(D-d)/k,0.,1.);if(D>50.){D=d;C=c;}else{D=mix(D,d,h)-k*h*(1.-h);C=mix(C,c,smoothstep(.2,.8,h));}G=.35;if(h>.5)E=0.;}
${body.lib || ""}
float map(vec3 p){D=99.;C=vec3(1.);G=.3;E=0.;${body.map}
 return D;}
void main(){vec2 u=gl_FragCoord.xy/res;vec2 s=vec2((u.x-${f(v.cx ?? 0.5)})*${f(v.width)},(u.y-${f(v.ground ?? 0)})*${f(v.width)}*res.y/res.x);
 float yaw=${f(v.yaw ?? 0)},pit=${f(v.pitch ?? 0.08)};
 vec3 fw=normalize(vec3(-sin(yaw)*cos(pit),-sin(pit),-cos(yaw)*cos(pit))),r=normalize(cross(fw,vec3(0,1,0))),up=cross(r,fw);
 vec3 ro=r*s.x+up*s.y-fw*9.;float t=${f(v.near ?? 5)};bool hit=false;
 for(int i=0;i<170;i++){float d=map(ro+fw*t);if(d<.0015){hit=true;break;}t+=d*${f(v.step ?? 0.7)};if(t>14.)break;}
 if(!hit){gl_FragColor=vec4(0);return;}
 vec3 p=ro+fw*t;map(p);vec3 c=C;float g=G,e=E;vec2 h=vec2(${f(v.eps ?? 0.004)},0);
 vec3 n=normalize(vec3(map(p+h.xyy)-map(p-h.xyy),map(p+h.yxy)-map(p-h.yxy),map(p+h.yyx)-map(p-h.yyx)));
 float ao=1.;for(float i=1.;i<5.;i++)ao-=(.09*i-map(p+n*.09*i))*.45/i;ao=clamp(ao,.25,1.);
 vec3 l=normalize(vec3(-.45,.8,.7));float sh=1.,k=.06;for(int i=0;i<20;i++){float d=map(p+n*.015+l*k);sh=min(sh,9.*d/k);k+=clamp(d,.04,.2);}sh=mix(${f(v.shadow ?? 0.45)},1.,clamp(sh,0.,1.));
 float df=max(dot(n,l),0.),wr=.5+.5*dot(n,l),rim=pow(1.-max(dot(n,-fw),0.),3.);
 float soft=${f(v.soft ?? 0)};
 vec3 col=c*(df*sh*vec3(1.16,1.08,.98)*mix(.78,.36,soft)+mix(.55+.45*n.y,.78+.16*n.y,soft)*mix(vec3(.56,.62,.7),vec3(.92,.86,.8),soft)*.78*mix(ao,1.,soft*.4)+wr*.16*vec3(1.,.82,.7));
 col+=g*.32*pow(max(dot(n,normalize(l-fw)),0.),40.)*sh+rim*.2*vec3(1.,.95,.86)*ao;col=mix(col,c*1.25+rim*.3,e);
 gl_FragColor=vec4(pow(clamp(col,0.,1.),vec3(.95)),1.);}`;
const f = (n) => {
  const s = String(n);
  return /[.e]/.test(s) ? s : s + ".";
};
// jobs : [{ body: { lib, map }, view, w, h, poses: [[24 nombres]] }] ; renvoie des listes de PNG.
async function render(jobs) {
  const b = await chromium.launch({
    args: [
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
    ],
  });
  const one = async (job) => {
    const page = await b.newPage();
    page.on("console", (m) => /ERROR/.test(m.text()) && console.log(m.text()));
    const urls = await page.evaluate(
      ({ src, w, h, poses }) => {
        const mk = (w, h) =>
          Object.assign(document.createElement("canvas"), {
            width: w,
            height: h,
          });
        const c = mk(w * 2, h * 2),
          gl = c.getContext("webgl", {
            antialias: false,
            preserveDrawingBuffer: true,
            premultipliedAlpha: false,
          });
        const P = gl.createProgram();
        for (const [t, s] of [
          [
            gl.VERTEX_SHADER,
            "attribute vec2 p;void main(){gl_Position=vec4(p,0,1);}",
          ],
          [gl.FRAGMENT_SHADER, src],
        ]) {
          const o = gl.createShader(t);
          gl.shaderSource(o, s);
          gl.compileShader(o);
          if (!gl.getShaderParameter(o, gl.COMPILE_STATUS))
            console.log("ERROR " + gl.getShaderInfoLog(o));
          gl.attachShader(P, o);
        }
        gl.linkProgram(P);
        gl.useProgram(P);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(
          gl.ARRAY_BUFFER,
          new Float32Array([-1, -1, 3, -1, -1, 3]),
          gl.STATIC_DRAW,
        );
        const at = gl.getAttribLocation(P, "p");
        gl.enableVertexAttribArray(at);
        gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
        gl.viewport(0, 0, w * 2, h * 2);
        gl.uniform2f(gl.getUniformLocation(P, "res"), w * 2, h * 2);
        return poses.map((q) => {
          gl.uniform1fv(
            gl.getUniformLocation(P, "q"),
            new Float32Array(24).map((_, i) => q[i] || 0),
          );
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          const o = mk(w, h),
            x = o.getContext("2d");
          x.imageSmoothingQuality = "high";
          x.drawImage(c, 0, 0, w, h);
          return o.toDataURL("image/png");
        });
      },
      { src: frag(job.body, job.view), w: job.w, h: job.h, poses: job.poses },
    );
    await page.close();
    return urls.map((u) => Buffer.from(u.split(",")[1], "base64"));
  };
  const out = [],
    todo = jobs.map((j, i) => [j, i]);
  await Promise.all(
    [0, 1, 2, 3].map(async () => {
      while (todo.length) {
        const [j, i] = todo.shift();
        out[i] = await one(j);
      }
    }),
  );
  await b.close();
  return out;
}
module.exports = { render };
