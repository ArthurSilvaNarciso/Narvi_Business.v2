import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
const {palavras:PV,planos:PL,cfg}=window.FILME, $=q=>document.querySelector(q);
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), eo=x=>1-Math.pow(1-cl(x),4), ei=x=>Math.pow(cl(x),3), io=x=>{x=cl(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2},
 bk=x=>{x=cl(x);const c=1.9;return x<=0?0:1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)}, mix=(a,b,p)=>a+(b-a)*p, w=i=>PV[i].ini, wf=i=>PV[i].fim;
const rng=s=>()=>(s=s*16807%2147483647)/2147483647;
const SFX=[]; const sfx=(t,n,g=1)=>SFX.push([+t.toFixed(3),n,g]);
// ---------- palco 3D ----------
const R=new T.WebGLRenderer({canvas:$('#gl'),antialias:true,preserveDrawingBuffer:true}); R.setPixelRatio(1); R.setSize(1080,1920,false);
R.toneMapping=T.ACESFilmicToneMapping; R.shadowMap.enabled=true; R.shadowMap.type=T.PCFSoftShadowMap;
const cv=(W,H,f)=>{const c=document.createElement('canvas');c.width=W;c.height=H;f(c.getContext('2d'),W,H);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t};
const M=(c,o={})=>new T.MeshStandardMaterial({color:c,roughness:.6,...o});
const cam=new T.PerspectiveCamera(42,1080/1920,.1,200);
const olha=(x,y,z,a,b,c,fov=42,roll=0)=>{cam.fov=fov;cam.updateProjectionMatrix();cam.position.set(x,y,z);cam.up.set(Math.sin(roll),Math.cos(roll),0);cam.lookAt(a,b,c)};
// Q) mensagens voando na madrugada (gancho)
const Q=(()=>{const s=new T.Scene();s.background=new T.Color('#050b18');s.fog=new T.Fog('#050b18',10,40);
 s.add(new T.HemisphereLight('#bcd4ff','#050b18',1.2));const d=new T.DirectionalLight('#ffffff',2.1);d.position.set(3,6,10);s.add(d);const pl=new T.PointLight('#B8FF4F',90,30);pl.position.set(0,-1,6);s.add(pl);
 const lin=(cor,fundo)=>cv(512,236,(c,W,H)=>{c.fillStyle=fundo;c.fillRect(0,0,W,H);c.fillStyle=cor;[[44,50,400],[44,112,320],[44,174,190]].forEach(([x,y,w])=>{c.beginPath();c.roundRect(x,y,w,30,15);c.fill()})});
 const tB=lin('#c3ccc7','#f4f6f3'),tV=lin('#0b3b26','#B8FF4F');
 const g=new RoundedBoxGeometry(2.6,1.2,.3,4,.14),pg=new T.PlaneGeometry(2.36,1.06);
 const r=rng(31),L=[];for(let i=0;i<42;i++){const v=i===0,grp=new T.Group();const m=new T.Mesh(g,M(v?'#B8FF4F':'#f4f6f3',{roughness:.35,emissive:v?'#4a7a08':'#000000',emissiveIntensity:v?.6:0}));const f=new T.Mesh(pg,new T.MeshBasicMaterial({map:v?tV:tB}));f.position.z=.152;grp.add(m,f);
  L.push({grp,x:(r()-.5)*13,y:(r()-.5)*18,z:-r()*40,v:5+r()*7,ry:(r()-.5)*.7,sp:r()*6});s.add(grp)}
 const sg=new T.BufferGeometry(),sp=[];for(let i=0;i<600;i++)sp.push((r()-.5)*90,(r()-.5)*90,-25-r()*30);sg.setAttribute('position',new T.Float32BufferAttribute(sp,3));s.add(new T.Points(sg,new T.PointsMaterial({color:'#ffffff',size:.14})));
 return lt=>{L.forEach((o,i)=>{if(i===0){const p=eo(lt/1.05);o.grp.position.set(0,mix(-7,-1.5,p)+Math.sin(lt*2)*.08,mix(-16,2.2,p));o.grp.rotation.set(mix(1.1,-.14,p),Math.sin(lt*1.3)*.22,mix(-.7,.06,p));return}
   const z=-40+((o.z+40+lt*o.v)%46);o.grp.position.set(o.x,o.y,z);o.grp.rotation.set(Math.sin(lt+o.sp)*.3,o.ry+Math.sin(lt*.8+o.sp)*.4,Math.sin(lt*.6+o.sp)*.2)});
  olha(Math.sin(lt*.7)*.7,Math.cos(lt*.5)*.4,10-lt*.45,0,-.4,0,50,Math.sin(lt*.9)*.06);R.render(s,cam)}})();
