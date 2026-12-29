const L=require('./lib'),{T}=require('./tomas'),fs=require('fs');(async()=>{const {s,url}=await L.sirve(),{b,p}=await L.abre(url+'/modo/cap.html',1080,1920);
for(const a of process.argv.slice(2)){const [k,d,h]=a.split(':'),t=T[k];for(let i=+(d||0);i<(h?+h:t.n);i++){const q=t.f(i);await p.evaluate(o=>prepara(o),q.o);L.guarda(`f/${k}${String(i).padStart(3,'0')}.webp`,await p.evaluate(f=>foto(f),q.f))}}
await b.close();s.close()})()
