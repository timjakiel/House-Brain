'use strict';
const VERSION=10;
// House Brain. Everything about the house lives in this phone's storage (IndexedDB), never in these files.
{
const $=i=>document.getElementById(i);
const el=(t,a={},...k)=>{const e=document.createElement(t);for(const[n,v]of Object.entries(a)){if(v==null||v===false)continue;if(n==='on')e.onclick=v;else if(n in e&&n!=='list'&&typeof v!=='string')e[n]=v;else if(n==='value')e.value=v;else e.setAttribute(n==='cls'?'class':n,v===true?'':v)}e.append(...k.flat().filter(x=>x!=null&&x!==false));return e};
const svg=(d,s=22,fill)=>{const e=document.createElementNS('http://www.w3.org/2000/svg','svg');for(const[k,v]of Object.entries({width:s,height:s,viewBox:'0 0 24 24',fill:fill?'currentColor':'none',stroke:fill?'none':'currentColor','stroke-width':2,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'}))e.setAttribute(k,v);const p=document.createElementNS(e.namespaceURI,'path');p.setAttribute('d',d);e.append(p);return e};
const I={find:'M11 4a7 7 0 1 0 0 14a7 7 0 0 0 0-14M16.500 16.500L21 21',cam:'M3 8h4l2-3h6l2 3h4v11H3zM12 9.500a3.500 3.500 0 1 0 0 7a3.500 3.500 0 0 0 0-7',home:'M12 3L3 10.500V21h18V10.500z',stuff:'M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9',log:'M6 3h12v18H6zM9 8h6M9 12h6M9 16h4',more:'M5 12h.01M12 12h.01M19 12h.01',back:'M15 5l-7 7 7 7',go:'M9 5l7 7-7 7'};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const pad=n=>String(n).padStart(2,'0'),iso=(d=new Date())=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const day=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)},nice=s=>day(s).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
const gap=s=>Math.round((day(s)-day(iso()))/864e5);
// ---------- Storage ----------
let dbp;const DB=()=>dbp||(dbp=new Promise((ok,no)=>{const r=indexedDB.open('house-brain',1);r.onupgradeneeded=()=>{r.result.createObjectStore('kv');r.result.createObjectStore('photos')};r.onsuccess=()=>{r.result.onclose=()=>dbp=null;ok(r.result)};r.onerror=()=>{dbp=null;no(r.error)}}));
const tx=async(s,m,f)=>{const d=await DB();return new Promise((ok,no)=>{const t=d.transaction(s,m);const r=f(t);t.oncomplete=()=>ok(r&&'result'in r?r.result:undefined);t.onerror=t.onabort=()=>no(t.error)})};
const getPhoto=id=>tx('photos','readonly',t=>t.objectStore('photos').get(id));
let H=null;
const save=async()=>{H.updated=Date.now();try{await tx('kv','readwrite',t=>t.objectStore('kv').put(H,'house'));return true}catch(e){toast('That didn’t save. Your phone may be out of space.');return false}};
// Photos are kept as bytes and turned into picture addresses once each
const urls=new Map();const pic=(id,cls,alt)=>{const i=el('img',{class:cls,alt:alt||''});const set=u=>i.src=u;if(urls.has(id))set(urls.get(id));else getPhoto(id).then(b=>{if(!b)return;const u=urls.get(id)||URL.createObjectURL(new Blob([b],{type:'image/jpeg'}));urls.set(id,u);set(u)}).catch(()=>{});return i};
const shrink=async f=>{const u=URL.createObjectURL(f),im=new Image();im.src=u;try{await im.decode()}finally{URL.revokeObjectURL(u)}const k=Math.min(1,1600/Math.max(im.naturalWidth,im.naturalHeight)),c=el('canvas');c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.82));if(!b)throw 0;return b.arrayBuffer()};
const addPhotos=async fs=>{const out=[];for(const f of fs){try{const b=await shrink(f),id='p'+uid();await tx('photos','readwrite',t=>t.objectStore('photos').put(b,id));out.push(id)}catch(e){toast('One of those photos didn’t load.')}}return out};
const pick=()=>new Promise(r=>{const p=$('pick');p.value='';p.onchange=()=>r([...p.files]);p.oncancel=()=>r([]);p.click()});
// ---------- Rooms ----------
const YARD='yard',NONE='';
const rooms=()=>M?M.rooms.map((r,i)=>({i:String(i),f:r.f,n:H.roomNames[i]||(r.n==='Unnamed room'?'Basement room':r.n)})):[];
const roomName=i=>i===YARD?'Yard':(rooms().find(r=>r.i===i)||{n:'No room set'}).n;
const roomAt=p=>{let best=1e9,size=0,k=0;M.rooms.forEach((r,i)=>{if(r.f!==p.f)return;const o=M.objs.find(q=>q.k==='floor'&&q.f===r.f&&q.n==='Floor - '+r.n);for(const b of o?o.b:[]){const d=Math.hypot(Math.max(b[0]-p.x,0,p.x-b[3]),Math.max(b[1]-p.y,0,p.y-b[4]));const s=(b[3]-b[0])*(b[4]-b[1]);if(d<best||d===best&&s<size){best=d;size=s;k=i}}});return String(k)};
// ---------- Due dates ----------
const dueIn=i=>!i.every?null:i.last?gap(iso(new Date(day(i.last).getFullYear(),day(i.last).getMonth(),day(i.last).getDate()+i.every))):-9999;
const dueText=i=>{const d=dueIn(i);return d===-9999?'Tap Done once you do it':d<0?`${-d} day${d===-1?'':'s'} late`:d===0?'Due today':`Due in ${d} day${d===1?'':'s'}`};
// A thing can be part of another thing. Parts live on that thing's page and get no dot or list row of their own.
const parent=i=>i.part?H.items.find(q=>q.id===i.part&&q!==i):null,parts=i=>H.items.filter(q=>q.part===i.id&&q!==i);
const top=its=>its.filter(i=>{const p=parent(i);return!p||!its.includes(p)});
const often=n=>n===365?'Once a year':n>=60&&n%30===0?`Every ${n/30} months`:`Every ${n} days`;
const upcoming=()=>H.items.filter(i=>i.every).sort((a,b)=>dueIn(a)-dueIn(b));
const done=async i=>{const old=i.last,l={id:uid(),date:iso(),what:i.name+': done',cost:'',room:i.room,item:i.id};i.last=iso();H.log.unshift(l);if(await save()){render();toast(`${i.name} done. Next one ${nice(iso(new Date(Date.now()+i.every*864e5)))}`,async()=>{i.last=old;H.log=H.log.filter(q=>q!==l);await save();render()})}};
// ---------- Search ----------
const SAME=[['fridge','refrigerator','icebox'],['ac','air','conditioner','conditioning','cooling'],['furnace','heat','heater','heating','hvac'],['breaker','breakers','fuse','electrical','electric','power','panel'],['tv','television'],['washer','washing','laundry'],['stove','oven','range','cooktop'],['shutoff','shut','valve','off'],['hose','spigot','faucet','outside','outdoor'],['toilet','bathroom','bath'],['bedroom','master','guest'],['paint','color','colour'],['couch','sofa'],['micro','microwave'],['server','computer','pc']];
const STOP=new Set('a an and are at did do does for how i in is it its my of on our size take takes the there to what whats when where wheres which who with'.split(' '));
const words=q=>q.toLowerCase().replace(/[’']/g,'').split(/[^a-z0-9]+/).filter(w=>w&&!STOP.has(w));
const score=(q,fields)=>{let s=0;for(const w of q){const alts=SAME.find(g=>g.includes(w))||[w];let b=0;fields.forEach(([t,k])=>{const ws=words(t);for(const x of ws){if(x===w)b=Math.max(b,3*k);else if(w.length>2&&x.startsWith(w))b=Math.max(b,2*k);else if(alts.includes(x))b=Math.max(b,1.5*k)}});if(!b)s-=2;s+=b}return s};
const search=q=>{const w=words(q);if(!w.length)return[];const out=[];
  for(const i of H.items){const s=score(w,[[i.name,3],[i.tags||'',2],[roomName(i.room),1],[i.note||'',1],[i.guide||'',.5]]);if(s>0)out.push([s,rowItem(i)])}
  for(const b of H.breakers){const s=score(w,[[b.label,2],['breaker '+b.n,1.5]]);if(s>0)out.push([s-.5,row(`Breaker ${b.n}`,b.label+(b.ok?'':' (a guess)'),()=>go('breakers',b.n))])}
  for(const l of H.log){const s=score(w,[[l.what,1.5],[roomName(l.room),.5]]);if(s>0)out.push([s-1,row(l.what,nice(l.date),()=>go('entry',l.id))])}
  const top=Math.max(0,...out.map(o=>o[0]));return out.filter(o=>o[0]>=top*.35).sort((a,b)=>b[0]-a[0]).slice(0,30).map(o=>o[1])};
// ---------- Pieces ----------
const row=(t,s,on,lead)=>el('button',{type:'button',cls:'row',on},lead,el('div',{},el('span',{},t),s?el('small',{},s):null),svg(I.go,18));
const COLORS={gold:['Gold','#e9c58a'],red:['Red','#ff6b5e'],orange:['Orange','#ff9f45'],yellow:['Yellow','#ffe14d'],green:['Green','#6fd67a'],blue:['Blue','#5db4ff'],purple:['Purple','#b99bff'],pink:['Pink','#ff8fc8'],white:['White','#f7f5f1']};
const tint=i=>(COLORS[i.color]||COLORS[i.oh?'red':'gold'])[1];
const rowItem=(i,as)=>{const d=dueIn(i),s=as==='part'?i.note.replace(/\s+/g,' '):roomName(i.room)+(d!=null&&d<8?' · '+dueText(i):i.note?' · '+i.note.replace(/\s+/g,' '):'');return row(i.name,s,()=>go('item',i.id),i.photos.length?pic(i.photos[0],'thumb'):i.oh||i.color?el('span',{cls:'dot',style:'background:'+tint(i)}):null)};
const back=()=>el('button',{type:'button',cls:'back',on:()=>history.back()},svg(I.back,20),'Back');
const field=(t,e)=>el('label',{},t,e);
const roomPick=v=>{const s=el('select',{},el('option',{value:NONE},'Pick a room'),rooms().map(r=>el('option',{value:r.i},r.n+(r.f==='B'&&!/basement/i.test(r.n)?', basement':''))),el('option',{value:YARD},'Yard'));s.value=v||NONE;return s};
const tel=n=>'tel:'+n.replace(/[^\d+]/g,'');
let tt;const toast=(t,undo)=>{const e=$('toast');e.firstChild.textContent=t;e.lastChild.hidden=!undo;e.style.padding=undo?'':'11px 16px';e.lastChild.onclick=()=>{e.hidden=true;undo()};e.hidden=false;clearTimeout(tt);tt=setTimeout(()=>e.hidden=true,undo?7000:2600)};
// ---------- Getting around ----------
let tuck=false,view={n:'home',a:null},draft=null,placing=null,filter='All';
const TABS=[['home','Home',I.home],['stuff','Stuff',I.stuff],['log','Fix-it Log',I.log],['more','More',I.more]];
const go=(n,a=null,swap)=>{history[swap?'replaceState':'pushState']({n,a},'');show({n,a})};
const show=v=>{if(!v||!v.n)v={n:'home',a:null};view=v;if(v.n==='home'&&v.a)tuck=false;if(placing&&placing.fresh&&v.n!=='edit')draft=null;if(v.n!=='home'||!v.a||v.a.place==null)placing=null;if(v.n==='ohshit')$('toast').hidden=true;render();$('page').scrollTop=0};
addEventListener('popstate',e=>show(e.state||{n:'home',a:null}));
const tab=()=>['stuff','log','more'].includes(view.n)?view.n:({item:'stuff',edit:'stuff',entry:'log',numbers:'more',yard:'more',trash:'more',soon:'home'})[view.n]||(view.n==='home'?'home':'');
const render=()=>{
  if(!H){$('home').hidden=true;$('tabs').hidden=true;$('page').hidden=false;$('page').replaceChildren(welcome());return}
  const home=view.n==='home';$('home').hidden=!home;$('page').hidden=home;$('tabs').hidden=!!placing||view.n==='edit';
  $('tabs').replaceChildren(...TABS.map(([n,t,d])=>{const b=el('button',{type:'button',on:()=>{if(n==='home')tuck=false;go(n)}},svg(d,24,n==='home'),t);if(tab()===n)b.setAttribute('aria-current','page');return b}));
  if(home)panel();else $('page').replaceChildren(...[(PAGES[view.n]||PAGES.stuff)(view.a)].flat(Infinity).filter(Boolean));$('floors').hidden=home&&!!(view.a&&view.a.room!=null)};
// ---------- Home ----------
const panel=()=>{const a=view.a||{},P=$('panel');$('shit').hidden=!!placing;if(placing)tuck=false;$('sheet').classList.toggle('tuck',tuck);$('adddot').hidden=!!placing||H.viewer||!M;$('grab').hidden=!!placing;$('grab').setAttribute('aria-expanded',!tuck);$('grab').setAttribute('aria-label',tuck?'Show the menu':'Hide the menu');
  if(placing){P.replaceChildren(el('h2',{},placing.pin?roomName(roomAt(placing.pin)):'Tap the spot on the house'),el('p',{cls:'dim'},placing.pin?'Tap again to move it.':'Spin or zoom first if you need to.'),el('div',{cls:'duo'},el('button',{type:'button',on:()=>history.back()},'Cancel'),el('button',{type:'button',cls:'main',disabled:!placing.pin,on:()=>{draft.pin=placing.pin;const r=roomAt(draft.pin);if(placing.fresh){draft.room=r;go('edit',null,true)}else{if(!draft.room)draft.room=r;history.back()}}},'Use this spot')));if(st.near!=null&&!placing.fresh)far();draw();return}
  if(a.room!=null){const its=top(H.items.filter(i=>i.room===a.room));near(a.room);
    P.replaceChildren(el('div',{cls:'top'},el('h2',{},roomName(a.room)),el('button',{type:'button',on:()=>go('home')},'Whole house')),el('div',{cls:'rows'},its.length?its.map(rowItem):el('p',{cls:'empty'},'Nothing saved in here yet.')),H.viewer?'':el('div',{cls:'duo'},el('button',{type:'button',cls:'main',on:()=>snap(a.room)},'Snap in here'),el('button',{type:'button',on:()=>go('room',a.room)},'Rename room')));draw();return}
  if(st.near!=null)far();
  const all=upcoming(),n=all[0],kids=[el('button',{type:'button',cls:'find',on:()=>{go('ask');$('q').focus()}},svg(I.find),'What filter does the furnace take?')];
  if(!H.viewer)kids.push(el('button',{type:'button',cls:'main snap',on:()=>snap('')},svg(I.cam,26),'Snap & save'));
  if(n)kids.push(el('div',{cls:'next'},el(all.length>1?'button':'div',all.length>1?{type:'button',cls:'soon',on:()=>go('soon')}:{},el('small',{},'Coming up',all.length>1?el('em',{},`See all ${all.length}`):null),el('b',{},n.name),el('span',{cls:dueIn(n)<=0?'due':'dim'},H.viewer&&!n.last?'No date set yet':dueText(n))),H.viewer?null:el('button',{type:'button',cls:'ghost',on:()=>done(n)},'Done')));
  P.replaceChildren(...kids);draw()};
// Swipe the menu down for the full-screen house, up to bring it back
const setTuck=v=>{if(v===tuck||placing)return;if(v&&view.a&&view.a.room!=null)go('home');tuck=v;panel()};
{const S=$('sheet'),G=$('grab'),P=$('panel');let y0=null,x0=0,dy=0,t0=0,on=false;
  const start=(x,y)=>{y0=y;x0=x;dy=0;t0=performance.now();on=false},move=y=>{dy=y-y0;S.style.transform=!tuck&&dy>0?`translateY(${dy}px)`:tuck&&dy<0?`translateY(${Math.max(-16,dy*.3)}px)`:''},
  end=()=>{if(y0==null)return;const fast=Math.abs(dy)/Math.max(1,performance.now()-t0)>.5&&Math.abs(dy)>24;y0=null;S.style.transform='';if(!tuck&&(dy>70||fast&&dy>0))setTuck(true);else if(tuck&&(dy<-30||fast&&dy<0))setTuck(false)};
  let slid=false;G.onpointerdown=e=>{G.setPointerCapture(e.pointerId);slid=false;start(e.clientX,e.clientY)};G.onpointermove=e=>{if(y0==null)return;move(e.clientY);if(Math.abs(dy)>8)slid=true};G.onpointerup=end;G.onpointercancel=()=>{dy=0;end()};G.onclick=()=>{if(slid){slid=false;return}setTuck(!tuck)};
  // On the menu itself, only when its list is already at the top, so scrolling still works
  P.addEventListener('touchstart',e=>{if(placing||e.touches.length>1||P.scrollTop>0){y0=null;return}start(e.touches[0].clientX,e.touches[0].clientY)},{passive:true});
  P.addEventListener('touchmove',e=>{if(y0==null)return;const t=e.touches[0],a=t.clientY-y0,b=t.clientX-x0;if(!on){if(Math.abs(a)<8&&Math.abs(b)<8)return;if(a<=0||Math.abs(b)>a){y0=null;return}on=true}e.preventDefault();move(t.clientY)},{passive:false});
  P.addEventListener('touchend',end);P.addEventListener('touchcancel',()=>{dy=0;end()})}
$('shit').onclick=()=>go('ohshit');
// ---------- The 3D house ----------
const floorBtn=()=>[...$('floors').children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===st.v));
const setFloor=v=>{st.v=v;st.near=null;floorBtn();build()};
$('adddot').onclick=()=>{draft=blank({});draft.isNew=true;placing={pin:null,fresh:true};history.pushState({n:'home',a:{place:1}},'');view={n:'home',a:{place:1}};render()};
$('floors').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(!placing&&view.a){go('home')}setFloor(b.dataset.v)};
// Zoom slider: drag anywhere on it, or tap plus and minus. Pinching moves it too.
const Z=$('zoom'),ZT=Z.children[1],ZK=ZT.firstChild;
const zoomShow=()=>{const v=zoomAt(),h=ZT.clientHeight-28;ZK.style.transform=`translateY(${(1-v)*h}px)`;ZT.setAttribute('aria-valuenow',Math.round(v*100))};
const zoomDrag=e=>{const b=ZT.getBoundingClientRect();zoomTo(1-(e.clientY-b.top-14)/(b.height-28));draw()};
ZT.onpointerdown=e=>{e.preventDefault();ZT.setPointerCapture(e.pointerId);zoomDrag(e)};ZT.onpointermove=e=>{if(ZT.hasPointerCapture(e.pointerId))zoomDrag(e)};
let zf=0;const zoomStep=k=>{cancelAnimationFrame(zf);const a=zoomAt(),b=Math.max(0,Math.min(1,a+k)),t0=performance.now(),go=t=>{const q=Math.min(1,Math.max(0,(t-t0)/180));zoomTo(a+(b-a)*q*(2-q));draw();if(q<1)zf=requestAnimationFrame(go)};if(matchMedia('(prefers-reduced-motion:reduce)').matches){zoomTo(b);draw()}else zf=requestAnimationFrame(go)};
Z.children[0].onclick=()=>zoomStep(.15);Z.children[2].onclick=()=>zoomStep(-.15);
ZT.onkeydown=e=>{const k={ArrowUp:.05,ArrowRight:.05,ArrowDown:-.05,ArrowLeft:-.05}[e.key];if(k){e.preventDefault();zoomTo(zoomAt()+k);draw()}};
const near=i=>{const r=M.rooms[i];if(!r||st.near===i)return;if(st.v!==r.f){st.v=r.f;floorBtn();build()}st.near=i;cam.t=[r.x,r.y,r.f==='F'?1:-6.8];cam.d=Math.min(cam.d,34);draw()};
const far=()=>{st.near=null;cam.az=-.45;cam.el=.95;fit()};
let roomEls=[],spots=[];const pins=new Map();
const setModel=()=>{M=H&&H.model||null;for(const e of roomEls)e.remove();spots=M?M.rooms.map(r=>{const o=M.objs.find(q=>q.k==='floor'&&q.f===r.f&&q.n==='Floor - '+r.n),b=o&&o.b[0];return[[r.x,r.y],...(b?[[.5,.75],[.5,.25],[.75,.5],[.3,.5],[.7,.75],[.3,.75],[.7,.25],[.3,.25]].map(([u,v])=>[b[0]+(b[3]-b[0])*u,b[1]+(b[4]-b[1])*v]):[])]}):[];roomEls=M?M.rooms.map(()=>{const e=el('div',{cls:'lab'});$('labs').append(e);return e}):[];for(const e of pins.values())e.remove();pins.clear();$('stage').style.visibility=M?'':'hidden';if(M&&gl)build()};
place=()=>{if(!H)return;zoomShow();const zh=Z.offsetHeight/2,used=[[W-30,Z.offsetTop+zh,24,zh],...($('adddot').hidden?[]:[[74,30,68,22]])],all=placing?(placing.pin?[{id:'new',name:draft.name||'Right here',oh:draft.oh,color:draft.color,pin:placing.pin}]:[]):H.items.filter(i=>i.pin&&!parent(i)),ids=new Set(all.map(i=>i.id)),names=rooms();
  for(const[id,e]of pins)if(!ids.has(id)){e.remove();pins.delete(id)}
  const pr=i=>(st.near!=null&&i.room===st.near?4:0)+(dueIn(i)!=null&&dueIn(i)<=0?2:0)+(i.oh?1:0);
  for(const l of [...all].sort((a,b)=>pr(b)-pr(a))){let e=pins.get(l.id);
    if(!e){e=el('button',{type:'button',cls:'pin mini'},el('b'),el('s'),el('i'));$('labs').append(e);pins.set(l.id,e)}
    e.onclick=()=>l.id!=='new'&&go('item',l.id);
    if(e.firstChild.textContent!==l.name){e.firstChild.textContent=l.name;e.setAttribute('aria-label',l.name);e._w=0}
    const on=st.v==='A'||l.pin.f===st.v;e.style.display=on?'':'none';if(!on)continue;e.style.setProperty('--p',tint(l));
    const q=proj([l.pin.x,l.pin.y,l.pin.z+lift(l.pin.f)]),want=l.id==='new'||st.near!=null&&l.room===st.near;
    if(want&&!e._w){e.classList.remove('mini');e._w=e.firstChild.offsetWidth}
    const w=(e._w||0)/2+3,clash=!want||used.some(u=>Math.abs(u[0]-q[0])<u[2]+w&&Math.abs(u[1]-q[1]+29)<u[3]+18);
    e.classList.toggle('mini',clash);if(!clash)used.push([q[0],q[1]-29,w,18]);used.push([q[0],q[1],10,10]);
    e.style.zIndex=clash?1:2;e.style.transform=`translate(${q[0]}px,${q[1]+7}px) translate(-50%,-100%)`}
  names.map((_,i)=>i).sort((a,b)=>M.rooms[b].a-M.rooms[a].a).forEach(i=>{const r=M.rooms[i],e=roomEls[i];if(e.textContent!==names[i].n)e.textContent=names[i].n;let on=(st.v==='A'||r.f===st.v)&&st.near==null;
    if(on&&st.v==='A'&&r.f==='B'){const q=proj([r.x,r.y,-7.8]),h=hit(q[0],q[1]);on=!!h&&h[2]<LIFT-2}
    if(on){const w=e.offsetWidth/2+2;let q=null;for(const[x,y]of spots[i]){const c=proj([x,y,r.z+lift(r.f)]);if(c[0]-w>2&&c[0]+w<W-2&&!used.some(u=>Math.abs(u[0]-c[0])<u[2]+w&&Math.abs(u[1]-c[1])<u[3]+12)){q=c;break}}on=!!q;if(on){used.push([q[0],q[1],w,12]);e.style.transform=`translate(${q[0]}px,${q[1]}px) translate(-50%,-50%)`}}
    e.style.visibility=on?'visible':'hidden'})};
tap=(x,y)=>{const h=hit(x,y,true);if(!h)return;const f=st.v==='A'?(h[2]>LIFT-2?'F':'B'):st.v,p={f,x:+h[0].toFixed(2),y:+h[1].toFixed(2),z:+(h[2]-lift(f)).toFixed(2)};
  if(placing){placing.pin=p;panel();return}const r=roomAt(p);if(view.a&&view.a.room===r)return;go('home',{room:r},!!(view.a&&view.a.room!=null))};
cv.addEventListener('webglcontextrestored',()=>{if(!draft)location.reload()});
// ---------- Adding and editing ----------
const blank=o=>({id:uid(),name:'',room:'',note:'',tags:'',guide:'',part:'',color:'',links:[],oh:false,photos:[],pin:null,every:0,last:'',...o});
const snap=room=>{pick().then(async fs=>{if(!fs.length)return;draft=blank({room});draft.isNew=true;go('edit');toast('Saving the photo');draft.photos=await addPhotos(fs);$('toast').hidden=true;if(view.n==='edit')render()})};
const copy=i=>({...i,links:(i.links||[]).map(l=>({...l})),photos:[...i.photos],pin:i.pin&&{...i.pin}});
const editPage=()=>{const d=draft;if(!d){return[el('div',{cls:'top'},back()),el('p',{},'That edit was closed.')]}
  const T=(k,p,o={})=>{const e=el(o.area?'textarea':'input',{placeholder:p,autocomplete:'off',maxlength:o.max||120,rows:o.area?'4':null,type:o.area?null:o.type||'text',inputmode:o.mode});e.value=d[k]||'';e.oninput=()=>d[k]=e.value;return e};
  const rm=roomPick(d.room);rm.onchange=()=>d.room=rm.value;
  const oh=el('input',{type:'checkbox'});oh.checked=d.oh;oh.onchange=()=>{d.oh=oh.checked;const y=$('page').scrollTop;render();$('page').scrollTop=y};
  const ev=el('select',{},[[0,'No reminder'],[30,'Every 30 days'],[60,'Every 2 months'],[90,'Every 3 months'],[180,'Every 6 months'],[365,'Once a year']].map(([v,t])=>el('option',{value:String(v)},t)));ev.value=String(d.every||0);const lastF=field('Last done',(()=>{const e=T('last','',{type:'date'});return e})());lastF.hidden=!d.every;ev.onchange=()=>{d.every=+ev.value;lastF.hidden=!d.every};
  const bigs=H.items.filter(q=>q.id!==d.id&&!parent(q)).sort((a,b)=>a.name.localeCompare(b.name)),ps=el('select',{},el('option',{value:''},'Its own thing'),bigs.map(q=>el('option',{value:q.id},q.name)));ps.value=d.part||'';if(ps.selectedIndex<0)ps.value='';ps.onchange=()=>{d.part=ps.value;const u=bigs.find(q=>q.id===d.part);if(u)d.room=u.room;render()};
  const pf=bigs.length&&!parts(d).length?field('Part of',ps):null;
  const err=el('p',{cls:'bad',role:'alert'});
  const ok=async()=>{d.name=d.name.trim();d.note=d.note.trim();if(!d.name){err.textContent='Give it a name first.';return}const isNew=d.isNew;delete d.isNew;const at=H.items.findIndex(i=>i.id===d.id),old=at<0?null:H.items[at];if(old)H.items[at]=d;else H.items.unshift(d);if(await save()){if(old)for(const p of old.photos)if(!d.photos.includes(p))tx('photos','readwrite',t=>t.objectStore('photos').delete(p)).catch(()=>{});draft=null;toast('Saved '+d.name);if(isNew)go('item',d.id,true);else history.back()}else{if(old)H.items[at]=old;else H.items=H.items.filter(i=>i!==d);d.isNew=isNew}};
  return[el('div',{cls:'top'},el('button',{type:'button',cls:'back',on:()=>{draft=null;history.back()}},'Cancel'),el('button',{type:'button',cls:'main',on:ok},'Save')),el('h1',{},d.isNew?'New thing':'Edit'),err,
   el('div',{cls:'edits'},d.photos.map(p=>el('div',{},pic(p,'','Photo'),el('button',{type:'button','aria-label':'Remove photo',on:()=>{d.photos=d.photos.filter(q=>q!==p);render()}},'×'))),el('button',{type:'button',on:async()=>{const n=await addPhotos(await pick());if(draft===d){d.photos.push(...n);render()}}},'Add photo')),
   field('What is it?',T('name','Fridge')),field('Where is it?',rm),pf,
   d.part?null:el('button',{type:'button',on:()=>{if(!M)return;placing={pin:d.pin};if(d.pin&&st.v!=='A'&&st.v!==d.pin.f){st.v=d.pin.f;floorBtn();build()}history.pushState({n:'home',a:{place:1}},'');view={n:'home',a:{place:1}};render()}},d.pin?'Move its dot':'Put a dot on the house'),
   d.part?null:el('div',{cls:'field'},el('span',{},'Dot color: '+(COLORS[d.color]?COLORS[d.color][0]:COLORS[d.oh?'red':'gold'][0])),el('div',{cls:'colors',role:'group','aria-label':'Dot color'},Object.entries(COLORS).map(([k,[n,c]])=>{const b=el('button',{type:'button','aria-label':n,style:'--p:'+c,on:()=>{d.color=k;const y=$('page').scrollTop;render();$('page').scrollTop=y}});b.setAttribute('aria-pressed',tint(d)===c);return b}))),
   field('Notes',T('note','Model number, size, color, which way it turns',{area:1,max:2000})),field('Manual web link',(()=>{const e=el('input',{type:'url',inputmode:'url',autocomplete:'off',maxlength:'600',placeholder:'https://'});e.value=d.links[0]?d.links[0].u:'';e.onchange=()=>{const u=e.value.trim();if(!u)d.links.shift();else if(!/^https:\/\//.test(u)){toast('The link has to start with https://');return}else if(d.links[0])d.links[0].u=u;else d.links.push({t:'Open the manual',u})};return e})()),field('Other words you might search for',T('tags','icebox, freezer, Whirlpool')),
   el('label',{cls:'tick'},oh,'Emergency thing, show it on Oh Shit'),field('Remind me',ev),lastF,d.isNew?null:(()=>{const w=el('div',{cls:'del'}),ask=()=>w.replaceChildren(el('button',{type:'button',cls:'bad',on:()=>{w.replaceChildren(el('p',{},'Delete '+(d.name.trim()||'this')+'?'),el('div',{cls:'duo'},el('button',{type:'button',on:ask},'Keep it'),el('button',{type:'button',cls:'bad',on:drop(d.id)},'Delete it')));w.scrollIntoView({block:'end'})}},'Delete'));ask();return w})()]};
// Deleted things wait in H.trash, newest first, so any of the last 30 can come back
const putBack=async t=>{const old=[H.items,H.trash];H.items=[t.item,...H.items];H.trash=H.trash.filter(q=>q!==t);if(await save()){render();toast('Put back '+t.item.name)}else{[H.items,H.trash]=old;render()}};
const drop=id=>async()=>{const i=H.items.find(q=>q.id===id);if(!i)return;const old=[H.items,H.trash],t={at:iso(),item:i},all=[t,...(H.trash||[])];H.items=H.items.filter(q=>q!==i);H.trash=all.slice(0,30);if(await save()){for(const x of all.slice(30))for(const p of x.item.photos)tx('photos','readwrite',q=>q.objectStore('photos').delete(p)).catch(()=>{});draft=null;history.go(-2);toast('Deleted '+i.name,()=>putBack(t))}else[H.items,H.trash]=old};
// ---------- Pages ----------
const PAGES={
  ask:()=>{const out=el('div',{cls:'rows'}),q=el('input',{id:'q',type:'search',placeholder:'What filter does the furnace take?','aria-label':'Search the house',autocomplete:'off',enterkeyhint:'search'});q.value=view.q||'';const run=()=>{view.q=q.value;const r=search(q.value);out.replaceChildren(...(r.length?r:[el('p',{cls:'empty'},words(q.value).length?'Nothing saved matches that. Try one word, like “filter”.':'Try “filter”, “water shutoff” or “dryer breaker”.')]))};q.oninput=run;q.onkeydown=e=>{if(e.key==='Enter')q.blur()};run();return[el('div',{cls:'top'},back()),q,out]},
  stuff:()=>{const rs=[...new Set(H.items.map(i=>i.room))],opts=['All','Emergency',...rooms().filter(r=>rs.includes(r.i)).map(r=>r.i),...(rs.includes(YARD)?[YARD]:[])];if(!opts.includes(filter))filter='All';const its=top(H.items.filter(i=>filter==='All'||(filter==='Emergency'?i.oh:i.room===filter))).sort((a,b)=>a.name.localeCompare(b.name));
    return[el('div',{cls:'top'},el('h1',{},'Stuff'),H.viewer?null:el('button',{type:'button',cls:'main',on:()=>{draft=blank({});draft.isNew=true;go('edit')}},'Add')),el('div',{cls:'chips'},opts.map(o=>{const b=el('button',{type:'button',on:()=>{filter=o;render()}},o==='All'||o==='Emergency'?o:roomName(o));b.setAttribute('aria-pressed',o===filter);return b})),el('div',{cls:'rows'},its.length?its.map(rowItem):el('p',{cls:'empty'},'Nothing here yet.'))]},
  item:id=>{const i=H.items.find(q=>q.id===id);if(!i)return[el('div',{cls:'top'},back()),el('p',{},'That one’s been deleted.')];const up=parent(i),kids=parts(i),logs=H.log.filter(l=>l.item===id||kids.some(k=>k.id===l.item)),spot=up&&up.pin?up:i,due=i=>i.every?el('div',{cls:'next'},el('div',{},el('small',{},often(i.every)+(i.last?', last done '+nice(i.last):'')),el('b',{cls:dueIn(i)<=0?'due':''},H.viewer&&!i.last?'No date set yet':dueText(i))),H.viewer?null:el('button',{type:'button',cls:'ghost',on:()=>done(i)},'Done')):null;
    return[el('div',{cls:'top'},back(),H.viewer?null:el('button',{type:'button',on:()=>{draft=copy(i);go('edit')}},'Edit')),el('div',{},el('h1',{},i.name),el('p',{cls:'dim'},roomName(i.room)+(i.oh?' · Emergency':''))),up?el('button',{type:'button',cls:'up',on:()=>go('item',up.id)},'Part of '+up.name,svg(I.go,18)):null,i.photos.length?el('div',{cls:'photos'},i.photos.map(p=>pic(p,'',i.name))):null,i.note?el('p',{cls:'note'},i.note):el('p',{cls:'empty'},'No notes yet.'),i.guide?el('details',{cls:'guide'},el('summary',{},'How to look after it'),el('p',{cls:'note'},i.guide)):null,(i.links||[]).map(l=>el('a',{cls:'btn',href:l.u,target:'_blank',rel:'noopener'},l.t)),(i.links||[]).length?el('p',{cls:'dim'},'Manuals open on the web, so they need a signal.'):null,
     due(i),kids.length||!H.viewer&&!up?el('div',{cls:'parts'},kids.length?el('h2',{},'Parts'):null,kids.map(k=>[el('div',{cls:'rows'},rowItem(k,'part')),due(k)]).flat(),H.viewer||up?null:el('button',{type:'button',on:()=>{draft=blank({room:i.room,part:i.id});draft.isNew=true;go('edit')}},'Add a part')):null,
     spot.pin&&M?el('button',{type:'button',on:()=>{st.near=null;go('home',{room:spot.room===YARD||!spot.room?roomAt(spot.pin):spot.room})}},up?'Show '+up.name+' on the house':'Show it on the house'):null,/breaker panel/i.test(i.name)?el('button',{type:'button',on:()=>go('breakers')},'Open the breaker map'):null,
     logs.length?el('div',{cls:'rows'},el('h2',{},'History'),logs.map(l=>row(l.what,nice(l.date),()=>go('entry',l.id)))):null]},
  edit:editPage,
  ohshit:()=>{const gasNo=H.numbers.find(n=>/gas/i.test(n.name)),rank=i=>/whole|main/i.test(i.name)?0:/breaker/i.test(i.name)?1:/gas/i.test(i.name)?9:5,its=H.items.filter(i=>i.oh).sort((a,b)=>rank(a)-rank(b));
    return[el('div',{cls:'top'},back()),el('h1',{},'Oh Shit'),el('section',{cls:'gas'},el('h2',{},'Smell gas? Get out now.'),el('p',{},'Don’t touch any switches. Once you’re outside and away from the house, call.'),el('div',{cls:'duo'},el('a',{cls:'btn',href:'tel:911'},'Call 911'),gasNo?el('a',{cls:'btn',href:tel(gasNo.num)},'Call gas co.'):null)),
     its.map(i=>el('button',{type:'button',cls:'card',on:()=>/breaker panel/i.test(i.name)?go('breakers'):go('item',i.id)},i.photos.length?pic(i.photos[0],''):el('div',{cls:'none'},'No photo'),el('div',{},el('h2',{},i.name),el('p',{},i.note?i.note.split('\n')[0]:roomName(i.room))))),
     el('h2',{},'Numbers'),el('div',{cls:'rows'},H.numbers.map(n=>el('a',{cls:'btn row',href:tel(n.num)},el('div',{},el('span',{},n.name),el('small',{},n.num+(n.note?' · '+n.note:''))),'Call')))]},
  breakers:hot=>{const side=s=>H.breakers.filter(b=>b.side===s),L=side('L'),R=side('R'),cell=b=>b?el('button',{type:'button',cls:hot===b.n?'hit':'',on:()=>H.viewer?0:go('breaker',b.n)},el('b',{},b.n),b.label?b.label+(b.ok?'':' ?'):'No label'):el('span'),out=[];for(let k=0;k<Math.max(L.length,R.length);k++)out.push(cell(L[k]),cell(R[k]));const p=H.items.find(i=>/breaker panel/i.test(i.name));
    return[el('div',{cls:'top'},back()),el('h1',{},'Breaker map'),el('p',{cls:'dim'},'Laid out like the panel. A ? means it’s a guess.'),el('button',{type:'button',cls:'shit',style:'border-radius:14px',on:()=>p&&go('item',p.id)},'MAIN, top switch: kills the whole house'),el('div',{cls:'brk'},out),el('p',{},'Tripped breaker: push it fully off, then on. If it trips again, leave it off.'),p&&p.photos.length?pic(p.photos[0],'','Breaker panel'):null].map(e=>{if(e&&e.tagName==='IMG')e.style.cssText='width:100%;border-radius:18px';return e})},
  breaker:n=>{const b=H.breakers.find(q=>q.n===n);if(!b||H.viewer)return[back()];const t=el('input',{autocomplete:'off',maxlength:'80',placeholder:'What does it run?'});t.value=b.label;const k=el('input',{type:'checkbox'});k.checked=b.ok;return[el('div',{cls:'top'},back(),el('button',{type:'button',cls:'main',on:async()=>{const o={...b};b.label=t.value.trim();b.ok=k.checked;if(await save())history.back();else Object.assign(b,o)}},'Save')),el('h1',{},'Breaker '+n),field('What it runs',t),el('label',{cls:'tick'},k,'I’m sure about this one')]},
  log:()=>[el('div',{cls:'top'},el('h1',{},'Fix-it Log'),H.viewer?null:el('button',{type:'button',cls:'main',on:()=>go('entry','new')},'Add')),el('div',{cls:'rows'},H.log.length?[...H.log].sort((a,b)=>b.date.localeCompare(a.date)).map(l=>row(l.what,[nice(l.date),l.room?roomName(l.room):'',l.cost?'$'+l.cost:''].filter(Boolean).join(' · '),()=>go('entry',l.id))):el('p',{cls:'empty'},'Nothing fixed yet. Add repairs, what they cost and who did them, so you know when it was last done.'))],
  entry:id=>{const isNew=id==='new',l=isNew?{id:uid(),date:iso(),what:'',cost:'',room:''}:H.log.find(q=>q.id===id);if(!l)return[back(),el('p',{},'That one’s been deleted.')];if(H.viewer)return[el('div',{cls:'top'},back()),el('h1',{},nice(l.date)),el('p',{cls:'note'},l.what),l.cost?el('p',{},'$'+l.cost):null];
    const w=el('textarea',{rows:'4',maxlength:'1000',placeholder:'Replaced the back hose valve. Joe’s Plumbing did it.'}),d=el('input',{type:'date'}),c=el('input',{inputmode:'decimal',autocomplete:'off',maxlength:'10',placeholder:'0'}),r=roomPick(l.room),err=el('p',{cls:'bad',role:'alert'});w.value=l.what;d.value=l.date;c.value=l.cost;
    return[el('div',{cls:'top'},back(),el('button',{type:'button',cls:'main',on:async()=>{if(!w.value.trim()){err.textContent='Say what got done first.';return}const o={...l};Object.assign(l,{what:w.value.trim(),date:d.value||iso(),cost:c.value.replace(/[^\d.]/g,''),room:r.value});if(isNew)H.log.unshift(l);if(await save()){toast('Saved');history.back()}else{Object.assign(l,o);if(isNew)H.log.shift()}}},'Save')),el('h1',{},isNew?'What got fixed?':'Edit'),err,field('What happened',w),field('When',d),field('Cost in dollars',c),field('Where',r),isNew?null:el('button',{type:'button',cls:'bad',on:async()=>{const old=H.log;H.log=H.log.filter(q=>q!==l);if(await save()){history.back();toast('Deleted',async()=>{H.log=old;await save();render()})}else H.log=old}},'Delete')]},
  more:()=>[el('h1',{},'More'),el('div',{cls:'rows'},row('Yard','Plants, tools, outside stuff',()=>go('yard')),row('Breaker map',H.breakers.length+' breakers',()=>go('breakers')),row('Reminders',upcoming().length+' set up',()=>go('soon')),row('Emergency numbers',H.viewer?'':'Change or add numbers',()=>go('numbers'))),
    H.viewer?el('p',{cls:'dim'},'This is a look-up copy from '+nice(iso(new Date(H.updated)))+'. To update it, open the newer file you were sent.'):el('div',{cls:'rows'},el('h2',{},'Copies'),row('Send a look-up copy','Everything, but she can’t change it',()=>send(true)),row('Back up everything',H.backed?'Last backup '+nice(H.backed):'Never backed up',()=>send(false))),
    el('div',{cls:'rows'},row('Open a file','A house file or an add-on file',()=>openFile()),H.viewer?null:row('Recently deleted',(H.trash||[]).length?H.trash.length+' you can put back':'Nothing in here',()=>go('trash'))),el('p',{cls:'dim'},'House Brain version '+VERSION)],
  soon:()=>{const its=upcoming();return[el('div',{cls:'top'},back()),el('h1',{},'Reminders'),its.length?el('div',{cls:'rows'},its.map(i=>{const p=parent(i);return el('div',{cls:'next'},el('button',{type:'button',cls:'soon',on:()=>go('item',i.id)},el('small',{},(p?p.name+' · ':'')+often(i.every)),el('b',{},i.name),el('span',{cls:dueIn(i)<=0?'due':'dim'},H.viewer&&!i.last?'No date set yet':dueText(i))),H.viewer?null:el('button',{type:'button',cls:'ghost',on:()=>done(i)},'Done'))})):el('p',{cls:'empty'},'No reminders yet. Edit anything you’ve saved and set Remind me.')]},
  trash:()=>[el('div',{cls:'top'},back()),el('h1',{},'Recently deleted'),H.viewer||!(H.trash||[]).length?el('p',{cls:'empty'},'Nothing in here.'):el('div',{cls:'rows'},H.trash.map(t=>el('div',{cls:'row'},t.item.photos.length?pic(t.item.photos[0],'thumb'):null,el('div',{},el('span',{},t.item.name),el('small',{},'Deleted '+nice(t.at))),el('button',{type:'button',on:()=>putBack(t)},'Put back'))))],
  yard:()=>{const its=top(H.items.filter(i=>i.room===YARD));return[el('div',{cls:'top'},back(),H.viewer?null:el('button',{type:'button',cls:'main',on:()=>{draft=blank({room:YARD});draft.isNew=true;go('edit')}},'Add')),el('h1',{},'Yard'),el('div',{cls:'rows'},its.length?its.map(rowItem):el('p',{cls:'empty'},'Nothing out here yet. Good spot for plants, mower parts and when you last fed the hydrangeas.'))]},
  numbers:()=>H.viewer?PAGES.ohshit():[el('div',{cls:'top'},back(),el('button',{type:'button',cls:'main',on:()=>go('number','new')},'Add')),el('h1',{},'Emergency numbers'),el('div',{cls:'rows'},H.numbers.map(n=>row(n.name,n.num+(n.note?' · '+n.note:''),()=>go('number',n.id))))],
  number:id=>{const isNew=id==='new',n=isNew?{id:uid(),name:'',num:'',note:''}:H.numbers.find(q=>q.id===id);if(!n||H.viewer)return[back()];const f=['name','num','note'].map((k,i)=>{const e=el('input',{autocomplete:'off',maxlength:'80',type:i===1?'tel':'text',placeholder:['Plumber','716-555-0100','Open 24 hours'][i]});e.value=n[k];return e});return[el('div',{cls:'top'},back(),el('button',{type:'button',cls:'main',on:async()=>{const o={...n};if(!f[0].value.trim()||!f[1].value.trim()){toast('It needs a name and a number.');return}['name','num','note'].forEach((k,i)=>n[k]=f[i].value.trim());if(isNew)H.numbers.push(n);if(await save())history.back();else{Object.assign(n,o);if(isNew)H.numbers.pop()}}},'Save')),el('h1',{},isNew?'New number':'Edit number'),field('Who',f[0]),field('Number',f[1]),field('Note',f[2]),isNew?null:el('button',{type:'button',cls:'bad',on:async()=>{const old=H.numbers;H.numbers=old.filter(q=>q!==n);if(await save())history.back();else H.numbers=old}},'Delete')]},
  room:i=>{const t=el('input',{autocomplete:'off',maxlength:'30'});t.value=roomName(i);return[el('div',{cls:'top'},back(),el('button',{type:'button',cls:'main',on:async()=>{const v=t.value.trim(),o=H.roomNames[i];if(!v)return;H.roomNames[i]=v;if(await save())history.back();else H.roomNames[i]=o}},'Save')),el('h1',{},'Rename room'),field('Room name',t)]}
};
// ---------- House files ----------
const b64=b=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result.split(',')[1]);r.onerror=no;r.readAsDataURL(new Blob([b]))});
const unb64=s=>{const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a.buffer};
let ready=null;const send=viewer=>{const f=ready&&ready.viewer===viewer&&ready.at===H.updated?ready:null;if(f)return hand(f);toast('Packing it up');(async()=>{const photos={};for(const i of viewer?H.items:[...H.items,...(H.trash||[]).map(t=>t.item)])for(const p of i.photos){const b=await getPhoto(p);if(b)photos[p]=await b64(b)}const at=H.updated,file=new File([JSON.stringify({...H,trash:viewer?[]:H.trash||[],viewer,photos})],`House Brain ${viewer?'copy':'backup'} ${iso()}.json`,{type:'application/json'});ready={viewer,at,file};hand(ready)})().catch(()=>toast('Couldn’t pack it up. Try again.'))};
const hand=async f=>{let ok=false;if(navigator.canShare&&navigator.canShare({files:[f.file]})){try{await navigator.share({files:[f.file]});ok=true}catch(e){if(e.name==='AbortError')return;if(e.name==='NotAllowedError'){toast('Ready. Tap it one more time to send.');return}}}
  if(!ok){if(document.documentElement.dataset.preview){toast('Copies work once this is on your Home Screen.');return}const u=URL.createObjectURL(f.file),a=el('a',{href:u,download:f.file.name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),6e4)}
  if(!f.viewer){const at=H.updated;H.backed=iso();await save();ready=null}$('toast').hidden=true;render()};
const str=(v,n=3000)=>typeof v==='string'?v.slice(0,n):'',num=v=>Number.isFinite(v)?v:0,date=v=>/^\d{4}-\d\d-\d\d$/.test(v)?v:'';
const links=a=>(Array.isArray(a)?a:[]).filter(l=>l&&/^https:\/\//.test(l.u)).slice(0,6).map(l=>({t:str(l.t,80)||'Manual',u:l.u.slice(0,600)}));
const clean=(i,ph)=>({id:str(i.id,40)||uid(),name:str(i.name,120)||'No name',room:str(i.room,10),note:str(i.note),tags:str(i.tags,300),guide:str(i.guide,6000),part:i.part===undefined?undefined:str(i.part,40),color:Object.hasOwn(COLORS,i.color)?i.color:'',links:links(i.links),oh:!!i.oh,photos:(Array.isArray(i.photos)?i.photos:[]).filter(p=>typeof ph[p]==='string'),pin:i.pin&&['F','B'].includes(i.pin.f)?{f:i.pin.f,x:num(i.pin.x),y:num(i.pin.y),z:num(i.pin.z)}:null,every:num(i.every),last:date(i.last)});
// An add-on file only adds to what's on the phone: manuals for things already saved, and new things
const addOn=async d=>{const old=JSON.stringify(H),ph=d.photos&&typeof d.photos==='object'?d.photos:{},did=[],same={},put=new Set();
  const low=t=>t.trim().toLowerCase(),find=a=>H.items.find(q=>q.id===a.id)||H.items.find(q=>low(q.name)===low(str(a.name,120)))||(a.like?H.items.find(q=>!q.part&&low(q.name).includes(a.like)&&!(a.not&&low(q.name).includes(a.not))):null);
  for(const a of Array.isArray(d.items)?d.items:[]){const i=find(a),was=i&&JSON.stringify(i);if(!i)continue;same[a.id]=i;if(a.guide)i.guide=str(a.guide,6000);const have=i.links||[];i.links=[...have,...links(a.links).filter(l=>!have.some(q=>q.u===l.u))];
    // Notes and dots only fill in what's missing. Pictures go first and keep any already there.
    if(a.note&&!(a.key?i.note.includes(a.key):i.note))i.note=str((i.note?i.note+'\n':'')+a.note);if(a.tags&&!i.tags)i.tags=str(a.tags,300);
    if(a.pin&&!i.pin)i.pin=clean(a,ph).pin;
    const ps=(Array.isArray(a.photos)?a.photos:[]).filter(p=>typeof ph[p]==='string');ps.forEach(p=>put.add(p));i.photos=[...ps,...i.photos.filter(p=>!ps.includes(p))];
    if(JSON.stringify(i)!==was)did.push(i.name)}
  // New things, only if they're missing
  const add=(Array.isArray(d.restore)?d.restore:[]).map(i=>clean(i,ph)).filter(i=>!same[i.id]&&!H.items.some(q=>q.id===i.id||low(q.name)===low(i.name)));
  for(const i of add){for(const p of i.photos)put.add(p);if(same[i.part]){i.room=same[i.part].room;i.part=same[i.part].id}}
  for(const i of H.items)if(same[i.part]&&same[i.part].id!==i.part)i.part=same[i.part].id;
  if(put.size){try{await tx('photos','readwrite',t=>{for(const p of put)t.objectStore('photos').put(unb64(ph[p]),p)})}catch(e){H=JSON.parse(old);toast('It didn’t load. Your phone may be out of space.');return}}
  H.items=[...add,...H.items];H.trash=(H.trash||[]).filter(t=>!add.some(i=>i.id===t.item.id));relink();
  const all=[...did,...add.map(i=>i.name)];
  if(await save()){render();toast(all.length?'Updated '+all.join(', '):'You already have everything in that file.')}else H=JSON.parse(old)};
const load=async d=>{if(!d||d.app!=='house-brain'||!Array.isArray(d.items))throw new Error('no');const ph=d.photos&&typeof d.photos==='object'?d.photos:{};
  const n={app:'house-brain',v:1,model:d.model&&Array.isArray(d.model.rooms)&&Array.isArray(d.model.objs)?d.model:null,roomNames:{},seed:num(d.seed),viewer:!!d.viewer,backed:date(d.backed),updated:num(d.updated)||Date.now(),
    items:d.items.map(i=>clean(i,ph)),trash:(Array.isArray(d.trash)?d.trash:[]).filter(t=>t&&t.item).slice(0,30).map(t=>({at:date(t.at)||iso(),item:clean(t.item,ph)})),
    log:(d.log||[]).map(l=>({id:str(l.id,40)||uid(),date:date(l.date)||iso(),what:str(l.what),cost:str(l.cost,12),room:str(l.room,10),item:str(l.item,40)})),
    breakers:(d.breakers||[]).map(b=>({n:str(b.n,8),side:b.side==='R'?'R':'L',label:str(b.label,80),ok:!!b.ok})),numbers:(d.numbers||[]).map(q=>({id:str(q.id,40)||uid(),name:str(q.name,80),num:str(q.num,40),note:str(q.note,120)}))};
  for(const[k,v]of Object.entries(d.roomNames||{}))n.roomNames[k]=str(v,30);
  const bytes=[];for(const i of [...n.items,...n.trash.map(t=>t.item)])for(const p of i.photos)bytes.push([p,unb64(ph[p])]);
  await tx(['kv','photos'],'readwrite',t=>{const s=t.objectStore('photos');s.clear();for(const[p,b]of bytes)s.put(b,p);t.objectStore('kv').put(n,'house')});
  for(const u of urls.values())URL.revokeObjectURL(u);urls.clear();H=n;draft=null;ready=null;tidy();st.near=null;history.replaceState({n:'home',a:null},'');view={n:'home',a:null};render();setModel();render()};
const openFile=()=>{const p=$('open');p.value='';p.onchange=async()=>{const f=p.files[0];if(!f)return;let d;try{d=JSON.parse(await f.text())}catch(e){toast('That isn’t a House Brain file.');return}
  if(d&&d.app==='house-brain-update'){if(H)addOn(d);else toast('Load your house file first, then this one.');return}
  const run=async()=>{try{await load(d);toast('Your house is loaded.')}catch(e){toast(e.message==='no'?'That isn’t a House Brain file.':'It didn’t load. Your phone may be out of space.')}};
  if(!H)return run();$('page').hidden=false;$('home').hidden=true;$('page').replaceChildren(el('h1',{},'Replace what’s on this phone?'),el('p',{},`This phone has ${H.items.length} things saved. The file has ${Array.isArray(d.items)?d.items.length:0}. Opening it swaps yours out for good, so back up first if you’re not sure.`),el('div',{cls:'duo'},el('button',{type:'button',on:render},'Keep mine'),el('button',{type:'button',cls:'main',on:run},'Replace it')))};p.click()};
const welcome=()=>{const app=matchMedia('(display-mode: standalone)').matches||navigator.standalone;return el('div',{cls:'hero'},el('img',{src:'icon-192.png',alt:''}),el('h1',{},'House Brain'),app?el('p',{cls:'dim'},'Open the house file you were sent. It stays on this phone.'):el('p',{cls:'dim'},'First, add this to your Home Screen: tap Share, then Add to Home Screen. Then open it from there and load your house file.'),el('button',{type:'button',cls:app?'main':'ghost',on:openFile},'Open a house file'))};
// ---------- Start ----------
// Version 6 tucks the furnace filter under the furnace, once. After that it stays wherever you put it.
const tidy=()=>{if(!H)return;const f=H.items.find(i=>/^furnace filter$/i.test(i.name)&&i.part===undefined),p=f&&H.items.find(i=>/^furnace$/i.test(i.name)&&!i.part);let ch=false;if(p){f.part=p.id;ch=true}
  // Version 9: plainer name, and hook laundry reminders to a washer or dryer that was already saved
  for(const i of H.items)if(i.id==='hbtubclean1'&&i.name==='Tub clean'){i.name='Clean the washer';ch=true}
  if(relink())ch=true;if(ch)save()};
const relink=()=>{let n=0;for(const[id,name]of[['hbwasher1','washer'],['hbdryer1','dryer']]){if(H.items.some(i=>i.id===id))continue;const m=H.items.find(i=>i.name.trim().toLowerCase()===name&&!i.part);if(m)for(const i of H.items)if(i.part===id){i.part=m.id;i.room=m.room;n++}}return n};
(async()=>{history.replaceState({n:'home',a:null},'');
  try{H=await tx('kv','readonly',t=>t.objectStore('kv').get('house'))||null}catch(e){}
  if(document.documentElement.dataset.preview){try{const d=await(await fetch('house.json',{cache:'no-store'})).json();if(!H||H.seed!==d.seed){await load(d);return}}catch(e){}}
  tidy();render();setModel();if(H)render();
  if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
  if('serviceWorker'in navigator&&!document.documentElement.dataset.preview){const had=navigator.serviceWorker.controller;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had&&!draft&&view.n==='home')location.reload()});navigator.serviceWorker.register('sw.js').catch(()=>{})}})();
}