// I) núcleo de inteligência
const I=(()=>{const s=new T.Scene();s.background=new T.Color('#03140d');s.fog=new T.Fog('#03140d',10,36);s.add(new T.HemisphereLight('#c9ffd9','#020b07',.9));const pl=new T.PointLight('#B8FF4F',200,30);pl.position.set(0,0,3.5);s.add(pl);const d=new T.DirectionalLight('#ffffff',1.6);d.position.set(-4,6,8);s.add(d);
 const nu=new T.Mesh(new T.IcosahedronGeometry(1.5,1),M('#1FAF5A',{emissive:'#7fd12a',emissiveIntensity:.5,roughness:.25,metalness:.3,flatShading:true}));s.add(nu);
 const ca=new T.Mesh(new T.IcosahedronGeometry(2.3,1),new T.MeshBasicMaterial({color:'#B8FF4F',wireframe:true,transparent:true,opacity:.5}));s.add(ca);
 const an=[0,1,2].map(i=>{const m=new T.Mesh(new T.TorusGeometry(3.1+i*.75,.04,8,180),new T.MeshBasicMaterial({color:i===1?'#ffffff':'#B8FF4F',transparent:true,opacity:.75}));m.rotation.set(1.2+i*.5,i*.8,0);s.add(m);return m});
 const r=rng(7),n=280,im=new T.InstancedMesh(new T.BoxGeometry(.08,.08,.08),new T.MeshBasicMaterial({color:'#e4ffe6'}),n),mt=new T.Matrix4(),PP=[...Array(n)].map(()=>[r()*6.28,(r()-.5)*3,3+r()*5,.2+r()*.8]);s.add(im);
 const gr=new T.GridHelper(90,70,'#1c6b45','#0d3a25');gr.position.y=-5;s.add(gr);
 return lt=>{nu.scale.setScalar(bk(lt/.6));nu.rotation.set(lt*.6,lt*.9,0);ca.scale.setScalar(.6+.4*eo(lt/.8));ca.rotation.set(-lt*.3,-lt*.4,0);an.forEach((m,i)=>{m.rotation.z=lt*(i%2?-.7:.5);m.scale.setScalar(Math.max(.01,eo((lt-.1*i)/.7)))});pl.intensity=160+80*Math.sin(lt*6);
  PP.forEach((q,i)=>{const a=q[0]+lt*q[3],R2=q[2]*eo(lt/1.2);mt.makeTranslation(Math.cos(a)*R2,q[1]+Math.sin(lt+i)*.2,Math.sin(a)*R2);im.setMatrixAt(i,mt)});im.instanceMatrix.needsUpdate=true;
  olha(Math.sin(lt*.5)*2,1-lt*.12,mix(18,14,eo(lt/2.5)),0,-1.6,0,44,Math.sin(lt*.4)*.05);R.render(s,cam)}})();
// ---------- peças DOM ----------
const lupa='<svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="#1a5b39" stroke-width="2.8" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg>',
 ok='<svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="#07130C" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path class="tk" d="M5 12.5l4.6 4.6L19 7.5"/></svg>',cor='<svg viewBox="0 0 24 22" width="100%" height="100%"><path fill="#FF3355" d="M12 21C5 15.4 1 11.700 1 7A6 6 0 0 1 12 3.800 6 6 0 0 1 23 7c0 4.700-4 8.400-11 14z"/></svg>';
