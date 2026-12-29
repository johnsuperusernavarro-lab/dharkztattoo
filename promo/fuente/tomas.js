// tomas a 30 cps: cada una devuelve cuerpo + estado por cuadro
const ex=k=>1-Math.pow(1-Math.min(1,Math.max(0,k)),4),mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k),cl=k=>Math.min(1,Math.max(0,k)),su=k=>{k=cl(k);return k*k*(3-2*k)};
const CAL={d:'calavera',z:'pecho',en:[0,127,12],n:[0,0,1],cm:20},ATL='m-atletica-media';
const cam=(a,b,k,fov,r0,r1)=>({p:mix(a.p,b.p,k),o:mix(a.o,b.o,k),fov,roll:r0+(r1-r0)*k});
const n=x=>x.toFixed(4);
exports.T={
 A:{n:60,f:i=>{const g=i<24?-(1-ex(i/24))*Math.PI*2*2.1:0,k=su((i-10)/13),d=Math.max(0,i-24)/36,b=i>=24?Math.exp(-(i-24)/3)*Math.cos((i-24)*.9):0;
  return{o:{cuerpo:ATL,tats:[]},f:{pose:`p.gy=${n(g)};p.bd=[${n(.9*k+.1*b)},${n(.5*k)}];p.ad=${n(1.9*k)};p.cy=${n(-.3*k)};p.cx=${n(.1*k)};p.tw=${n(.2*k)};p.bi=[${n(-.3*k)},${n(.35*k+.1*b)}];p.ai=${n(.5*k)};p.ap=${n(-.05*b)}`,cam:cam({p:[60,60,250],o:[0,110,0]},{p:[26,86,185],o:[1,113,0]},ex(i/22)*.86+d*.14,42,-.25,.1)}}}},
 B:{n:75,f:i=>{const j=i-15,h=j>=0?Math.exp(-j/7)*Math.cos(j*.45):0,k=su((i-30)/18);
  return{o:{cuerpo:ATL,tats:[CAL]},f:{sello:j<0?0:cl(.12+j/26),cierre:j>=0&&j<9?.95:.25,pose:`p.bi=[${n(-.5*k+.5*h)},${n(.5*k+.45*h)}];p.bd=[${n(-.5*k+.5*h)},${n(.5*k+.45*h)}];p.ai=${n(.6*k+.5*h)};p.ad=${n(.6*k+.5*h)};p.pecho=${n(-.1*k-.22*h)};p.cx=${n(j<0?0:.32*h+.38*su((i-24)/10)*(1-su((i-48)/10)))};p.cy=${n(.2*su((i-50)/10))}`,so:su((i-50)/12),
   cam:j<0?cam({p:[0,132,150],o:[0,131,0]},{p:[6,130,95],o:[0,129,0]},su(i/15),40,.1,-.06):cam({p:[6,122,84],o:[0,128,0]},{p:[-38,116,118],o:[1,133,0]},ex(j/26)*.85+j/60*.15,42,.12,-.14)}}}},
 C:{n:30,f:i=>({o:{cuerpo:'f-media-media',pelo:'bob01',tats:[{d:'mariposas',z:'antebrazo-izq',en:[36,96,6],n:[-.8,0,-.6],cm:18}]},f:{so:.6,pose:`p.bi=[${n(.75-.5*(1-ex(i/9)))},.1];p.ai=${n(1.5*ex(i/9))};p.cy=.35;p.cx=.15`,cam:cam({p:[120,90,120],o:[10,110,0]},{p:[40,128,104],o:[24,121,15]},ex(i/8)*.88+i/29*.12,34,-.3,.14)}})},
 D:{n:30,f:i=>({o:{cuerpo:'m-robusta-media',pelo:'short04',tats:[{d:'crisantemo',z:'espalda',en:[0,128,-12],n:[0,0,-1],cm:34}]},f:{pose:`p.bi=[0,${n(.7*ex(i/9))}];p.bd=[0,${n(.7*ex(i/9))}];p.ai=${n(1.1*ex(i/9))};p.ad=${n(1.1*ex(i/9))};p.cy=.7`,cam:cam({p:[-150,60,-90],o:[0,110,0]},{p:[-40,104,-142],o:[0,127,0]},ex(i/8)*.88+i/29*.12,40,.3,-.12)}})},
 F:{n:30,f:i=>({o:{cuerpo:'m-media-media',tats:[{d:'mascaras',z:'muslo-der',en:[-15,66,9],n:[-.35,0,.93],cm:27}]},f:{pose:`p.dx=5;p.cx=.4;p.tw=-.1;p.bi=[0,.3];p.bd=[-.4,.4]`,cam:cam({p:[20,20,150],o:[0,90,0]},{p:[-56,52,92],o:[-9,68,0]},ex(i/8)*.88+i/29*.12,40,-.3,.14)}})},
 G:{n:45,f:i=>{const c=[7,11,16,20],q=Math.min(3,Math.floor(i/9)),a=q?c[q-1]:c[0],r=c[q]-(c[q]-a)*Math.exp(-(i-q*9)/1.3)*Math.cos((i-q*9)*.9);
  return{o:{cuerpo:ATL,tats:[{...CAL,cm:+r.toFixed(1)}]},f:{pose:`p.bi=[-.3,.3];p.bd=[-.3,.3];p.pecho=-.08;p.cx=.3;p.cy=-.15`,so:.4,cam:cam({p:[50,140,110],o:[0,130,0]},{p:[34,122,98],o:[0,131,0]},ex(i/9)*.8+i/44*.2,40,.2,.1)}}}},
 H:{n:60,f:i=>{const k=ex(i/8);return{o:{cuerpo:ATL,tats:[CAL]},f:{so:1,pose:`p.bd=[${n(.95*k)},.45];p.ad=${n(2.0*k)};p.cy=.15;p.cx=.02;p.pecho=-.1;p.tw=-.12;p.bi=[-.4,${n(.55*k)}];p.ai=.9`,cam:cam({p:[-10,70,170],o:[0,122,0]},{p:[-26,92,136],o:[0,126,0]},k*.88+i/59*.12,42,.05,-.1)}}}}
};
