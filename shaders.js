// Bütün gölgelendiriciler. Benzetim de çizim de ekran kartında yapılır; işlemciye yalnızca 21 eklem kalır.
const H = `#version 300 es
precision highp float; precision highp int;
`;
const HAND = `
uniform vec3 J[42]; uniform vec3 Q[42]; uniform vec3 uE[2], uEq[2]; uniform float uS; int hB=0;
const float R0[18]=float[18](.0150,.0115,.0100, .0098,.0085,.0076, .0100,.0088,.0078, .0096,.0083,.0074, .0088,.0074,.0066, .0,.0265,.0190);
const float R1[18]=float[18](.0115,.0100,.0082, .0085,.0076,.0064, .0088,.0078,.0066, .0083,.0074,.0062, .0074,.0066,.0054, .0,.0400,.0160);
vec3 jt(bool q,int i){ i+=hB*21; return q?Q[i]:J[i]; }
// el yüzeyinde bir nokta: h.x parça, h.y boyuna, h.z çevresine
vec3 handPt(bool q, vec4 h, out vec3 n){
  int p=int(h.x+.5);
  vec3 W=jt(q,0), K5=jt(q,5), K9=jt(q,9), K13=jt(q,13), K17=jt(q,17);
  vec3 N=normalize(cross(K17-W,K5-W)+vec3(0,0,1e-5));
  vec3 side=normalize(K17-K5);
  if(p==15){
    float u=h.y*1.16-.08, v=h.z, s=fract(h.w*7.77)<.5?-1.:1.;
    float uu=clamp(u,0.,1.)*3.;
    vec3 k=uu<1.?mix(K5,K9,uu):uu<2.?mix(K9,K13,uu-1.):mix(K13,K17,uu-2.);
    k+=side*(u-clamp(u,0.,1.))*uS*.085;
    vec3 w=W+side*(u-.5)*uS*.050;
    vec3 a=mix(w,k,v);
    float e=2.*h.y-1., th=sqrt(max(0.,1.-e*e*e*e))*mix(.0165,.0115,v)*uS;
    th*=1.-.22*s*exp(-pow((h.y-.5)*3.,2.)-pow((v-.55)*3.,2.));
    n=normalize(N*s*(1.-e*e*e*e+.05)+side*e*e*e*1.2);
    return a+N*s*th;
  }
  vec3 A,B; bool tip=false;
  if(p==16){A=W;B=q?uEq[hB]:uE[hB];}
  else if(p==17){A=mix(W,K5,.12);B=jt(q,1);}
  else if(p<3){A=jt(q,1+p);B=jt(q,2+p);tip=p==2;}
  else{int f=(p-3)/3,k=(p-3)-f*3,a=5+f*4+k;A=jt(q,a);B=jt(q,a+1);tip=k==2;}
  vec3 d=B-A; float L=max(length(d),1e-4); d/=L;
  float r0=R0[p]*uS, r1=R1[p]*uS, t=h.y;
  if(tip) L+=r1*.9;
  vec3 x=cross(d,N); float xl=length(x); x=xl>.05?x/xl:side; vec3 y=cross(x,d);
  float r=mix(r0,r1,t), ax=0.;
  if(p<15) r*=1.+.10*exp(-t*t*40.)+.06*exp(-(1.-t)*(1.-t)*40.)-.05*sin(t*3.14159);
  if(tip&&t>.62){ float c=(t-.62)/.38; r*=sqrt(max(0.,1.-c*c)); ax=c; }
  float an=h.z*6.2831853, ca=cos(an), sa=sin(an);
  vec3 rad=x*ca+y*sa;
  n=normalize(rad*(1.-ax*.75)+d*ax);
  if(p==16) rad=x*ca+y*sa*.72;
  return A+d*L*t+rad*r;
}`;