const fone=(h,cls='')=>`<div class="ph ${cls}">${[...Array(9)].map((_,i)=>`<div class="lat" style="transform:translateZ(${-i*5-1}px)"></div>`).join('')}<div class="cara"><div class="tela">${h}<div class="ilha"></div><div class="luz"></div></div></div></div>`;
const kt=(txt,cor,y,tam,wi,op={})=>({txt,cor,y,tam,wi,...op});
const TX=(l)=>l.map(o=>`<div class="k ${o.cor}" style="top:${o.y}px;font-size:${o.tam}px">${o.txt}</div>`).join('');
const slam=(el,l,t)=>l.forEach((o,i)=>{const e=el.querySelectorAll('.k')[i],q=t-(o.t!==undefined?o.t:w(o.wi)-.03),p=cl(q/.17);e.style.opacity=q<0?0:1;const s=mix(o.de||2.1,1,eo(p))*(1+Math.max(0,q)*.022);e.style.transform=`translate(${o.x||0}px,${(1-eo(p))*(o.dy||0)}px) rotate(${(o.r||0)+(1-eo(p))*(o.dr||0)}deg) scale(${s})`;e.style.filter=p<1&&q>=0?`blur(${(1-p)*16}px)`:'none'});
const F={}; // tipos de plano: monta(c)->html ; anda(el,lt,t,d,c)
const giro=(p,x,y,z,ty=0,s=1,tx=0)=>p.style.transform=`translate(${tx}px,${ty}px) scale(${s}) rotateX(${x}deg) rotateY(${y}deg) rotateZ(${z}deg)`;
const luz=(p,a)=>p.querySelector('.luz').style.background=`linear-gradient(${115+a}deg,transparent ${20+a}%,rgba(255,255,255,.26) ${30+a}%,transparent ${42+a}%)`;
// ---------- reel 02: atendimento com IA no WhatsApp ----------
{const st=document.createElement('style');st.textContent=`
.ct{position:absolute;inset:0;background:#ebe5da}.ct .hd{position:absolute;left:0;right:0;top:0;height:210px;background:#0b3b26;color:#fff;display:flex;align-items:flex-end;padding:0 32px 28px;gap:22px;font-weight:800;font-stretch:108%;font-size:36px;line-height:1.05}
.ct .hd i{width:80px;height:80px;border-radius:50%;background:#B8FF4F;flex:none;display:grid;place-items:center;font-style:normal;color:#0b3b26;font-size:34px}.ct .hd small{display:block;font-weight:600;font-size:24px;opacity:.75;margin-top:6px}
.mb{position:absolute;max-width:490px;padding:22px 28px 14px;border-radius:32px;font-weight:600;font-size:34px;line-height:1.2;color:#14201a;background:#fff;box-shadow:0 3px 0 rgba(0,0,0,.07);opacity:0}
.mb.eu{right:24px;background:#d6f5c2;border-bottom-right-radius:8px}.mb.ele{left:24px;border-bottom-left-radius:8px}.mb s{display:block;text-decoration:none;text-align:right;font-size:21px;color:#6b776f;margin-top:4px;font-weight:600}
.mb .ln{display:flex;justify-content:space-between;align-items:center;padding:14px 0;border-top:2px solid #e3e8e4;font-size:31px}.mb .ln u{display:inline-block;width:110px;height:22px;border-radius:11px;background:#c9d3cc}
.dig{position:absolute;right:24px;padding:24px 30px;border-radius:32px;background:#d6f5c2;display:flex;gap:10px;opacity:0}.dig b{width:16px;height:16px;border-radius:50%;background:#4c7a5c}
.chip{position:absolute;left:0;top:0;padding:24px 40px;border-radius:50px;background:#fff;color:#3d4a42;font-weight:750;font-stretch:108%;font-size:44px;white-space:nowrap;box-shadow:0 8px 0 rgba(7,19,12,.12)}
.chip.vip{background:#07130C;color:#B8FF4F}
.sol{position:absolute;left:340px;width:400px;height:400px;border-radius:50%;background:radial-gradient(circle,#fff6c9,#ffc451 55%,#ff9a3c);box-shadow:0 0 160px 60px rgba(255,180,80,.55)}
.stamp{position:absolute;left:70px;right:70px;top:1180px;border:16px solid #e0262b;color:#e0262b;border-radius:30px;text-align:center;font-weight:900;font-stretch:125%;font-size:104px;line-height:1;padding:34px 0 26px;text-transform:uppercase;letter-spacing:-.03em;background:rgba(255,255,255,.88);opacity:0}
.zz{position:absolute;font-weight:900;color:#B8FF4F;font-stretch:125%}`;document.head.appendChild(st)}
const chat=(nome,sub,ini,msgs)=>`<div class="ct"><div class="hd"><i>${ini}</i><div>${nome}<small>${sub}</small></div></div>${msgs}</div>`;
const mb=(lado,top,txt,hora)=>`<div class="mb ${lado}" style="top:${top}px">${txt}<s>${hora}${lado==='eu'?' ✓✓':''}</s></div>`;
const surge=(el,sel,ts,t)=>el.querySelectorAll(sel).forEach((o,i)=>{const z=ts[i],p=bk((t-z)/.28);o.style.opacity=t<z?0:cl(p*3);o.style.transformOrigin=o.classList.contains('eu')?'100% 100%':'0 100%';o.style.transform=`translateY(${(1-p)*60}px) scale(${mix(.6,1,p)})`});
const fundoNoite=`<div style="position:absolute;inset:0;background:radial-gradient(80% 60% at 50% 40%,#13284a,#050b18 75%)"></div>${[...Array(60)].map((_,i)=>{const r=rng(i*13+3);r();return`<div style="position:absolute;left:${r()*1080}px;top:${r()*1920}px;width:${3+r()*5}px;height:${3+r()*5}px;border-radius:50%;background:#fff;opacity:${.3+r()*.6}"></div>`}).join('')}`;
F.corrida={gl:1,h:c=>`<div style="position:absolute;left:0;right:0;top:0;height:1100px;background:linear-gradient(rgba(5,11,24,.92) 55%,transparent)"></div>`+TX(c.tx=[kt('Seu concorrente','br',300,112,0,{de:1.5}),kt('respondeu','lm',450,224,2,{de:2.2}),kt('primeiro','br',680,196,3,{de:2.8,dr:-6})]),
 a(el,lt,t,d,c){Q(lt);$('#gl').style.filter=`brightness(${mix(1.7,1,eo(lt/.3))})`;slam(el,c.tx,t)}};
