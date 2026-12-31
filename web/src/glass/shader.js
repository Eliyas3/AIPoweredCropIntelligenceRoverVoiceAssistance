export const VERTEX = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'

// Draws the scene and up to three pieces of glass in front of it. All lengths are CSS pixels.
//   box: centre and half size    form: corner, rim width, bend, frost    more: visible, zoom, drop, water level
export const FRAGMENT = `precision highp float;
#define TAPS 24
uniform sampler2D picA, picB;
uniform vec4 mapA, mapB;            // where each picture lies: x y width height
uniform vec2 size, look;            // look: which part of picture B the glass shows
uniform float dpr, time, inner, fog, ripple;
uniform vec4 box[3], form[3], tint[3], more[3];

float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float edge(vec2 p, vec2 h, float r){ vec2 q=abs(p)-h+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
vec3 a(vec2 p){ return texture2D(picA,clamp((p-mapA.xy)/mapA.zw,.002,.998)).rgb; }
vec3 b(vec2 p){ return texture2D(picB,clamp((p+look-mapB.xy)/mapB.zw,.002,.998)).rgb; }
vec3 seen(vec2 p, float k){ if(k<=0.) return a(p); if(k>=1.) return b(p); return mix(a(p),b(p),k); }

void main(){
  vec2 p=vec2(gl_FragCoord.x,size.y*dpr-gl_FragCoord.y)/dpr;
  vec3 col=a(p);
  float turn=hash(gl_FragCoord.xy)*6.2832;
  for(int i=0;i<3;i++){
    float visible=more[i].x; if(visible<=.003) continue;
    vec2 c=box[i].xy, h=box[i].zw; float r=form[i].x, zoom=more[i].y, drop=more[i].z, level=more[i].w;
    float d=edge(p-c,h,r), below=edge(p-c-vec2(0.,h.y*.10+6.),h,r);
    if(d>0.){
      col*=1.-(.17+.20*drop)*visible*exp(-max(below,0.)/(10.+h.y*.14))*smoothstep(-.5,1.,d);
      // light that went through the drop falls on the leaf below it
      if(drop>0.){ vec2 f=(p-c-vec2(-h.x*.16,h.y*1.05))/(h*vec2(.62,.17)); col+=col*vec3(1.05,1.,.7)*drop*visible*.75*exp(-dot(f,f)*1.6); }
    }
    if(d<.8){
      vec3 under=col; vec2 e=vec2(.6,0.);
      vec2 n=normalize(vec2(edge(p-c+e.xy,h,r)-edge(p-c-e.xy,h,r),edge(p-c+e.yx,h,r)-edge(p-c-e.yx,h,r))+1e-5);
      float t=clamp(1.+d/form[i].y,0.,1.), k=1.-sqrt(max(1.-t*t,0.));
      vec2 rel=(p-c)/h; float rr=min(dot(rel,rel),1.);
      // sheet: the rim bends inwards. drop: one clean picture that is squeezed towards the rim
      vec2 bend=-n*k*form[i].z*(1.-drop), part=(p-c)*.012*rr*rr*drop;
      vec2 q=mix(c+(p-c)/zoom, c+(p-c)/zoom*(1.+rr*rr*rr*rr*zoom*.72), drop);
      float split=.10*(1.-drop), line=c.y+h.y-2.*h.y*level, wet=0.;
      if(level>0.){
        line+=ripple*(sin(p.x*.021+time*2.1)*2.6+sin(p.x*.047-time*2.9)*1.3)+sin(p.x*.012)*1.1;
        wet=smoothstep(-.7,.7,p.y-line);
        q+=wet*vec2(sin(p.y*.045)*5.+sin(p.x*.02+p.y*.03)*4.,-10.+sin(p.x*.03)*3.);
      }
      float cloud=i==0?fog:0., frost=form[i].w*mix(1.,.55+.8*noise(p*.018),cloud);
      float taps=frost<1.?4.:float(TAPS), m=i==0?inner:0.;
      vec3 g=vec3(0.);
      for(int j=0;j<TAPS;j++){
        if(float(j)>=taps) break;
        float w=float(j)*2.39996+turn; vec2 o=vec2(cos(w),sin(w))*sqrt((float(j)+.5)/taps)*frost;
        g+=vec3(seen(q+bend*(1.-split)-part+o,m).r,seen(q+bend+o,m).g,seen(q+bend*(1.+split)+part+o,m).b);
      }
      g/=taps;
      vec4 ink=tint[i];
      if(level>0.) ink=mix(vec4(1.,1.,1.,.62),ink,wet);
      ink.a*=mix(1.,.55+.75*noise(p*.011+3.),cloud);
      g=mix(g,ink.rgb,ink.a);
      if(level>0.){
        float deep=max(p.y-line,0.);
        g*=1.-.20*wet*smoothstep(0.,h.y*2.,deep);
        g+=wet*vec3(.04,.07,.07)*exp(-deep/14.);
        g=mix(g,vec3(1.),.85*(1.-smoothstep(.4,1.7,abs(p.y-line)))); // the skin of the water
      }
      float l=dot(n,normalize(vec2(-.55,-.83)));
      g+=k*.16*max(l,0.)*(1.-drop); g*=1.-k*.20*max(-l,0.)*(1.-drop);
      if(drop>0.){
        g*=1.-drop*.46*pow(rr,3.5)*(.45+.55*max(l,0.));                          // dark rim on the side of the light
        g+=g*drop*.85*pow(rr,2.2)*pow(max(-l,0.),2.)*(1.-smoothstep(.86,1.,rr)); // glow on the far side
        vec2 w=(rel-vec2(-.42,-.52))*mat2(.86,.5,-.5,.86)/vec2(.20,.085); g=mix(g,vec3(1.),drop*.80*exp(-pow(dot(w,w),2.)));
      }
      g=mix(g,vec3(1.),smoothstep(-2.,-.5,d)*(1.-.55*drop)*(.22+.70*pow(abs(l),1.6)));
      col=mix(under,g,smoothstep(.6,-.4,d)*visible);
    }
  }
  gl_FragColor=vec4(col+(hash(gl_FragCoord.xy+7.)-.5)*.012,1.);
}`