// EK: yalnız dev dalga ve alev sırasında kullanılan ayrı program; öteki hareketler onun yükünü taşımaz
export const SIMX = () => SIM.replace('precision highp float;', '#define EK\nprecision highp float;');
export const SIM = H + HAND + `
in vec4 aP,aV,aN,aS,aH;
out vec4 oP,oV,oN;
uniform float uT,uDt,uForm,uHeat,uKick,uHold,uField,uTrailW,uFloor,uSpin,uSpeed,uTight,uCount,uWide;
uniform vec3 uC,uCq,uC2,uC2q,uAx,uTrail[64],uPp,uGust,uKc,uBp,uBq; uniform vec4 uHit,uJT[5],uJD[5]; 
#ifdef EK
uniform vec2 uSea; uniform vec4 uM; uniform float uFire,uRg,uSp[16]; uniform vec2 uSec; uniform vec3 uMus; float fla=0., foam=0., hotr=0.;
#endif
uniform float uTf,uBall,uBr,uRel,uMa,uWarp,uDrift,uDna,uJoin,uJp,uCz,uHot,uGal,uInf,uMor; uniform vec3 uPr,uFc,uPn,uFa[5],uFb[5]; uniform int uFn; uniform float uTwo,uForm2,uHeat2,uPw,uTor,uIce,uPop;
vec3 flow(vec3 p,float t){return vec3(sin(p.y*1.9+t)+cos(p.z*2.3-t*.7),sin(p.z*2.1+t*1.1)+cos(p.x*1.7+t*.6),sin(p.x*2.2-t*.9)+cos(p.y*1.8+t*.8));}
float hsh(float x){return fract(sin(x*91.17)*4371.3);}
// çizgi: yaşa göre geçmiş; 0 parmak ucu, 1 kuyruğun sonu
vec3 path(float q){ float i=q*61.; i=i>uTf?i-uTf+1.:i/max(uTf,1e-3); i=clamp(i,0.,62.); int k=int(i); return mix(uTrail[k],uTrail[k+1],i-float(k)); }
#ifdef EK
// ejderhanın uçuş yolu: elin çevresinde kapanmayan bir sarmal
vec3 fly(float s){ return vec3(cos(s)*1.20,.10+sin(s*.71)*1.12+.10*sin(s*2.7),sin(s)*1.10); }
#endif
vec3 silk(vec4 s,float q){
  vec3 c=path(q), tn=path(min(q+.02,1.))-path(max(q-.02,0.)); tn=normalize(tn+vec3(1e-4,2e-4,0));
  vec3 sd=normalize(cross(tn,vec3(.05,.1,1.))), bn=cross(tn,sd);
  float rb=floor(s.x*4.), wd=(.035+.42*pow(q,.75))*(.65+.35*hsh(rb+3.)), tw=q*(4.+rb*1.3)+uT*.9+rb*1.57, l=(s.z-.5)*wd;
  l+=.05*q*sin(s.z*14.+uT*2.+q*9.);
  return c+(cos(tw)*sd+sin(tw)*bn)*l+sd*sin(rb*1.7+q*7.-uT*1.6)*.26*q+bn*cos(rb*2.1+q*6.-uT*1.3)*.16*q+(vec3(s.w,s.x*7.-floor(s.x*7.),s.y*9.-floor(s.y*9.))-.5)*(.012+.05*q*q);
}
vec2 cs(float a){return vec2(cos(a),sin(a));}
// büyü halkası: çift çember, işaretler, iç içe iki kareden sekiz köşeli yıldız, öndeki küçük halka ve dışta üç jiroskop halkası
vec3 mand(vec4 k, vec3 c, vec3 n, vec3 u, vec3 vv, float sc, float sp){
  float e=k.x*100., q=k.y, z=-.34; vec2 P; const float TU=6.2831853;
  if(e<19.){ P=(fract(e)<.5?1.60:1.70)*cs(q*TU); }
  else if(e<29.){ float id=floor(q*60.), f=fract(q*60.), a=id/60.*TU+sp*.22, o=hsh(id+2.); P=o<.55?mix(1.44,1.57,f)*cs(a):o<.8?1.50*cs(a+(f-.5)*.075):mix(1.46,1.55,f)*cs(a+(f-.5)*.07); }
  else if(e<43.){ float m=q*8., i=floor(m), a=mod(i,4.)*1.5707963+floor(i/4.)*.7853982-sp*.34; P=mix(cs(a),cs(a+1.5707963),fract(m))*1.42; z=-.16; }
  else if(e<50.){ P=1.02*cs(q*TU); z=-.05; }
  else if(e<61.){ float m=q*8., i=floor(m), a=i*2.3561945+sp*.55; P=mix(cs(a),cs(a+2.3561945),fract(m))*1.0; z=.06; }
  else if(e<68.){ float f=fract(q*24.), a=floor(q*24.)/24.*TU-sp*.9; P=fract(e*3.)<.6?.46*cs(q*TU):mix(.50,.58,f)*cs(a); z=.62; }
  else{ float g=floor((e-68.)/10.67), a=q*TU+sp*(.35+.1*g), t=.95+g*1.05+sin(uT*.31+g*2.)*.25, y=g*2.1+uT*.10; vec3 w=vec3(cos(a),sin(a)*cos(t),sin(a)*sin(t))*(1.88+.09*g); w=vec3(w.x*cos(y)+w.z*sin(y),w.y,-w.x*sin(y)+w.z*cos(y)); return c+(u*w.x+vv*w.y+n*w.z)*sc; }
  return c+(u*P.x+vv*P.y+n*z)*sc;
}
void main(){
  vec3 p=aP.xyz, v=aV.xyz, n=aN.xyz; float heat=aP.w, lock=aV.w;
  float role=aH.w>=2.?2.:aH.w>=1.?1.:0.;
  vec4 h=vec4(aH.xyz,aS.w);
  // yerdeki yığın: el yokken büyük bir tepe, el varken bileğin çevresinde alçak bir öbek
  vec2 g=vec2(aS.x-.5,aS.y-.5);
  vec3 G;
  float order=0., w=0.;
  if(role>1.5){
    G=vec3(g.x*uWide*2.0, uFloor+.10*(aS.z-.5), aS.y*7.6-2.6);
    float cl=sin(G.x*2.3+1.)*sin(G.z*1.9)+.6*sin(G.x*5.1-G.z*3.7); G.y+=max(cl,0.)*.10*aS.w;
    float md=length((G.xz-vec2(uC.x,-.2))*vec2(.8,1.));
    G.y+= .55*exp(-md*md*.9)*aS.z + .10*aS.w*aS.w;
  }else{
    float rr=sqrt(-2.*log(max(aS.x,1e-3)))*.62, an=aS.y*6.2832;
    G=vec3(uC.x+rr*cos(an)*1.35, uFloor, rr*sin(an)*.9-.1);
    G.y+= 1.25*exp(-rr*rr*.75)*pow(aS.z,.7);
  }
  bool sB=role<.5&&fract(aS.x*57.31+aS.z*13.7)<.5*uTwo; if(sB)hB=1;
  float jw=0., bh=0.; float fm=sB?uForm2:uForm, hh=sB?uHeat2:uHeat, bt=0.; vec3 hc=sB?uC2:uC, hcq=sB?uC2q:uCq;
  vec3 T=G, Tp=G; vec3 tn=vec3(0,1,0), pnn=vec3(0.);
  vec3 ax=normalize(uAx), e1=normalize(cross(ax,vec3(.03,.1,1.))), e2=cross(ax,e1);
  if(role<.5){
    int part=int(aH.x+.5);
    order = part==16? aH.y<0.?0.:(1.-aH.y)*.35 : part==15? .35+aH.z*.2 : part==17?.42 : part<3? .5+(float(part)+aH.y)*.08 : .55+(float((part-3)%3)+aH.y)*.13;
    w=smoothstep(order,order+.12,fm*1.12-aS.z*.06);
    vec3 nn,nq; vec3 a=handPt(false,h,nn), b=handPt(true,h,nq);
    // önkol tabana doğru çözülür
    if(part==16){ float lo=smoothstep(.45,1.,aH.y); vec3 j=(aS.xyz-.5)*lo*vec3(.75,.25,.75); a+=j;b+=j; w*=1.-lo*step(.55,aS.w)*.0; }
    if(uIce>.001&&part<16&&aS.w>.66){ float q=uIce*(.01+.09*pow((aS.w-.66)/.34,2.)); a+=nn*q; b+=nq*q; }
#ifdef EK
    if(uMus.x>.001&&part<16){ float q=uMus.x*.085*pow(aS.w,5.); a+=nn*q; b+=nq*q; } // müzik: el yüzeyi basla kabarır
    // yumruk tam ısınınca elin yüzeyinden alev dilleri yükselir
    float fl=uFire*smoothstep(.6,1.,hh); if(fl>.001&&part<16&&aS.w>.74){ float q=fract(uT*(1.3+.9*aS.x)+aS.y*7.), z=q*(1.-.35*q); fla=fl*q; vec3 d=(nn*.45+vec3(sin(uT*5.+a.y*7.+aS.x*6.)*.28*q,1.15,0.))*z*fl*uS*.083*(.35+1.0*aS.z*aS.z)*(1.+1.5*uRg*(.4+.6*aS.x)); a+=d; b+=d; }
#endif
    if(uField>.001&&!sB){
      float st1=floor(aS.x*18.), fi=st1/18.*6.2832+uSpin*.06, th=fract(aS.y+uT*.09)*3.14159, R=(1.15+.75*hsh(st1+3.))*uS*mix(.080,.105,smoothstep(3.6,5.,uWide))+.10*pow(aS.z,4.), s=sin(th);
      vec3 f=uC+R*s*s*(s*(cos(fi)*e1+sin(fi)*e2)+cos(th)*ax*1.25)+(aS.xyz-.5)*vec3(.0,.07,.07);
      float m=uField*smoothstep(.0,.25,uField-aS.w*.55)*step(fract(aS.x*18.),.32);
      a=mix(a,f,m); b=mix(b,f+uCq-uC,m);
    }
    T=mix(G,a,w); Tp=mix(G,b,w); tn=normalize(mix(vec3(0,1,0),nn,w));
  }else if(role<1.5){
    order=.62; w=smoothstep(order,1.,uForm);
    float id=floor(aS.x*26.), r1=hsh(id+1.), r2=hsh(id+7.);
    vec3 a; float tube=.012+.050*pow(aS.z,5.);
    vec3 jit=(vec3(aS.z,aS.w,fract(aS.z*17.3))-.5)*2.*tube;
    if(id<15.){
      float rad=(.62+id*.098)*uTight*uS*.083, dir=1., ph=aS.y*6.2832+uSpin*(1.3-id*.045)*dir;
      vec3 c=uC-ax*.12*uS*.08+e1*(id*.028)*uTight;
      float tl=.34+.12*sin(id*.9);
      vec3 u1=e1, u2=normalize(e2*cos(tl)+ax*sin(tl));
      a=c+rad*(cos(ph)*u1+sin(ph)*u2)+jit;
      a+=ax*.05*sin(ph*3.+id+uT);
    }else{
      float fi=(id-15.)/11.*6.2832+uSpin*.08, th=fract(aS.y+uSpin*.055)*3.14159, R=(1.45+.95*r2)*uTight*uS*.083*(1.-uField*mix(.24,-.12,smoothstep(3.6,5.,uWide))), s=sin(th);
      a=uC+R*s*s*(s*(cos(fi)*e1+sin(fi)*e2)+cos(th)*ax*1.15)+jit;
    }
    vec3 mn=normalize(uPn), mu=normalize(cross(ax,mn)+vec3(1e-4,0,0)), mv=cross(mn,mu);
    if(uMa>.001) a=mix(a,mand(aS,uC-ax*.04,mn,mu,mv,uS*.0735*mix(.35,1.,uMa),uSpin)+jit*.8,uMa);
    if(uIce>.001){ float us=uS*.083; vec3 f; // seyrek ağır kar ve eğik, ince bir buz halkası
      if(aS.w<.16){ float k=fract(aS.y+uT*(.03+.03*aS.z)), an=aS.x*6.2832+uT*.10, R=(1.1+2.0*sqrt(fract(aS.z*7.3)))*us; f=vec3(uC.x+cos(an)*R+sin(uT*.7+aS.w*90.)*.08,mix(uC.y+3.4*us,uFloor,k),uC.z+sin(an)*R); }
      else{ float an=aS.x*6.2832+uT*(.22+.10*aS.y), R=(1.62+.42*aS.y*aS.y)*us; f=uC+vec3(cos(an)*R,cos(an+.6)*R*.20+(aS.z-.5)*.05*us-.25*us,sin(an)*R); }
      a=mix(a,f,uIce); }
    // parmak açılınca ucundan fışkıran parçacıklar
    int jf=int(fract(aS.w*7.3)*5.); float ja=uJT[jf].w; jw=0.;
    if(ja>0.){
      float k=clamp((ja-aS.y*.32)/.68,0.,1.), z=1.-pow(1.-k,2.6); vec3 dd=uJD[jf].xyz;
      vec3 f=uJT[jf].xyz+dd*z*(1.5+1.5*aS.z)+(vec3(aS.x,fract(aS.z*13.),aS.y)-.5)*z*(.55+.5*aS.x)+vec3(0,-.55*k*k,0);
      jw=smoothstep(0.,.05,ja)*(1.-smoothstep(.72,1.,ja)); a=mix(a,f,jw);
    }
    // işaret parmağının ardında akan ipek
    float tw=uTrailW, sq=pow(aS.y,1.15); if(tw>.001) a=mix(a,silk(aS,sq),tw);
    // hortum: yerden yükselen, yukarı doğru açılan huni
    if(uTor>.001){
      float k=fract(aS.y+uT*.13), st=floor(aS.x*7.), an=st/7.*6.2832+k*7.+uSpin*1.25, R=(.22+1.30*pow(k,1.25))*(.90+.20*aS.z);
      float top=max(uC.y+1.35-uFloor,2.4);
      vec3 f=vec3(uC.x+sin(uT*1.2+k*3.)*.20*(1.-k)+cos(an)*R, uFloor+k*top, uC.z*.5+sin(an)*R)+jit*2.;
      a=mix(a,f,uTor);
    }
#ifdef EK
    // başparmak ve serçe: elin üstüne kıvrılan dev dalga. İç yüz yukarı akar, tepeden köpük dökülür, arkada derinliğe uzanır
    if(uSea.x>.001){
      float us=uS*.083, zz=fract(aS.x*37.7), zq=mix(zz,(floor(zz*26.)+.5)/26.,.78), z=.55-3.9*zq, k=fract(aS.y+uT*(.15+.05*hsh(floor(zz*26.)))), kind=aS.w, br=.93+.07*sin(uT*.9);
      float en=radians(mix(8.,72.,zq)+13.*sin(uT*.8+zq*5.)), ph=mix(radians(262.),en,k), rip=.05*sin(zq*21.+ph*3.-uT*1.6)+.035*sin(ph*9.+zq*8.+uT*2.); vec2 q2;
      if(kind<.62){ float R=mix(1.98,1.52,k)*br+rip+(aS.z-.5)*.07; q2=vec2(cos(ph),sin(ph)*1.10)*R; }
      else if(kind<.86){ float m=aS.y, a0=radians(112.); vec2 top=vec2(cos(a0),sin(a0)*1.10)*(1.80*br+.16); q2=vec2(top.x-3.1*m,mix(top.y,(uFloor-uC.y)/us+.1,1.-pow(1.-m,1.7)))+rip*1.6; }
      else { float f=k, R=1.52*br; vec2 lp=vec2(cos(en),sin(en)*1.10)*R; q2=lp+vec2(.25+.9*(aS.z-.35),.30*aS.x)*f*1.5+vec2(0.,-2.6*f*f)+(vec2(fract(aS.z*17.),fract(aS.x*91.))-.5)*(.12+.30*f); }
      vec3 f=uC+vec3(q2.x*uSea.y,q2.y,z)*us; f.y=max(f.y,uFloor); a=mix(a,f,uSea.x); foam=uSea.x*(kind>.86?.30:.16*smoothstep(.80,1.,k)*step(kind,.62)+.05*step(.72,aS.z));
    }
#endif
#ifdef EK
    // gizli şekil 1, ejderha: pullu uzun gövde, yele, boynuzlu baş, bıyık ve ağızdan çıkan soluk
    if(uSec.x>.001){
      float us=uS*.083, k=aS.w, q=k<.70?pow(aS.y,.85):k<.82?.05+.90*aS.y:0., s0=uT*1.15-q*4.7; const float TU=6.2831853; vec3 c=fly(s0), t1=normalize(fly(s0+.03)-fly(s0-.03)), n1=normalize(cross(t1,vec3(0.,1.,.01))), n2=cross(n1,t1), f; float gw=0., an=aS.x*TU;
      float r=.215*smoothstep(-.10,.16,q)*pow(max(1.-q,0.),.55)*(1.+.10*sin(q*60.));
      if(k<.70){ float a1=(floor(aS.x*14.)+.5*mod(floor(q*70.),2.)+aS.z*.55)/14.*TU; f=c+(cos(a1)*n1+sin(a1)*n2)*r; gw=.05*step(.80,aS.z); }
      else if(k<.82){ float sp1=floor(q*34.)/34.; vec3 c2=fly(uT*1.15-sp1*4.7); float hg=(.10+.22*(1.-sp1))*aS.z; f=mix(c,c2,.75)+n2*(r+hg)-t1*hg*.7+n1*(aS.x-.5)*.04*(1.-aS.z); gw=.16*aS.z; }
      else { vec3 h0=c+t1*.10; float y=aS.y*2.-1., rr=sqrt(1.-y*y); vec3 sp2=vec3(cos(an)*rr,sin(an)*rr,y); float m=aS.z;
        if(k<.895){ float zz=sp2.z*.5+.5, w1=mix(.175,.085,smoothstep(.35,.95,zz)); f=h0+n1*sp2.x*w1+n2*(sp2.y*w1*.80+.03)+t1*(sp2.z*.27+.12); if(sp2.y<-.1&&zz>.55) f-=n2*.075*(1.+.4*sin(uT*2.)); }
        else if(k<.925){ float sd=aS.x<.5?-1.:1., v1=aS.y; f=h0+n1*sd*(.09+.13*v1)+n2*(.12+.26*v1-.10*v1*v1)-t1*(.42*v1)+(vec3(aS.z,fract(aS.z*9.),fract(aS.z*31.))-.5)*.055*(1.-v1); gw=.12; }
        else if(k<.95){ float sd=aS.x<.5?-1.:1., v1=aS.y; f=h0+n1*sd*(.08+.42*v1)+t1*(.34-.55*v1*v1)+n2*(.05*sin(v1*6.-uT*4.)-.10*v1)+(aS.xyz-.5)*.012; gw=.14; }
        else if(k<.958){ float sd=aS.x<.5?-1.:1.; f=h0+n1*sd*.115+n2*.10+t1*.16+sp2*.030; gw=1.1; }
        else { float v1=fract(aS.y+uT*.8); f=h0+t1*(.40+.75*v1)+(n1*cos(an)+n2*sin(an))*(.03+.24*v1)*m+n2*.10*v1*v1; gw=.45*(1.-v1); } f=c+(f-c)*1.45; }
      a=mix(a,uC+f*us,uSec.x); foam=max(foam,gw*uSec.x);
    }
    // gizli şekil 2, kılıç çemberi: elin çevresinde dönen yedi kılıç, sırayla yukarı hamle yapar
    if(uSec.y>.001){
      float us=uS*.083, id=floor(aS.x*7.), fx=fract(aS.x*7.), an=id/7.*6.2831853+uT*.75, st1=pow(max(sin(uT*2.4-id*.8975),0.),6.), k=aS.w; vec3 rd=vec3(cos(an),0.,sin(an)), tg=vec3(-sin(an),0.,cos(an)), up=normalize(vec3(0.,1.,0.)+rd*.16), o=rd*(1.45+.10*st1)+vec3(0.,-.95+.45*st1,0.), f; float gw=0., y=aS.y, z=aS.z*2.-1.;
      if(k<.66){ float w1=.085*(1.-smoothstep(.80,1.,y))*(1.-.18*y); f=up*(.42+1.45*y)+tg*z*w1+rd*(fx-.5)*.05*(1.-abs(z)); gw=(abs(z)>.82?.20:.03)+.35*st1*step(.6,fx); }
      else if(k<.78){ f=up*(.40+.05*z*z)+tg*(y*2.-1.)*.27+rd*(fx-.5)*.06+up*z*.025; gw=.05; }
      else if(k<.93){ float a1=fx*6.2831853; f=up*(.10+.29*y)+(tg*cos(a1)+rd*sin(a1))*(.032+.006*sin(y*50.)); }
      else { float a1=fx*6.2831853, r1=sqrt(max(1.-z*z,0.)); f=up*.07+(tg*cos(a1)*r1+rd*sin(a1)*r1+up*z)*.058; gw=.10; }
      a=mix(a,uC+(o+f)*us,uSec.y); foam=max(foam,gw*uSec.y);
    }
#endif
    // dört parmak: dört kollu galaksi. Çekirdek parlak ve şişkin, kollar dışa doğru incelir; içi hızlı, dışı yavaş döner
    if(uGal>.001){
      float us=uS*.083, q=aS.y, core=step(aS.w,.20), r=core>.5?.42*pow(q,.8):.22+1.62*pow(q,.85), arm=floor(aS.x*4.), sc=(aS.z+fract(aS.z*13.7)-1.); sc=sign(sc)*pow(abs(sc),1.7);
      float an=core>.5?aS.x*6.2832*7.+uT*.9:arm*1.5708+2.35*log(1.+r*2.2)+sc*(.62-.18*r)-uT*.42-uSpin*.10; float hz=(core>.5?.20*(1.-q):.055)*(fract(aS.x*41.3)-.5)*2.+.05*sin(r*4.-uT*1.4);
      vec3 gn=normalize(vec3(.20+.10*sin(uT*.31),.80,.62+.10*cos(uT*.27))), g1=normalize(cross(gn,vec3(0.,0.,1.))), g2=cross(gn,g1);
      a=mix(a,uFc+((cos(an)*g1+sin(an)*g2)*r+gn*hz)*us*mix(.95,1.05,smoothstep(3.6,5.,uWide))*mix(.4,1.,uGal),uGal);
    }
    // iki parmak: sonsuzluk işareti çizen, kendi üstüne bükülen şerit
    if(uInf>.001){
      float us=uS*.083, th=aS.x*6.2832+uT*.55, den=1.+sin(th)*sin(th); vec3 c1=vec3(cos(th)*1.18/den,sin(th)*cos(th)*1.30/den,.34*sin(th)); vec3 tn1=normalize(vec3(-sin(th),cos(2.*th)*.9,.34*cos(th))), nb=normalize(cross(tn1,vec3(0.,0.,1.))), nc=cross(tn1,nb);
      float tw1=th*1.5+uT*.7, wd=(aS.y-.5)*.24+(aS.w>.86?(aS.z-.5)*.50:0.); vec3 f=c1+(cos(tw1)*nb+sin(tw1)*nc)*wd; float ya=.35*sin(uT*.45); f.xz=mat2(cos(ya),sin(ya),-sin(ya),cos(ya))*f.xz;
      a=mix(a,uFc+f*us*mix(.4,1.,uInf)+jit*.4,uInf);
    }
    // tutam: iki parmak ucunun arasında dönen yassı disk
    if(uPw>.001){
      float R=.07+.95*aS.y*aS.y, an=aS.x*6.2832+uT*1.5*pow(R,-1.1);
      vec3 d1=normalize(vec3(1.,.12,.1)), d2=normalize(vec3(-.05,.34,1.));
      vec3 f=uPp+(cos(an)*d1+sin(an)*d2)*R+jit*(.25+R*.5); a=mix(a,f,uPw); bt=0.;
    }
    // iki el: açık avuçlarda sarmal zincir, tek tek gösterilen parmaklarda parmaktan parmağa akış, birleşince büyü halkaları
    if(uTwo>.001){
      vec3 D=uC2-uC; float ln=max(length(D),.05); vec3 dn=D/ln, q1=normalize(cross(dn,vec3(.02,.2,1.))), q2=cross(dn,q1); vec3 f=a; float t=aS.y;
      if(uDna>.001){
        float sn=pow(max(sin(t*3.14159),0.),.4), tn2=t*(2.1+ln*.35)*6.2832+uSpin*1.15, R=.37*sn; vec3 A=mix(uC,uC2,t)+vec3(0,sin(t*3.14159)*.10*sin(uT*.9),0);
        if(aS.x<.60){ float o=aS.x<.30?0.:3.14159, c2=aS.w*6.2832+t*40.; f=A+(cos(tn2+o)*q1+sin(tn2+o)*q2)*R+(cos(c2)*q1+sin(c2)*q2)*.023*(.5+aS.z)+dn*(aS.z-.5)*.02; }
        else{ float id=floor(aS.x*60.)-36., n1=24.; id=mod(id*7.,n1); t=(id+.5)/n1; sn=pow(sin(t*3.14159),.4); R=.37*sn; tn2=t*(2.1+ln*.35)*6.2832+uSpin*1.15; A=mix(uC,uC2,t)+vec3(0,sin(t*3.14159)*.10*sin(uT*.9),0); vec3 rd=cos(tn2)*q1+sin(tn2)*q2;
          if(aS.w<.50) f=A+rd*R*(aS.y*2.-1.)+jit*.6; else f=A+rd*R*(aS.w<.75?1.:-1.)+normalize(vec3(aS.y,aS.z,fract(aS.y*17.))-.5+1e-4)*.062; }
      }
      if(uFn>0&&uDna<.999){
        int k=int(min(floor(aS.x*float(uFn)),float(uFn-1))); float t2=abs(fract(aS.y+uT*.16*(.7+.6*aS.z))*2.-1.), sn=sin(t2*3.14159), an=aS.w*6.2832+t2*15.-uT*3.; vec3 X=uFb[k]-uFa[k]; vec3 xd=normalize(X+1e-4), p1=normalize(cross(xd,vec3(.02,.2,1.))), p2=cross(xd,p1);
        vec3 g=mix(uFa[k],uFb[k],t2)+(cos(an)*p1+sin(an)*p2)*(.018+.11*sn)*(.35+.65*aS.z)+vec3(0,(.16+.05*sin(uT*1.7+float(k)))*sn,.12*sn*sin(uT*1.3))+jit*.5;
        f=mix(g,f,uDna); if(uDna<.5)t=t2;
      }
      if(uJoin>.001){
        // her parçacık sırası gelince zincirden kopup kavis çizerek halkadaki yerine akar
        float ord=fract(aS.x*7.13+aS.w*3.1)*.55+abs(t-.5)*.60, jn=smoothstep(0.,1.,clamp((uJoin*1.32-ord)/.42,0.,1.)), la=aS.z<.62?0.:aS.z<.81?-1.:1., so=uS*.083; vec3 mc=(uC+uC2)*.5, vn=normalize(vec3(.05,.12,1.)), nn=normalize(mix(vn,dn*(dn.x<0.?-1.:1.),smoothstep(1.9,3.6,ln/so)*(la==0.?.35:.80))), uu=normalize(cross(vec3(0,1,.02),nn)), v2=cross(nn,uu);
        // ortada tek büyük halka, iki yanında ellere doğru açılan sade çemberler
        float sz=so*(.66+.42*uJp)*(la==0.?1.:.72); vec4 kk=vec4(la==0.?aS.x:aS.x*.285,aS.y,aS.z,aS.w);
        vec3 g=mand(kk,mc+dn*la*ln*.34+vn*.25*so*(la==0.?1.:.2),nn,uu,v2,sz,uSpin*(la==0.?1.:-1.))+jit*.6; float ar=sin(jn*3.14159), aa=uSpin*.8+aS.y*6.2832;
        f+=((aS.xyz-.5)*(.25+1.15*aS.w)+vec3(0.,.22*sin(uT*3.+aS.x*20.),0.))*so*smoothstep(0.,.45,uJoin)*(1.-jn)*.75; // zincir halkaya geçmeden önce çözülüp dağılır
        f=mix(f,g,jn)+(cos(aa)*q1+sin(aa)*q2)*ar*so*.35; t=mix(t,.5,jn);
      }
#ifdef EK
      if(uM.x+uM.y+uM.z+uM.w>.001){
        float us=uS*.083, TU=6.2831853; vec3 mc=(uC+uC2)*.5; vec3 g; float gw;
        // kum saati: üstteki elden alttakine akan kum
        if(uM.x>.001){
          vec3 up=uC.y>uC2.y?-dn:dn, x1=normalize(cross(up,vec3(.05,.1,1.))), y1=cross(up,x1); float hf=max(ln*.5-.42*us,.75*us), R=min(1.05*us,hf*.80), an=aS.x*TU, s, r; gw=0.;
          #define PR(q) (R*(.045+.955*pow(sin(min(abs(q)*1.10,1.)*1.5708),1.7))*sqrt(max(1.-pow(abs(q),7.),0.)))
          if(aS.w<.42){ s=aS.y*2.-1.; if(aS.z<.45) an=(floor(aS.x*14.)+.5)/14.*TU; else s=(floor(aS.y*17.)+.5)/17.*2.-1.; an+=uSpin*.35; r=PR(s); gw=.03; }
          else if(aS.w<.66){ float k=fract(aS.y+uT*.11); s=mix(.62,.02,pow(k,.8)); r=PR(s)*.93*sqrt(aS.z); an+=k*5.+uT*.5; }
          else if(aS.w<.78){ float k=fract(aS.y+uT*.75); s=mix(.03,-.80,k*k*.6+k*.4); r=(.028+.03*k)*us*aS.z; gw=.30; }
          else { float q=sqrt(aS.y); r=PR(-.80)*.95*q; s=-.93+.40*(1.-q)*aS.z+.02*sin(uT*3.+an); if(aS.z>.93){ float k=fract(uT*.9+aS.x*9.); r=.5*us*k; s=-.55-.30*k*k+.22*k; } gw=.05*step(.8,aS.z); }
          g=mc+up*s*hf+(cos(an)*x1+sin(an)*y1)*r; f=mix(f,g,uM.x); foam=max(foam,gw*uM.x);
        }
        // güneş sistemi: ellerin arası açıldıkça yörüngeler genişler, bir el yükselince düzlem yana yatar
        if(uM.y>.001){
          vec3 b1=dn, nr=vec3(0.,.80,.60); nr=normalize(nr-b1*dot(nr,b1)); vec3 b2=cross(nr,b1), o=mc+vec3(0,.95*us,0); float sc=us*clamp(ln/(3.4*us),.72,1.12), y=aS.y*2.-1., rr=sqrt(1.-y*y), an=aS.x*TU*7.; vec3 sp=vec3(cos(an)*rr,y,sin(an)*rr);
          if(aS.w<.24){ g=o+sp*sc*(.40+.025*sin(y*11.+uT*2.)+(aS.z>.9?.16*fract(aS.z*90.+uT*.6):0.)); gw=.62; }
          else { float id=floor(aS.x*5.), q=.74+.33*id, w0=uT*1.5/pow(q,1.5)+id*2.4; vec3 pc1=o+(cos(w0)*b1+sin(w0)*b2)*q*sc; float pr=(id<.5?.085:id<1.5?.13:id<2.5?.11:id<3.5?.21:.16)*sc;
            if(aS.w<.50){ float a1=aS.y*TU; g=o+(cos(a1)*b1+sin(a1)*b2)*q*sc+(aS.z-.5)*.012*us*nr; gw=.05; }
            else if(id>2.5&&id<3.5&&aS.w>.78){ float a1=aS.y*TU+uT*2.; vec3 n3=normalize(nr+b1*.45), u3=normalize(cross(n3,b2)); g=pc1+(cos(a1)*u3+sin(a1)*cross(n3,u3))*pr*(1.55+.65*aS.z); gw=.08; }
            else { an=fract(aS.x*5.)*TU*3.+uT*1.3; g=pc1+vec3(cos(an)*rr,y,sin(an)*rr)*pr; gw=.04*step(.8,aS.z); } }
          f=mix(f,g,uM.y); foam=max(foam,gw*uM.y);
        }
        // anka: kanat uçları iki elin tutamında; eller inip kalktıkça, açılıp kapandıkça kanatlar da oynar
        if(uM.z>.001){
          vec3 p1=(J[4]+J[8])*.5, p2=(J[25]+J[29])*.5; if(p1.x>p2.x){ vec3 q=p1; p1=p2; p2=q; } float span=max(length(p2-p1),.6*us), k0=clamp(span/(3.6*us),.55,1.15), bt1=uT*1.7; vec3 c=(p1+p2)*.5+vec3(.0,(-.30+.10*sin(bt1))*us,.12*us); gw=0.;
          if(aS.w<.64){ // kanatlar: üst kenardan sarkan üç sıra tüy
            float sd=aS.x<.5?-1.:1., u0=fract(aS.x*2.), rw=aS.w<.36?0.:aS.w<.53?1.:2., n=rw<.5?15.:rw<1.5?13.:11., id=floor(u0*n), uu=(id+.5)/n, v=aS.y; vec3 tip=sd<0.?p1:p2, sh=c+vec3(sd*.13,.10,0.)*us, ct=mix(sh,tip,.45)+vec3(0.,(.62+.16*sin(bt1))*us*k0,-.20*us);
            vec3 e0=mix(mix(sh,ct,uu),mix(ct,tip,uu),uu), dd=normalize(mix(vec3(sd*.10,-1.,.05),vec3(sd*.75,-.72,-.05),pow(uu,1.4))); float len=(rw<.5?.62+.80*sin(uu*2.5+.25):rw<1.5?.42+.40*sin(uu*2.6+.2):.20+.18*sin(uu*2.6))*us*k0;
            float wd=(aS.z-.5)*(rw<.5?.115:.13)*us*k0*(1.-pow(v,3.))*smoothstep(-.12,.10,v); vec3 sdv=normalize(cross(dd,vec3(0.,0.,1.)));
            g=e0+dd*len*v+sdv*wd+vec3(0.,-.10*v*v*us,(.16*sin(v*2.6-bt1*1.5+uu*3.)*v+rw*.055)*us); gw=abs(aS.z-.5)<.08?.16:v>.90?.12:.02; }
          else if(aS.w<.76){ float y=aS.y, an=aS.x*TU*3., r=.21*pow(sin(clamp(y*1.04+.02,0.,1.)*3.0),.75)*mix(.55,1.,smoothstep(1.,.45,y)); g=c+vec3(cos(an)*r,mix(-.52,.50,y),sin(an)*r*.85)*us*k0; gw=.03; }
          else if(aS.w<.83){ float hx=.10*sin(uT*.6), h1=fract(aS.w*91.); vec3 hd=c+vec3(hx,.60,.08)*us*k0; if(h1<.55){ float y=aS.y*2.-1., rr=sqrt(1.-y*y), an=aS.x*TU; g=hd+vec3(cos(an)*rr,y,sin(an)*rr)*.105*us*k0; }
            else if(h1<.75){ float b0=aS.y, an=aS.x*TU; g=hd+vec3(.09+.20*b0,-.05*b0*b0,.04)*us*k0+vec3(0.,cos(an),sin(an))*.045*(1.-b0)*us; gw=.10; } // gaga
            else { float id=floor(aS.x*4.), v=aS.y; g=hd+vec3((-.05-.10*id)*v,.10+(.34-.05*id)*v,.02*sin(uT*2.+id))*us*k0+vec3((aS.z-.5)*.02*us); gw=.12+.25*step(.88,v); } } // sorguç
          else { float id=floor(aS.x*7.), v=aS.y, a0=(id-3.)*.20, L=(1.75-.10*abs(id-3.))*us*k0; float w=(aS.z-.5)*.13*us*(.45+.55*v)*(1.-pow(v,8.)); vec3 b0=c+vec3(0.,-.46,-.05)*us*k0; float sw=.16*sin(v*4.-uT*1.9+id*.9)*v*us;
            g=b0+vec3(sin(a0*(.5+v))*L*v+sw+w*cos(a0),-cos(a0)*L*v+w*sin(a0),.12*sin(v*3.-uT*1.4+id)*v*us); gw=abs(aS.z-.5)<.09?.10:.03; if(v>.84&&length(vec2(aS.z-.5,(v-.93)*4.))<.30) gw=.42; }
          f=mix(f,g,uM.z); foam=max(foam,gw*uM.z);
        }
        // güneş: iki yumruktan beslenir, kızardıkça büyür
        if(uM.w>.001){
          float ht2=clamp((uHeat+uHeat2)*.5,0.,1.1), R=us*(.18+.72*ht2+.30*uRg*(1.+.12*sin(uT*9.))), y=aS.y*2.-1., rr=sqrt(1.-y*y), an=aS.x*TU+uT*(.5+.4*rr); vec3 sp=vec3(cos(an)*rr,y,sin(an)*rr);
          if(aS.w<.58){ g=mc+sp*R*(1.+.07*sin(sp.x*7.+uT*3.)*sin(sp.y*9.-uT*2.)+.03*aS.z); gw=.75+.35*sin(sp.x*8.+uT*1.7)*sin(sp.y*7.+sp.z*6.-uT*1.3); }
          else if(aS.w<.76){ float id=floor(aS.x*9.), a1=aS.y*3.14159, a0=id*2.4+uT*.25, ti=id*1.7; vec3 u1=vec3(cos(a0)*cos(ti),sin(a0),cos(a0)*sin(ti)), v1=normalize(cross(u1,vec3(.2,.9,.4))); float op=.32+.10*sin(uT*1.4+id); g=mc+(u1*(.92+sin(a1)*(.40+.15*sin(uT+id*2.)))+v1*cos(a1)*op)*R+(aS.xyz-.5)*.05*us; gw=.60; }
          else { float k=fract(aS.y+uT*.55), sd=aS.z<.5?0.:1., a1=k*9.+aS.x*TU-uT*3.; g=mix(sd<.5?uC:uC2,mc,k*(1.-R/max(ln*.5,R*1.2)))+(cos(a1)*q1+sin(a1)*q2)*(.10+.42*sin(k*3.14159))*us*(.5+.5*aS.z); gw=.45+.3*k; }
          f=mix(f,g,uM.w); hotr=gw*uM.w*smoothstep(.02,.75,ht2)*1.5;
        }
        t=mix(t,.5,clamp(uM.x+uM.y+uM.z+uM.w,0.,1.));
      }
#endif
      a=mix(a,f,uTwo); bt=t*uTwo;
    }
    // uzay yolculuğu: yıldızlar elin arkasından gelip yanından geçer
    if(uWarp>.001){ float k=fract(aS.y+uT*(.60+.28*aS.w)), rr=(.75+3.6*sqrt(aS.z)); vec3 f=vec3(cs(aS.x*6.2832)*rr,mix(-15.,uCz-4.6,k)); a=mix(a,f,uWarp); }
    vec3 mvv=mix(uC-uCq,uC2-uC2q,bt)*(1.-tw)*(1.-uTor)*(1.-jw)*(1.-uWarp);
    // gezegen: dolu küre, araları boş iki halka (içteki hızlı döner) ve bir uydu. bh: 0 küre, 1 halka, 2 uydu
    if(uBall>.001){
      float h1=fract(aS.w*31.7), an=aS.x*6.2832; vec3 f,nf=vec3(0,1,0);
      if(h1<.50){ float y=aS.y*2.-1., rr=sqrt(1.-y*y), sp=an+uPr.x*(1.+.35*cos(y*9.)); f=vec3(cos(sp)*rr,y,sin(sp)*rr)*uBr*(.985+.03*sin(y*17.)); nf=f; }
      else if(h1<.93){ float q=aS.y; q=q<.62?1.42+q/.62*.42:1.97+(q-.62)/.38*.30; float sp=an+uPr.x*2.6/pow(q,1.5); f=vec3(cos(sp)*q,(aS.z-.5)*.035,sin(sp)*q)*uBr; bh=1.; }
      else { float y=aS.y*2.-1., rr=sqrt(1.-y*y), o=uPr.x*.62; f=vec3(cos(an)*rr,y,sin(an)*rr)*uBr*.17; nf=f; f+=vec3(cos(o)*2.75,sin(o)*.55,sin(o)*2.75)*uBr; bh=2.; }
      float ax=.42+uPr.y, az=-.36+uPr.z; f.yz=mat2(cos(ax),sin(ax),-sin(ax),cos(ax))*f.yz; f.xy=mat2(cos(az),sin(az),-sin(az),cos(az))*f.xy; nf.yz=mat2(cos(ax),sin(ax),-sin(ax),cos(ax))*nf.yz; nf.xy=mat2(cos(az),sin(az),-sin(az),cos(az))*nf.xy; pnn=normalize(nf);
      a=mix(a,uBp+f,uBall); mvv=mix(mvv,uBp-uBq,uBall);
    }

#ifdef EK
    if(uMus.x>.001){ vec3 mc=mix(uC,(uC+uC2)*.5,uTwo); a=mc+(a-mc)*(1.+.24*uMus.x*(1.-uTrailW)*(1.-uWarp)); foam=max(foam,(.05+.26*uMus.x*uMus.x)*step(.78,aS.w)*step(.001,uMus.x)); }
#endif
    T=mix(G,a,w); Tp=T-mvv*w;
  }else{
    if(uTrailW>.001&&aS.w>.25){ vec4 q=vec4(aS.x,aS.z,aS.y,aS.w); T=mix(T,silk(q,pow(aS.z,.9)),uTrailW); }
    if(uTor>.001&&aS.w>.45){ float k=fract(aS.z+uT*.13), an=aS.x*40.+uSpin*1.5+k*4., R=.35+1.7*k*k; T=mix(T,vec3(uC.x+cos(an)*R,uFloor+k*k*2.6,sin(an)*R),uTor*(1.-smoothstep(1.2,3.6,length(G.xz-uC.xz)))); }
#ifdef EK
    if(uMus.z>.001){ int bi=int(min(abs(g.x)*32.,15.)); T.y+=uMus.z*uSp[bi]*(.25+.95*aS.z)*(.55+.45*sin(G.z*2.2-uT*2.)); } // müzik: zemin sesin tayfı gibi yükselir
    if(uSea.x>.001) T.y+=uSea.x*(.24+.20*sin(G.x*1.7*uSea.y-uT*1.7+G.z*.8)+.12*sin(G.x*3.3-G.z*2.1+uT*1.2)+.07*sin(G.z*4.6+uT*2.3));
#endif
    if(uWarp>.001&&aS.z>.35){ float k=fract(aS.w+uT*(.56+.28*aS.z)), rr=.9+3.9*sqrt(aS.x); T=mix(T,vec3(cs(aS.y*6.2832)*rr,mix(-15.,uCz-4.6,k)),uWarp); w=uWarp; }
#ifdef EK
    if(uRg>.001&&aS.w>.45){ float k=fract(aS.x*13.+uT*(.10+.16*aS.z)), q=uRg*exp(-pow(length(G.xz-uC.xz)*.55,2.)); T.y+=q*k*(1.2+2.2*aS.z); T.xz=mix(T.xz,uC.xz,q*k*.45); } // yerdeki taşlar havalanır
#endif
    T+=vec3(0,.05*uHeat*abs(sin(uT*23.+aS.x*90.)),0);
  }
  vec3 to=T-p; float dist=length(to);
  float K=role<.5?95.:role<1.5?46.:28., D=role<.5?15.:role<1.5?10.5:9.;
  K*=uHold*mix(.55+.75*aS.w,1.,lock); D*=mix(.10,1.,uHold);
  if(role<1.5) K*=mix(.32,1.,w); if(role>.5&&role<1.5){ float fs=max(max(uTor,uTwo),max(max(jw,max(uMa*.7,uWarp*1.6)),max(max(uTrailW,max(uGal,uInf)),uBall*1.5))); 
#ifdef EK
fs=max(fs,max(uSea.x*1.3,max(uSec.x*1.9,uSec.y*1.5)));
#endif
K*=(1.+1.6*fs)*uRel; D*=(1.+.6*fs)*mix(.25,1.,uRel); }
  if(uMor>.01&&role>.5&&role<1.5) K*=mix(1.,.45+1.2*aS.w,clamp(uMor,0.,1.));
  if(role>1.5&&uTrailW>.01&&aS.w>.25){ K*=1.+2.6*uTrailW; D*=1.+.9*uTrailW; }
  // yıldız kameraya varınca baştan başlar: uzaktaki yerine ışınlanır, geri uçmaz
  if(uWarp>.6&&role>.5&&w>.5&&to.z<-7.){ p=T; v=vec3(0,0,17.); to=vec3(0); dist=0.; }
  if(role>1.5&&uWarp>.01&&aS.z>.35){ K*=1.+3.*uWarp; D*=1.+uWarp; }
  vec3 acc=to*K-v*D;
  float far=smoothstep(.25,1.6,dist)*uHold*(1.-lock);
  acc+=flow(p*1.3+aS.xyz*.6,uT*1.4)*far*9.;
  acc+=cross(normalize(to+1e-4),ax)*far*min(dist,2.)*16.*(role<1.5?1.:0.);
  acc.y-=(1.-uHold)*2.4*(1.-uDrift);
  if(uDrift>.001&&role<1.5){ vec3 c=vec3(0.,.25,-2.2), o=p-c; float l=length(o*vec3(1.,.66,1.15)), R=.9+3.0*pow(aS.z,.6); acc+=uDrift*((flow(p*.9+aS.xyz*2.,uT*.55)*1.15)+cross(vec3(.12,1.,.18),o)*.55/(1.+l*.35)-normalize(o+1e-4)*(l-R)*1.5-v*.55); }
  // biçimden biçime geçerken parçacıklar doğrudan zıplamaz, girdap gibi savrularak yer değiştirir
  if(uMor>.01&&role>.5&&role<1.5) acc+=uMor*w*(flow(p*1.1+aS.xyz*1.5,uT*.8)*4.5+cross(vec3(.1,1.,.2),p-uC)*5.);
  float ml=length(acc); if(ml>190.) acc*=190./ml;
  // kopma: hızlı el hareketinde bazı parçalar geride kalıp kuyruk olur
  float shed=smoothstep(6.,13.,uSpeed)*step(aS.w,.34)*(1.-uTrailW)*(1.-uBall);
  float lt=smoothstep(.30,.06,dist)*w*(1.-shed)*step(.9,uHold);
  lock+=(lt-lock)*(1.-exp(-uDt*(lt>lock?9.:16.)));
  if(uKick>0.){
    vec3 dr=p-uKc+(vec3(aS.z,aS.w,fract(aS.x*31.7))-.5)*.9; dr=normalize(dr+vec3(0,.12,.22));
    float near=role<1.5?1.:exp(-length(p-uKc)*.35);
    v+=dr*(3.+20.*aS.x*aS.x+7.*fract(aS.y*13.))*uKick*near; lock=0.; if(role<.5) heat=max(heat,uKick*(.35+.65*aS.w*aS.w)); else heat=min(heat,-.35*aS.w);
#ifdef EK
    if((uM.w>.3||uRg>.3)&&role>.5&&role<1.5) heat=(uM.w>.3?.75:.45)+.6*aS.w*aS.w; // güneş patlayınca ateş saçılır
#endif
  }
#ifdef EK
  if(uMus.y>0.&&role>.5&&role<1.5){ vec3 d=p-uC; v+=normalize(d+1e-4)*uMus.y*(1.2+3.2*aS.z*aS.z); } // vuruş
#endif
  // savurma ve tutamın boşalması tek karelik itişlerdir
  if(dot(uGust,uGust)>0.){ float g=role<.5?step(.55,aS.w)*.9:role<1.5?.7+.9*aS.z:.45*aS.w*exp(-length(p-uC)*.25); v+=(uGust+vec3(aS.x-.5,aS.y-.2,aS.z-.5)*length(uGust)*.45)*g; lock*=1.-step(.2,g); }
  if(uPop>0.&&role>.5){ vec3 d=p-uPp; float l=length(d); v+=normalize(d*vec3(1.,.35,1.)+1e-4)*uPop*(4.+9.*aS.z)*exp(-l*.22); }
  if(uHit.w>0.&&role>.5){ vec3 d=p-uHit.xyz; float l=length(d), g=role<1.5?1.:exp(-l*.7); v=v*.3+normalize(d+(aS.xyz-.5)*.7+vec3(0,.12,.1))*uHit.w*(2.5+15.*aS.x*aS.x+5.*aS.z)*g; if(uHot>.5){ if(role<1.5)heat=max(heat,.80+.45*aS.w); else heat=max(heat,g*.8*step(.4,aS.w)); } else heat=-.75*aS.w; }
  v+=acc*uDt;
  p+=v*uDt+(T-Tp)*(role<.5?max(lock,w*smoothstep(.75,1.,uHold)*(1.-shed)*smoothstep(1.6,.5,dist)):lock);
  if(uTrailW>.01&&role>.5&&role<1.5) p+=(J[8]-Q[8])*uTrailW*w*exp(-pow(aS.y,1.15)*7.);
  if(p.y<uFloor-.02){p.y=uFloor-.02; v.y=abs(v.y)*.25; v.xz*=.8;}
  float part16=aH.x>15.5&&aH.x<16.5?1.-smoothstep(.0,.8,aH.y):1.;
  float crack=smoothstep(.30,1.05,.40+.26*(sin(aH.y*8.+aH.x*4.1+uT*1.3)+sin(aH.z*13.+aH.x*2.3-uT*.9)+.6*sin(aH.y*17.-aH.z*21.+aH.x))+hh*.30);
#ifdef EK
  crack=mix(crack,1.02,uFire*.8);
#endif
  float ht=role<.5?hh*crack*w*(part16*.55+.45):0.;
#ifdef EK
  ht*=1.-.42*fla;
#endif
  if(role>.5&&role<1.5){
    float glow=max(max(uMa*(.02+.13*step(.50,aS.x)*step(aS.x,.68)),uTwo*mix(.012+.07*step(.60,aS.x)*step(.5,aS.w)*uDna,.03+.10*uJp*step(aS.z,.5),uJoin)),max(max(jw*.22,uPw*.45*(1.-smoothstep(.10,.42,length(p-uPp)))),max(uWarp*.30,uTrailW*.40*exp(-aS.y*7.))));
#ifdef EK
    glow=max(glow,foam);
    glow*=1.-step(.01,hotr);
#endif
    glow=max(glow,max(uGal*(aS.w<.20?.16*(1.-aS.y):.13*step(.80,fract(aS.z*7.7))*(1.-.6*aS.y)),uInf*.10*step(.80,aS.z))); glow=mix(glow,bh<.5?.05*step(.93,aS.z):bh<1.5?.09*step(.80,aS.z)*step(aS.y,.62):.10,uBall); ht=-glow*w;
#ifdef EK
    if(hotr>.01) ht=hotr*w; if(uRg>.01) ht=max(ht,uRg*w*(1.-uTwo)*(.30+.35*step(.45,aS.w))); // çevredeki halkalar da tutuşur
#endif

  } else if(role>1.5) ht=-uWarp*.25*step(.35,aS.z);
  if(uDrift>.5&&role<1.5) ht=min(ht,-.45*step(.88,aS.w)*(.5+.5*sin(uT*2.3+aS.x*60.)));
  heat+=(ht-heat)*(1.-exp(-uDt*(ht>heat?5.:mix(3.2,1.5,lock))));
  if(dot(pnn,pnn)>.1) tn=normalize(mix(tn,pnn,uBall));
  n=normalize(mix(n,tn,1.-exp(-uDt*14.))+1e-5);
  if(role>1.5) n=normalize(vec3(aS.x-.5,aS.w-.5,aS.z-.5)+1e-4);
  if(!(dot(p,p)<1e6)||!(dot(v,v)<1e8)){ p=vec3((aS.x-.5)*6.,uFloor+.1,(aS.y-.5)*4.); v=vec3(0.); heat=0.; }
  oP=vec4(p,heat); oV=vec4(v,lock); oN=vec4(n,role);
}`;
export const NOP = H + `void main(){}`;