F.dorme={h:c=>fundoNoite+`<div style="position:absolute;left:640px;top:250px;width:250px;height:250px;border-radius:50%;box-shadow:-46px 26px 0 0 #f3f0d8"></div>${['z','z','Z'].map((z,i)=>`<div class="zz" style="font-size:${90+i*50}px">${z}</div>`).join('')}`+TX(c.tx=[kt('E ele tava','br',760,150,4,{de:1.5}),kt('dormindo','lm',960,236,7,{de:2.5,dr:5})]),
 a(el,lt,t,d,c){slam(el,c.tx,t);el.querySelectorAll('.zz').forEach((o,i)=>{const q=(lt*.8+i*.33)%1;o.style.opacity=Math.sin(q*Math.PI);o.style.transform=`translate(${180+i*60+Math.sin(lt*3+i)*30}px,${600-q*260-i*90}px) rotate(${-12+i*8}deg)`})}};
F.noite={h:c=>fundoNoite+fone(chat('Cliente','online','C',mb('ele',260,'Oi! Tem horário amanhã?','23:02')))+TX(c.tx=[kt('Onze da noite','br',215,118,8,{de:1.6})]),
 a(el,lt,t,d,c){const f=el.querySelector('.ph'),p=eo(lt/.7);giro(f,mix(40,6,p),mix(-50,12,p)-lt*4,mix(-14,-3,p),mix(1000,110,p),mix(.5,.88,p));luz(f,lt*26-20);surge(el,'.mb',[w(12)],t);slam(el,c.tx,t)}};
F.manha={h:c=>`<div class="ceu" style="position:absolute;inset:0"></div><div class="sol"></div>`+TX(c.tx=[kt('Você só vê','pt',330,140,17,{de:1.5}),kt('de manhã','pt',490,214,20,{de:2})])+`<div class="mb ele" style="left:90px;top:820px;font-size:46px;max-width:760px;padding:30px 40px 18px">Deixa, já marquei com outro.<s>07:41</s></div><div class="stamp">marcou com outro</div>`,
 a(el,lt,t,d,c){const p=eo(lt/2.2);el.querySelector('.ceu').style.background=`linear-gradient(#${['1d3557','f7b267'][0]} 0%,#f4a259 ${mix(10,60,p)}%,#ffe8c2 100%)`;el.querySelector('.sol').style.top=mix(1700,1250,p)+'px';slam(el,c.tx,t);surge(el,'.mb',[w(22)-.05],t);
  const s=el.querySelector('.stamp'),q=t-w(24)+.03,e=cl(q/.16);s.style.opacity=q<0?0:1;s.style.transform=`rotate(-6deg) scale(${mix(2.4,1,eo(e))})`}};
