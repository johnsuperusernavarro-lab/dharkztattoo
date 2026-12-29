// Pantallas reales del sitio en un teléfono; guarda también dónde se toca
const L=require('./lib'),fs=require('fs');(async()=>{const {chromium}=require('playwright');const {s,url}=await L.sirve();const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2.5,hasTouch:true,isMobile:true});const p=await c.newPage();const T={};
const f=async n=>{await p.screenshot({path:`pant/${n}.png`})},toca=async(n,l)=>{const r=await l.boundingBox();T[n]=[(r.x+r.width/2)/390,(r.y+r.height/2)/844];};
fs.mkdirSync('pant',{recursive:true});await p.goto(url+'/index.html');await p.waitForTimeout(2000);await f('inicio');
await p.evaluate(()=>document.querySelector('.trabajos').scrollIntoView({behavior:'instant'}));await p.waitForTimeout(1500);await f('trabajos');
await p.evaluate(()=>document.querySelector('.cita').scrollIntoView({behavior:'instant'}));await p.waitForTimeout(1200);await p.getByRole('button',{name:'Empezar'}).click();await p.waitForTimeout(900);
const op=t=>p.locator('#form label.op:visible',{hasText:new RegExp('^\\s*'+t)}).first();
let i=1;for(const t of ['Calaveras','Pecho','Grande']){const o=op(t);await o.scrollIntoViewIfNeeded();await p.waitForTimeout(250);await toca('p'+i,o);await f(`p${i}a`);await p.evaluate(()=>{window.__st=window.setTimeout;window.setTimeout=(f,ms,...a)=>window.__st(f,Math.max(ms,1500),...a)});await o.click();await p.waitForTimeout(500);await f(`p${i}b`);await p.evaluate(()=>{window.setTimeout=window.__st});
 if(i===1)await p.locator('button:visible',{hasText:'Continuar'}).click();await p.waitForTimeout(i===1?800:1900);i++}
await toca('p4',op('Fin de semana'));await f('p4a');await op('Fin de semana').click();await p.waitForTimeout(350);await p.locator('#horas label.op',{hasText:'Tarde'}).click();await p.waitForTimeout(250);await f('p4b');await p.waitForTimeout(1200);
const co=p.locator('button:visible',{hasText:'Continuar'});if(await co.count())await co.first().click();await p.waitForTimeout(900);
const n=p.locator('#form input[type=text]:visible, #form input#nombre:visible').first();if(await n.count())await n.fill('Andrea');await p.waitForTimeout(400);await f('p5a');
const w=p.locator('a:visible,button:visible',{hasText:'Enviar por WhatsApp'}).first();if(await w.count())await toca('p5',w);
fs.writeFileSync('pant/toques.json',JSON.stringify(T));console.log(JSON.stringify(T));await b.close();s.close()})()