const LIGHT = `
uniform vec3 uCam,uGlow,uTint; uniform float uHeatG,uFocus,uFloor;
vec3 env(vec3 d){
  float up=d.y*.5+.5;
  vec3 c=mix(vec3(.045,.045,.055),vec3(.36,.36,.42),up*up);
  c+=vec3(1.5,1.48,1.55)*smoothstep(.55,.92,dot(d,normalize(vec3(-.55,.75,.45))));
  c+=vec3(1.05,1.0,1.1)*smoothstep(.35,.95,dot(d,normalize(vec3(.25,.35,-1.))));
  c+=vec3(.55,.55,.7)*smoothstep(.75,.97,dot(d,normalize(vec3(.95,.1,.3))));
  return c*mix(vec3(1),vec3(1.15,.62,.42),uHeatG*.65);
}
vec3 ember(float h){ h=clamp(h,0.,1.25); return vec3(1.7,.13,.012)*h*h+vec3(1.95,.86,.17)*pow(max(h-.48,0.)*1.5,2.2); }
float coc(float vz){ float d=vz-uFocus; return clamp(d<0.?(-d-.9)/uFocus*1.75:(d-1.6)/uFocus*.42,0.,1.); }
`;
export const SHARD_V = H + `
in vec3 aM; in vec4 aP,aV,aN,aS;
uniform mat4 uVP; uniform vec3 uCam,uFwd; uniform float uSize,uIceV,uWv; out float vI;
out vec3 vW,vN; out vec4 vD; out float vZ;
void main(){
  vec3 p=aP.xyz, n=normalize(aN.xyz); float sp=length(aV.xyz), lock=aV.w;
  vec3 r=normalize(aS.xyz-.5+1e-4), tg=normalize(cross(n,r)+1e-4);
  float mv=smoothstep(.35,1.6,sp)*(1.-lock*.9);
  vec3 f=normalize(mix(tg,aV.xyz/max(sp,1e-3),mv)+1e-4);
  float sp1=aN.w<.5?uIceV*lock*step(.66,aS.w):0.; vI=aN.w<.5?uIceV:uIceV*.45*aS.z; f=normalize(mix(f,n,sp1)+1e-4);
  vec3 s=normalize(cross(f,mix(r,n,.35+.65*lock))+1e-4), u=cross(s,f);
  float big=.65+.9*aS.w*aS.w; if(aN.w>1.5) big*=.72+2.3*pow(aS.z,9.);
  vec3 q=aM*uSize*big*vec3(1.,.55,1.65+min(sp*.16,4.5)*(1.-lock)+uWv*step(.5,aN.w)*step(aN.w,1.5)*(3.+7.*aS.z)+sp1*(.3+3.4*pow(aS.z,3.)));
  vec3 w=p+s*q.x+u*q.y+f*q.z;
  vW=w; vN=n; vD=vec4(aP.w,lock,aS.y,aN.w); vZ=dot(w-uCam,uFwd);
  gl_Position=uVP*vec4(w,1.);
}`;
export const SHARD_F = H + LIGHT + `
in vec3 vW,vN; in vec4 vD; in float vZ,vI; out vec4 o; uniform float uPl,uRg;
void main(){
  vec3 V=normalize(uCam-vW), F=normalize(cross(dFdx(vW),dFdy(vW)));
  if(dot(F,V)<0.)F=-F;
  vec3 S=vN*mix(-1.,1.,smoothstep(-.60,.0,dot(vN,V)));
  vec3 N=normalize(mix(F,S,.62*vD.y));
  float role=vD.w, t=vD.z;
  vec3 base=role<.5?mix(vec3(.13,.125,.14),vec3(.34,.33,.36),step(.80,t)*.8+t*.25):role<1.5?mix(vec3(.30,.295,.335),vec3(.90,.89,.93),t):mix(vec3(.10,.098,.112),vec3(.66,.65,.70),smoothstep(.55,.98,t));
  base=mix(base,vec3(.36,.56,.72)*(.6+.8*t),vI*.8);
  float fr=pow(1.-max(dot(N,V),0.),4.);
  vec3 refl=env(reflect(-V,N));
  float dif=max(dot(N,normalize(vec3(-.45,.8,.4))),0.)*.75+max(dot(N,normalize(vec3(.3,.3,-1.))),0.)*.9;
  vec3 c=base*(refl*.85+dif*.8+.10)+refl*fr*.55;
  float ao=mix(1.,.45+.55*smoothstep(-.6,.6,vN.y*.5+dot(vN,V)*.6),vD.y);
  ao*=mix(.30,1.,smoothstep(uFloor-.05,uFloor+.8,vW.y));
  c+=vec3(.05,.22,.40)*vI*fr*2.2; c*=ao; c+=vec3(.02,.10,.20)*vI*(1.-ao); float gw=max(-vD.x,0.), fh=max(vD.x,0.)*mix(smoothstep(.40,.60,vD.x),1.,vD.y); c*=1.-.90*smoothstep(0.,.75,fh); vec3 em=ember(fh*mix(1.,.80,step(.5,role))); if(uRg>.001){ float q=clamp(fh,0.,1.25), r1=smoothstep(0.,.40,uRg), r2=smoothstep(.42,.95,uRg); em=mix(em,vec3(1.9,1.05,.34)*pow(q,2.2),r1*.75); em=mix(em,vec3(.05,.30,1.75)*pow(q,1.7)+vec3(.35,.75,.95)*pow(max(q-.72,0.)*1.9,2.),r2*smoothstep(.10,.55,q)); } c+=em+vec3(1.0,.90,.70)*gw*(.75+gw*.7);
  if(role>.5&&role<1.5) c*=mix(1.,(.07+.75*smoothstep(-.30,.85,dot(vN,normalize(vec3(-.62,.55,.56)))))*(.74+.26*sin(t*44.)),uPl); // gezegenin aydınlık ve gölge yüzü, kuşakları
  float fog=smoothstep(uFocus+.6,uFocus+7.,vZ); c=mix(c,uTint,fog*.8);
  o=vec4(c,coc(vZ));
}`;
// iri parçalar: halkalar, küpler, çubuklar
export const DEB_V = H + `
in vec3 aM,aMn; in vec4 aI,aK;
uniform mat4 uVP; uniform vec3 uCam,uFwd,uC; uniform float uT,uPush,uFloor,uForm,uWide,uSpin,uWarp,uCz;
out vec3 vW,vN,vB; out float vZ,vH;
mat3 rot(vec3 a,float g){float c=cos(g),s=sin(g),o=1.-c;return mat3(o*a.x*a.x+c,o*a.x*a.y+a.z*s,o*a.x*a.z-a.y*s,o*a.x*a.y-a.z*s,o*a.y*a.y+c,o*a.y*a.z+a.x*s,o*a.x*a.z+a.y*s,o*a.y*a.z-a.x*s,o*a.z*a.z+c);}
void main(){
  bool gr=aK.w>.5; vec3 p; float an=uT*(.15+aI.w*.5)+aI.x*40.;
  if(gr){ p=vec3((aI.x-.5)*uWide*2.3,uFloor+.03,aI.y*8.6-3.4); an=aI.x*40.; }
  else{
    float a=aI.x*6.2832+uSpin*(.05+.05*aI.w), r=uWide*(.34+.55*aI.y);
    p=vec3(uC.x*.6+cos(a)*r, mix(uFloor+.05,uFloor+.8+aI.z*4.6,smoothstep(.1,1.,uForm)), sin(a)*r*.75);
    p.y+=sin(uT*.6+aI.x*30.)*.12;
  }
  if(uWarp>.001){ float k=fract(aI.y+uT*(.16+.10*aI.w)); p=mix(p,vec3(cos(aI.x*6.2832),sin(aI.x*6.2832),0.)*(1.3+3.*aI.z)+vec3(0,0,mix(-14.,uCz-1.5,k)),uWarp); }
  vec3 d=p-uC; float l=length(d); p+=d/max(l,.2)*uPush*(1.2+3.*aI.w)*(gr?.15:1.);
  mat3 R=rot(normalize(vec3(aI.y-.5,aI.z-.5,aI.w-.5)+.01),an);
  vec3 sc=aK.x*vec3(1.,aK.y,aK.z);
  vec3 w=p+R*(aM*sc); vW=w; vN=R*normalize(aMn/max(sc,1e-3)); vZ=dot(w-uCam,uFwd);
  float k=fract(aI.x*53.); vB=k<.13?vec3(.30,.31,.36):k<.45?vec3(.86,.85,.88):k<.7?vec3(.45,.44,.48):vec3(.07,.07,.08); vH=0.;
  gl_Position=uVP*vec4(w,1.);
}`;
export const DEB_F = H + LIGHT + `
in vec3 vW,vN,vB; in float vZ,vH; out vec4 o;
void main(){
  vec3 V=normalize(uCam-vW),N=normalize(vN); if(dot(N,V)<0.)N=-N;
  float fr=pow(1.-max(dot(N,V),0.),4.); vec3 r=env(reflect(-V,N));
  float d=max(dot(N,normalize(vec3(-.45,.8,.4))),0.)*.8+max(dot(N,normalize(vec3(.3,.3,-1.))),0.)*.5;
  vec3 c=vB*(d+.22+r*.35)+r*(.10+fr*.6);
  c=mix(c,uTint,smoothstep(uFocus+.6,uFocus+7.,vZ)*.8);
  o=vec4(c,coc(vZ));
}`;
export const FS_V = H + `out vec2 u; void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);u=p;gl_Position=vec4(p*2.-1.,.99999,1.);}`;
export const BG_F = H + `
in vec2 u; out vec4 o; uniform vec2 uGl; uniform float uAsp,uT,uHeatG,uFlash,uHor,uFormG,uIceG,uDeep; uniform vec2 uRg;
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 vec4 h=fract(sin(vec4(dot(i,vec2(12.9,78.2)),dot(i+vec2(1,0),vec2(12.9,78.2)),dot(i+vec2(0,1),vec2(12.9,78.2)),dot(i+1.,vec2(12.9,78.2))))*43758.5);
 return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}
void main(){
  vec2 d=(u-uGl)*vec2(uAsp,1.); float r=length(d*vec2(1.,1.1));
  float fog=n2(u*vec2(uAsp,1.)*2.3+vec2(uT*.03,-uT*.02))*.6+n2(u*vec2(uAsp,1.)*5.1-uT*.05)*.4;
  vec3 dk=mix(vec3(.013,.013,.018),vec3(.030,.009,.007),uHeatG), md=mix(vec3(.088,.086,.108),vec3(.165,.040,.016),uHeatG), hi=mix(vec3(.50,.495,.565),vec3(.66,.215,.075),uHeatG);
  dk=mix(dk,vec3(.006,.013,.024),uIceG); md=mix(md,vec3(.030,.082,.135),uIceG); hi=mix(hi,vec3(.34,.56,.70),uIceG);
  float g=exp(-r*r*9.)*(.45+.55*uFormG), wd=exp(-r*r*2.6);
  vec3 c=mix(dk,md,wd*(.72+.5*fog)); c=mix(c,hi,g*(.62+.25*fog));
  c*=1.-.42*sin(3.14159*clamp(uHeatG,0.,1.));
  float fl=smoothstep(uHor+.10,uHor-.12,u.y);
  vec3 fc=mix(dk*.45,md*.50,exp(-d.x*d.x*4.)*smoothstep(-.05,uHor,u.y));
  c=mix(c,fc,fl*(1.-uDeep)); c*=1.-uDeep*(.80-.45*exp(-r*r*14.)); c+=hi*uFlash*exp(-r*r*7.);
  if(uRg.x>.001) { float r2=smoothstep(.42,.95,uRg.x); c=mix(c,vec3(.05,.17,.62)*dot(c,vec3(.55)),r2*.92); c*=1.-uRg.x*(.42+.45*(1.-exp(-r*r*6.))); c+=mix(vec3(.55,.22,.05),vec3(.03,.16,.62),r2)*uRg.x*exp(-r*r*(20.-8.*uRg.y))*(.25+.55*uRg.y); }
  o=vec4(c,.0);
}`;
export const DOWN_F = H + `in vec2 u; out vec4 o; uniform sampler2D a; uniform vec2 px; void main(){vec4 s=texture(a,u+px*vec2(-.5,-.5))+texture(a,u+px*vec2(.5,-.5))+texture(a,u+px*vec2(-.5,.5))+texture(a,u+px*vec2(.5,.5));o=vec4(min(s.rgb*.25,vec3(8.)),s.a*.25);}`;
export const DOF_F = H + `in vec2 u; out vec4 o; uniform sampler2D a; uniform vec2 px; uniform float uR;
void main(){vec4 c=texture(a,u);vec3 s=c.rgb;float w=1.,cc=c.a;
 for(int i=1;i<20;i++){float r=sqrt(float(i)/19.),t=float(i)*2.39996;vec4 q=texture(a,u+vec2(cos(t),sin(t))*r*uR*px);
  float k=smoothstep(r-.25,r+.05,q.a*1.05)*(1.+dot(q.rgb,vec3(.5)));s+=q.rgb*k;w+=k;cc+=q.a*k;}
 o=vec4(s/w,cc/w);}`;