F.ia={gl:1,h:c=>TX(c.tx=[kt('Quem respondeu','br',200,118,28,{de:1.6}),kt('IA','br',1180,430,32,{de:3,dr:-6}),kt('no WhatsApp','lm',1560,126,34,{de:1.8})]),
 a(el,lt,t,d,c){I(lt);$('#gl').style.filter=`brightness(${mix(.2,1,eo(lt/.45))})`;slam(el,c.tx,t);const e=el.querySelectorAll('.k')[1];e.style.textShadow='0 10px 0 #0b3b26,0 0 60px rgba(184,255,79,.7)'}};
F.chat={h:c=>`<div style="position:absolute;inset:0;background:#DDE8DC"></div><div class="bol" style="position:absolute;width:1400px;height:1400px;border-radius:50%;background:#B8FF4F;left:-160px;top:260px"></div>`+fone(chat('Seu negócio','online agora','N',mb('ele',250,'Oi! Tem horário amanhã?','23:02')+'<div class="dig" style="top:410px"><b></b><b></b><b></b></div>'+mb('eu',410,'Tem sim! Prefere manhã ou tarde?','23:02')+mb('eu',590,'<b style="font-size:33px">Serviços e preços</b><div class="ln">Corte <u></u></div><div class="ln">Barba <u></u></div><div class="ln">Corte + barba <u></u></div>','23:02')+mb('eu',1000,'<b style="color:#0b3b26">✓ Horário marcado</b><br>Amanhã, de manhã','23:03')))+'<div style="position:absolute;right:56px;top:140px;font-weight:700;font-size:28px;color:#33483b">simulação</div>',
 a(el,lt,t,d,c){const f=el.querySelector('.ph'),p=eo(lt/.6);giro(f,mix(30,7,p),mix(60,-14,p)+lt*3,mix(10,2,p),mix(1000,-30,p),mix(.6,.92,p));luz(f,lt*20-30);el.querySelector('.bol').style.transform=`scale(${.6+eo(lt/.8)*.45+Math.sin(lt*2)*.02})`;
  const dg=el.querySelector('.dig');dg.style.opacity=t>w(36)-.15&&t<w(37)-.05?1:0;dg.querySelectorAll('b').forEach((b,i)=>b.style.transform=`translateY(${Math.sin(t*14-i)*6}px)`);
  surge(el,'.mb',[-9,w(37)-.05,w(39)-.05,w(44)-.05],t)}};
F.filtro={h:c=>`<div style="position:absolute;inset:0;background:#B8FF4F"></div><svg viewBox="0 0 1080 1920" style="position:absolute;inset:0"><path d="M150 930H930L640 1260V1420H440V1260Z" fill="#a3ee35" stroke="#07130C" stroke-width="12" stroke-linejoin="round"/></svg>${['Só olhando','Quanto custa?','Vou ver depois','Tem desconto?','Quero fechar!'].map((x,i)=>`<div class="chip ${i===4?'vip':''}">${x}</div>`).join('')}<div class="chk" style="left:340px;top:1560px"><u>${ok}</u>Você</div>`+TX(c.tx=[kt('Só quem','pt',330,170,50,{de:1.6}),kt('quer fechar','pt',520,186,53,{de:2.3,dr:-5})]),
 a(el,lt,t,d,c){slam(el,c.tx,t);const X=[120,560,90,600,300],S=[-1,1,-1,1,0];el.querySelectorAll('.chip').forEach((o,i)=>{const q=lt-.05-i*.16;if(q<0){o.style.opacity=0;return}o.style.opacity=1;
   if(i<4){const a=cl(q/.45),b=cl((q-.45)/.5);o.style.transform=`translate(${X[i]+S[i]*eo(b)*700}px,${mix(-120,800,ei(a)*.6+eo(a)*.4)-b*200}px) rotate(${S[i]*b*40}deg)`;o.style.opacity=1-b}
   else{const a=cl(q/.5),b=cl((t-w(53))/.4);o.style.transform=`translate(${X[i]}px,${mix(-120,800,eo(a))+eo(b)*560}px) scale(${1+.15*Math.sin(b*Math.PI)})`}});
  const k=el.querySelector('.chk'),z=w(53)+.3,q=bk((t-z)/.28);k.style.opacity=t<z?0:1;k.style.transform=`scale(${mix(.6,1,q)})`;const tk=k.querySelector('.tk');tk.style.strokeDasharray=22;tk.style.strokeDashoffset=22*(1-eo((t-z-.12)/.2))}};
F.nichos={h:c=>`<div style="position:absolute;inset:0;background:#07130C"></div><div class="rep" style="position:absolute;inset:-400px;transform:rotate(-12deg);background:repeating-linear-gradient(90deg,transparent 0 60px,rgba(184,255,79,.07) 60px 64px)"></div>`+TX(c.tx=[kt('Serve pra','lm',230,118,55),kt('clínica','br',420,164,57,{r:-3}),kt('salão','br',630,164,58,{r:3}),kt('oficina','br',840,164,59,{r:-3}),kt('loja','br',1050,164,60,{r:3}),kt('marcenaria','lm',1280,176,62,{de:2.6,r:-3})]),
 a(el,lt,t,d,c){el.querySelector('.rep').style.transform=`rotate(-12deg) translateX(${-lt*240}px)`;slam(el,c.tx,t)}};
F.previa={h:c=>`<div style="position:absolute;inset:0;background:#E4EADF"></div><div class="bol" style="position:absolute;width:1500px;height:900px;border-radius:120px;background:#1FAF5A;left:-210px;top:760px"></div>`+fone(chat('Sua empresa','prévia do atendimento','S',mb('eu',250,'Oi! Aqui é o atendimento da sua empresa.','agora')+mb('ele',470,'Vocês abrem sábado?','agora')+mb('eu',630,'Abrimos sim! Quer marcar um horário?','agora')))+`<div class="chk" style="left:56px;top:330px"><u>${ok}</u>Prévia grátis</div><div class="chk" style="right:56px;top:1270px;background:#07130C"><u>${ok}</u>Com as suas respostas</div>`,
 a(el,lt,t,d,c){const f=el.querySelector('.ph'),p=eo(lt/.55);giro(f,mix(30,8,p),mix(-70,15,p)-lt*7,mix(16,-4,p),mix(1100,-20,p),mix(.7,.94,p)+lt*.015);luz(f,lt*26-20);el.querySelector('.bol').style.transform=`rotate(${-12+lt*4}deg)`;
  surge(el,'.mb',[w(64)-.1,w(68)-.05,w(72)-.05],t);el.querySelectorAll('.chk').forEach((o,i)=>{const z=[w(67)-.05,w(73)-.05][i],q=bk((t-z)/.28);o.style.opacity=t<z?0:1;o.style.transform=`translateX(${(1-q)*(i?500:-500)}px) scale(${mix(.7,1,q)}) rotate(${i?3:-3}deg)`;const k=o.querySelector('.tk');k.style.strokeDasharray=22;k.style.strokeDashoffset=22*(1-eo((t-z-.14)/.22))})}};
F.cta={h:c=>`<div style="position:absolute;inset:0;background:radial-gradient(80% 55% at 50% 40%,#0f6b43,#052416 80%)"></div><svg viewBox="0 0 1080 1920" style="position:absolute;inset:0"><path class="sobe" d="M-20 1500L120 1430 210 1470 330 1290 420 1340 560 1090 650 1150 790 830 880 900 1100 470" fill="none" stroke="#B8FF4F" stroke-width="16" stroke-linejoin="round" stroke-opacity=".34" pathLength="100" stroke-dasharray="100"/></svg>`+TX(c.tx=[kt('Comenta','br',330,206,75,{de:1.7}),kt(c.palavra,'lm',530,316,76,{de:2.6,dr:5})])+`<div class="cx"><span class="q"></span><span class="cur" style="height:70px;width:6px;background:#0b3b26"></span><div class="env"><svg width="54" height="54" viewBox="0 0 24 24" fill="none" stroke="#B8FF4F" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5.500 11.500 12 5l6.500 6.500"/></svg></div></div><img class="mas" src="assets/mascote.webp" style="position:absolute;left:310px;top:1130px;width:500px">`,
 a(el,lt,t,d,c){slam(el,c.tx,t);el.querySelector('.sobe').style.strokeDashoffset=100*(1-eo(lt/1.5));const n=Math.floor(cl((t-w(76)-.1)/.42)*c.palavra.length);el.querySelector('.cx .q').textContent=c.palavra.slice(0,n);el.querySelector('.cur').style.opacity=(t*3%1)<.6?1:0;const p=bk((lt-.1)/.35),e=cl((t-w(80))/.22);el.querySelector('.cx').style.transform=`translateY(${(1-p)*300}px) scale(${mix(.8,1,p)})`;el.querySelector('.cx').style.opacity=cl(p*2);el.querySelector('.env').style.transform=`scale(${1+.35*Math.sin(e*Math.PI)+.06*Math.max(0,Math.sin(t*9))})`;
  const m=bk((lt-.3)/.5);el.querySelector('.mas').style.transform=`translateY(${(1-m)*900+Math.sin(lt*3)*10}px) rotate(${Math.sin(lt*2.2)*2.4}deg)`}};