export const POST_F = H + `in vec2 u; out vec4 o; uniform sampler2D a; uniform vec2 px; uniform float uR;
void main(){vec4 c=texture(a,u); float r=uR*(.10+.30*smoothstep(.1,.7,c.a)); vec4 s=c*1.2; float w=1.2;
 for(int i=0;i<8;i++){float t=float(i)*.785398+.3,k=(i%2==0)?1.:.55;s+=texture(a,u+vec2(cos(t),sin(t))*r*k*px);w+=1.;} o=s/w;}`;
export const BRIGHT_F = H + `in vec2 u; out vec4 o; uniform sampler2D a; void main(){vec3 c=texture(a,u).rgb;float l=max(c.r,max(c.g,c.b));o=vec4(c*smoothstep(1.0,2.2,l),1.);}`;
export const BLUR_F = H + `in vec2 u; out vec4 o; uniform sampler2D a; uniform vec2 d; void main(){vec4 c=texture(a,u)*.227;c+=(texture(a,u+d*1.385)+texture(a,u-d*1.385))*.316;c+=(texture(a,u+d*3.231)+texture(a,u-d*3.231))*.0703;o=c;}`;
export const OUT_F = H + `in vec2 u; out vec4 o; uniform sampler2D a,b,c1,c2; uniform float uT,uAsp,uAb; uniform vec2 uGl;
vec3 tm(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
 vec2 q=(u-.5)*uAb; vec4 s=texture(a,u); if(uAb>0.0005){s.r=texture(a,u+q).r;s.b=texture(a,u-q).b;}
 vec2 h=.75/vec2(textureSize(b,0)); vec4 d=.25*(texture(b,u+h)+texture(b,u-h)+texture(b,u+vec2(h.x,-h.y))+texture(b,u-vec2(h.x,-h.y))); float k=smoothstep(.06,.30,max(s.a,d.a));
 vec3 c=mix(s.rgb,d.rgb,k); c+=texture(c1,u).rgb*.55+texture(c2,u).rgb*.75;
 vec2 v=(u-.5)*vec2(min(uAsp,1.4),1.); c*=1.-smoothstep(.28,1.05,length(v))*.72;
 c=pow(tm(c*.95),vec3(1./2.2));
 c+=(fract(sin(dot(u*vec2(913.,717.)+fract(uT),vec2(12.9898,78.233)))*43758.5453)-.5)*.022;
 o=vec4(c,1.);}`;