// ---------- montagem ----------
PL.forEach((p,i)=>{p.d=p.fim-p.ini;if(i)p.durAnt=PL[i-1].d;const e=document.createElement('div');e.className='s';e.innerHTML=F[p.tipo].h(p);$('#cenas').appendChild(e);p.el=e});
[0,1,2].forEach(i=>{const s=document.createElement('div');s.className='slab';s.style.background=['#0B3B26','#B8FF4F','#fff'][i];$('#wipe').appendChild(s)});
const slabs=[...document.querySelectorAll('.slab')];
const grupos=[];{let g=[];PV.forEach((x,i)=>{g.push(i);const n=g.map(j=>PV[j].w).join(' ').length;if(/[.,!?:]$/.test(x.w)||g.length>=3||n>15){grupos.push(g);g=[]}});if(g.length)grupos.push(g)}
document.fonts.load('900 40px Arc').then(()=>{document.querySelectorAll('.k').forEach(e=>{const g=document.createRange();g.selectNodeContents(e);const W=e.offsetWidth&&(()=>{const o=document.createElement('span');o.style.cssText='position:absolute;visibility:hidden;white-space:nowrap;font:'+getComputedStyle(e).font+';font-stretch:125%;letter-spacing:-.035em;text-transform:uppercase';o.textContent=e.textContent;document.body.appendChild(o);const v=o.offsetWidth;o.remove();return v})();const f=parseFloat(e.style.fontSize);if(W>950)e.style.fontSize=f*950/W+'px'});window.PRONTO=1});
let ult=-1;
window.render=t=>{let i=PL.findIndex(p=>t<p.fim);if(i<0)i=PL.length-1;const p=PL[i],lt=t-p.ini,rest=p.fim-t,G=$('#gl');
 if(i!==ult){PL.forEach((q,j)=>q.el.style.visibility=j===i?'visible':'hidden');ult=i}
 G.style.visibility=F[p.tipo].gl?'visible':'hidden';G.style.filter='none';G.style.transform='none';G.style.clipPath='none';
 F[p.tipo].a(p.el,lt,t,p.d,p);
 // transições
 const pal=$('#palco'),nx=PL[i+1],D1=.13,D2=.24;let tr='',bx=0,by=0,fl=0,rgb=0;const en=p.tr,sa=nx&&nx.tr,e=1-eo(lt/D2),s=ei(1-rest/D1);
 if(en==='chicote'&&lt<D2){tr+=`translateX(${e*760}px) `;bx=e*70}if(sa==='chicote'&&rest<D1){tr+=`translateX(${-s*760}px) `;bx=s*70}
 if(en==='sobe'&&lt<D2){tr+=`translateY(${e*1000}px) `;by=e*80}if(sa==='sobe'&&rest<D1){tr+=`translateY(${-s*1000}px) `;by=s*80}
 if(en==='zoom'&&lt<D2){tr+=`scale(${1-.45*e}) `;bx=by=e*14}if(sa==='zoom'&&rest<D1){tr+=`scale(${1+s*1.7}) rotate(${s*4}deg) `;bx=by=s*22}
 if(en==='soco'&&lt<.3){const q=1-eo(lt/.3);tr+=`scale(${1+q*.28}) rotate(${q*-3}deg) `;fl=.75*cl(1-lt*11)}
 if(en==='glitch'&&lt<.3){rgb=(1-lt/.3)*46*(Math.sin(lt*210)>-.3?1:-.6);tr+=`translateX(${Math.sin(lt*170)*26*(1-lt/.3)}px) `}
 const im=(p.imp||[]).reduce((a,k)=>{const q=t-w(k);return q>=0&&q<.26?Math.max(a,1-q/.26):a},0);if(im){tr+=`translate(${Math.sin(t*140)*16*im}px,${Math.cos(t*120)*18*im}px) scale(${1+.045*im}) `;if(!rgb)rgb=im*9}
 pal.style.transform=tr||'none';if(bx>.6||by>.6){$('#mbg').setAttribute('stdDeviation',`${bx.toFixed(1)} ${by.toFixed(1)}`);pal.style.filter='url(#mb)'}else if(Math.abs(rgb)>1){$('#ro').setAttribute('dx',rgb);$('#go').setAttribute('dx',-rgb);pal.style.filter='url(#rgb)'}else pal.style.filter='none';
 $('#fl').style.opacity=fl;
 // lâminas: cruzam a tela por cima do corte
 let z=null;if(en==='laminas'&&lt<.36)z=lt;if(sa==='laminas'&&rest<.22)z=-rest;slabs.forEach((b,k)=>{if(z===null){b.style.display='none';return}b.style.display='block';const q=(z+.22-k*.035)/.5;b.style.width='1500px';b.style.transform=`translateX(${mix(1500,-2300,io(q))}px) skewX(-14deg)`});
 // legenda
 const L=$('#leg'),gr=p.leg&&grupos.find(g=>t>=w(g[0])-.04&&t<(PV[g[g.length-1]+1]?w(g[g.length-1]+1)-.04:1e9)&&w(g[0])>=p.ini-.15);if(gr){const cur=gr.filter(j=>t>=w(j)-.03).pop(),q=cl((t-w(gr[0])+.04)/.12);L.innerHTML=gr.map(j=>`<span class="${j===cur?'on':''}">${PV[j].w.replace(/[.,!:]$/,'')}</span>`).join(' ');L.style.opacity=1;L.style.transform=`translateY(${(1-eo(q))*34}px) scale(${mix(.88,1,bk(q))})`;L.className=p.escura?'esc':'';L.style.top=(p.legY||1500)+'px'}else L.style.opacity=0;
 const cla=p.escura||p.tipo==='filtro';$('#marca').className=cla?'esc':'';$('#vin').style.opacity=cla?.12:1;$('#marca').style.opacity=['corrida','dorme'].includes(p.tipo)?0:1};
// ---------- efeitos sonoros (tempo, nome, volume) ----------
PL.forEach((p,i)=>{if(i){const n={chicote:'whoosh',sobe:'whoosh',zoom:'suga',soco:'boom',glitch:'glitch',laminas:'laminas'}[p.tr];if(n)sfx(p.ini-({whoosh:.16,suga:.28,laminas:.2}[n]||0),n)}(p.imp||[]).forEach(k=>sfx(w(k)-.02,'hit'));
 if(p.tipo==='corrida'){sfx(0,'boom',1);[.15,.4,.62,.9].forEach((x,k)=>sfx(x,'msg',.35+.1*k))}if(p.tipo==='dorme')sfx(p.ini,'scratch',.9);
 if(p.tipo==='noite'){sfx(p.ini+.4,'clique',.6);sfx(w(12),'msg',.9)}if(p.tipo==='manha'){sfx(w(22)-.05,'msg',.8);sfx(w(24)-.03,'boom',.9)}
 if(p.tipo==='ia'){sfx(p.ini+.05,'liga',.9);sfx(p.ini+.1,'desfaz',.5)}
 if(p.tipo==='chat'){sfx(w(37)-.05,'msg',.9);sfx(w(39)-.05,'pop',.7);sfx(w(44)-.05,'certo',.9)}
 if(p.tipo==='filtro'){[0,1,2,3,4].forEach(k=>sfx(p.ini+.05+k*.16,'pop',.45));sfx(w(53)+.3,'certo',.8)}
 if(p.tipo==='nichos')[57,58,59,60].forEach(k=>sfx(w(k)-.02,'tecla',1.2));
 if(p.tipo==='previa'){[w(64)-.1,w(68)-.05,w(72)-.05].forEach(x=>sfx(x,'msg',.7));sfx(w(67)-.05,'certo',.8);sfx(w(73)-.05,'certo',.8)}
 if(p.tipo==='cta'){for(let k=0;k<p.palavra.length;k++)sfx(w(76)+.1+k*.07,'tecla',.8);sfx(w(80)+.02,'envia',1);sfx(p.ini+.4,'pop',.5)}});
window.SFX=SFX;window.DUR=PL[PL.length-1].fim;
