'use strict';
{
/* ---------- utilità ---------- */
const $=s=>document.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const enc=encodeURIComponent;
const L=window.I18N, T=L.T;
const ROWS=["PPPPPPPPPPPPPPPP","PpPPPPpPPPPPpPPP","PPPPPPPPPpPPPPPP","PPPpPPPPPPPPPPpP","PPPPPPPPPPPPPPPP","PDPPPDPPPPPDPPPP","DDPDDDDPDDDDDPDD","DDDDdDDDDDlDDDDD","DlDDDDDDdDDDDDdD","DDDDDlDDDDDDlDDD","DdDDDDDDDlDDDDDD","DDDDdDDDDDDDdDlD","DDlDDDDdDDDDDDDD","DDDDDDDDDDlDDdDD","DdDDDlDDDDDDDDDD","DDDDDDDDdDDDDDlD"];
const COL={P:'b1',p:'b2',D:'b3',d:'b4',l:'b5'};
const BLOCK=ROWS.map((r,y)=>[...r].map((c,x)=>`<rect x="${x}" y="${y}" width="1.02" height="1.02" style="fill:var(--${COL[c]})"/>`).join('')).join('');
const block=(cls='block')=>`<svg class="${cls}" viewBox="0 0 16 16" aria-hidden="true">${BLOCK}</svg>`;
$$('.login .block').forEach(e=>e.innerHTML=BLOCK);
const I={
  play:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4v16l13-8z"/></svg>',
  stop:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 6h12v12H6z"/></svg>',
  restart:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 4V1L7 5l5 4V6a6 6 0 1 1-6 6H4a8 8 0 1 0 8-8z"/></svg>',
  save:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 3h13l3 3v15H4zm3 2v5h9V5zm5 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"/></svg>',
  sun:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M11 1h2v4h-2zm0 18h2v4h-2zM1 11h4v2H1zm18 0h4v2h-4zM8 8h8v8H8z"/></svg>',
  cloud:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 10h3V7h6v3h3v3h2v5H4v-5h2z"/></svg>',
  chat:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 4h18v12H9l-5 4v-4H3z"/></svg>',
  home:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 3h18v8H3zm0 10h18v8H3zm3-7v2h2V6zm0 10v2h2v-2z"/></svg>',
  term:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M2 3h20v18H2zm3 4v2l3 2-3 2v2l5-4zm6 7v2h6v-2z"/></svg>',
  people:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 2h8v8H8zm-4 10h16v10H4z"/></svg>',
  folder:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M2 4h8l2 2h10v14H2z"/></svg>',
  file:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M5 2h10l4 4v16H5zm3 8v2h8v-2zm0 4v2h8v-2z"/></svg>',
  more:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 10h4v4H3zm7 0h4v4h-4zm7 0h4v4h-4z"/></svg>',
  up:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M10 21v-9H5l7-9 7 9h-5v9z"/></svg>',
  puzzle:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 6h5V3h4v3h5v5h3v4h-3v5h-5v-3H9v3H4v-6h3v-2H4z"/></svg>',
  alert:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M10 2h4v2h2v4h2v4h2v4h2v6H2v-6h2v-4h2V8h2V4h2zm1 6v7h2V8zm0 9v2h2v-2z"/></svg>',
  check:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20 5h2v4h-2v2h-2v2h-2v2h-2v2h-2v2h-2v-2H8v-2H6v-2H4v-2h4v2h2v2h2v-2h2v-2h2V9h2V7h2z"/></svg>',
  plus:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z"/></svg>',
  box:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 3h18v5H3zm1 7h16v11H4zm5 3v2h6v-2z"/></svg>',
  clock:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 2h8v2h2v2h2v4h2v4h-2v4h-2v2h-2v2H8v-2H6v-2H4v-4H2v-4h2V6h2V4h2zm3 4v7h5v-2h-3V6z"/></svg>',
  gear:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M10 2h4v3h2V3h2v4h3v4h-3v2h3v4h-3v4h-2v-2h-2v3h-4v-3H8v2H6v-4H3v-4h3v-2H3V7h3V3h2v2h2zm-1 7v6h6V9z"/></svg>',
  up:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M11 3h2v2h2v2h2v2h-4v8h-2V9H7V7h2V5h2zM4 19h16v2H4z"/></svg>',
  down:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M11 3h2v8h4v2h-2v2h-2v2h-2v-2H9v-2H7v-2h4zM4 19h16v2H4z"/></svg>',
};
const STATES={online:'Acceso',offline:'Spento',starting:'Si sta avviando',stopping:'Si sta fermando',crashed:'Arrestato per errore'};
const TYPES={paper:'Paper',vanilla:'Vanilla',fabric:'Fabric',purpur:'Purpur',custom:'Importato'};
const typeName=t=>TYPES[t]?T(TYPES[t]):t;
const fmtB=b=>!b?'0 B':b>=1073741824?(b/1073741824).toFixed(1)+' GB':b>=1048576?(b/1048576).toFixed(0)+' MB':b>=1024?(b/1024).toFixed(0)+' KB':b+' B';
const fmtUp=s=>{const d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60);return d?T('{0} g {1} h',d,h):h?T('{0} h {1} min',h,m):T('{0} min',m)};
const fmtT=t=>new Date(t*1000).toLocaleString(L.locale(),{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
const memB=m=>{const n=parseInt(m);return /G$/.test(m)?n*1073741824:n*1048576};
const store={get(k,d){try{return JSON.parse(localStorage.getItem('astral.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('astral.'+k,JSON.stringify(v))}catch{}}};

const A={me:null,timers:[],srv:null,sid:null,ov:null,dirty:false};
function every(fn,ms){fn();A.timers.push(setInterval(()=>{if(!document.hidden)fn()},ms))}
function clearTimers(){A.timers.forEach(clearInterval);A.timers=[]}

function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('show');clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove('show'),2800)}
async function api(path,body){
  const h={'X-Lang':L.lang||'it'};
  const o=body===undefined?{headers:h}:{method:'POST',headers:{...h,'Content-Type':'application/json','X-Astral':'1'},body:JSON.stringify(body)};
  let r;try{r=await fetch(path,{credentials:'same-origin',...o})}catch{throw new Error(T('Pannello non raggiungibile'))}
  if(r.status===401&&path!=='/api/login'){showLogin();throw new Error(T('Serve il login'))}
  const j=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(j.error?T(j.error):T('Errore {0}',r.status));
  return j;
}
const act=(p,b,ok)=>api(p,b).then(r=>{ok&&toast(ok);return r}).catch(e=>{toast(e.message);throw e});

/* ---------- bozze: le modifiche non salvate restano anche se cambi pagina o app ---------- */
function draft(form,key){
  const k=`draft.${A.me.user}.${key}`,forget=()=>store.set(k,null);
  const fields=()=>$$('input[id],select[id],textarea[id]',form).filter(i=>!['password','file','hidden'].includes(i.type));
  const val=i=>i.type==='checkbox'?i.checked:i.value;
  const orig={};fields().forEach(i=>orig[i.id]=val(i));
  const note=document.createElement('div');note.className='note draft';note.hidden=true;
  note.innerHTML=`${T('Hai modifiche non salvate.')} <a href="#" class="undo">${T('Annulla le modifiche')}</a>`;
  form.prepend(note);
  const saved=store.get(k,null);
  if(saved)fields().forEach(i=>{if(i.id in saved&&saved[i.id]!==orig[i.id]){if(i.type==='checkbox')i.checked=saved[i.id];else i.value=saved[i.id];i.dispatchEvent(new Event('change'))}});
  const save=()=>{const d={};fields().forEach(i=>{if(val(i)!==orig[i.id])d[i.id]=val(i)});const n=Object.keys(d).length;
    store.set(k,n?d:null);note.hidden=!n;A.dirty=!!n};
  form.addEventListener('input',save);form.addEventListener('change',save);save();
  note.querySelector('.undo').onclick=e=>{e.preventDefault();forget();A.dirty=false;render()};
  return()=>{forget();A.dirty=false;note.hidden=true;fields().forEach(i=>orig[i.id]=val(i))};
}

/* ---------- finestre ---------- */
function sheet(html,bind,full){const i=$('#sheetin');i.className='in'+(full?' full':'');i.innerHTML=html;$('#sheet').classList.add('open');bind&&bind(i);const f=i.querySelector('[autofocus],input,select,textarea,button');f&&f.focus()}
function closeSheet(){$('#sheet').classList.remove('open')}
$('#sheet').addEventListener('click',e=>{if(e.target.id==='sheet'||e.target.closest('[data-close]'))closeSheet()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSheet()});
function confirm2(title,text,label,cls,fn){
  sheet(`<h3>${esc(title)}</h3><p>${esc(text)}</p><div class="grid2"><button class="btn" data-close>${T('Annulla')}</button><button class="btn ${cls}" id="okb">${esc(label)}</button></div>`,
    el=>el.querySelector('#okb').onclick=()=>{closeSheet();fn()});
}
function ask(title,label,value,fn,hint=''){
  sheet(`<h3>${esc(title)}</h3>${hint?`<p>${esc(hint)}</p>`:''}<form id="af" style="display:grid;gap:12px"><input type="text" id="av" value="${esc(value)}" autocapitalize="off" required><div class="grid2"><button class="btn" type="button" data-close>${T('Annulla')}</button><button class="btn pri">${esc(label)}</button></div></form>`,
    el=>{const i=el.querySelector('#av');i.select();el.querySelector('#af').onsubmit=e=>{e.preventDefault();closeSheet();fn(i.value.trim())}});
}

/* ---------- aspetto: nome, lingua al primo avvio ---------- */
function paintBrand(){const t=L.brand(A.me&&A.me.title);document.title=t;$('#ltitle').textContent=t;$('#langpick h1').textContent=L.brand();if(A.me&&parse().v==='home')$('#title').textContent=t}
window.addEventListener('astrallook',paintBrand);
function pickLang(){return new Promise(res=>{const p=$('#langpick');p.hidden=false;
  $('#langs').innerHTML=Object.entries(L.LANGS).map(([k,n])=>`<button class="btn" data-l="${k}">${esc(n)}</button>`).join('');
  $$('[data-l]',p).forEach(b=>b.onclick=()=>{L.setLang(b.dataset.l);p.hidden=true;res()})})}

/* ---------- login ---------- */
function showLogin(){clearTimers();$('#login').hidden=false;$('#main').hidden=true;$('#nav').hidden=true;
  // nell'app Android: si può tornare all'indirizzo anche senza aver fatto il login
  if(window.AstralApp&&window.AstralApp.openSetup){$('#lapp').hidden=false;$('#lchg').onclick=()=>window.AstralApp.openSetup()}
  setTimeout(()=>$('#luser').focus(),50)}
$('#lform').addEventListener('submit',async e=>{
  e.preventDefault();$('#lerr').textContent='';
  try{await api('/api/login',{user:$('#luser').value.trim(),password:$('#lpw').value});$('#lpw').value='';await boot()}
  catch(err){$('#lerr').textContent=err.message}
});
async function boot(){
  A.me=await api('/api/me');paintBrand();
  $('#login').hidden=true;$('#main').hidden=false;$('#adminb').hidden=!A.me.admin;
  render();
  if(A.me.update)showUpdate();
}

/* ---------- nuova versione del pannello ---------- */
function copyText(t){if(navigator.clipboard&&window.isSecureContext)return navigator.clipboard.writeText(t);
  const a=document.createElement('textarea');a.value=t;a.style.position='fixed';a.style.opacity='0';document.body.appendChild(a);a.select();
  try{document.execCommand('copy')}finally{a.remove()}return Promise.resolve()}
function appOld(u){try{return window.AstralApp&&u.apk&&+window.AstralApp.version()<+u.version}catch{return false}}
function showUpdate(){const u=A.me.update;A.updShown=Date.now();
  if(u.running)return panelUpdating(u);
  sheet(`<h3>${esc(T('È uscito Astral Panel v{0}',u.version))}</h3><p>${T('Hai la v{0}.',esc(u.current))} ${T('Server, mondi e impostazioni restano come sono.')}</p>
    ${u.can_install?`<p class="meta">${T('«Aggiorna ora» installa la nuova versione direttamente sul server. I server Minecraft restano accesi, il pannello si riavvia in pochi secondi.')}</p>`
      :`<p>${T('Per aggiornare, sulla macchina del pannello lancia:')}</p><code class="cline">${esc(u.command)}</code>`}
    ${appOld(u)?`<p class="meta">${T('C\'è anche una nuova versione dell\'app Android.')}</p>`:''}
    <div style="display:grid;gap:10px">
    ${u.can_install?`<button class="btn pri" id="uin">${I.up} ${T('Aggiorna ora')}</button>`:`<button class="btn pri" id="ucp">${T('Copia il comando')}</button>`}
    ${appOld(u)?`<a class="btn" href="${esc(u.apk)}" target="_blank" rel="noopener">${T('Scarica la nuova app')}</a>`:''}
    ${u.can_install?`<button class="btn" id="ucp">${T('Copia il comando')}</button>`:''}
    ${u.url?`<a class="btn" href="${esc(u.url)}" target="_blank" rel="noopener">${T('Cosa c\'è di nuovo')}</a>`:''}<button class="btn" data-close>${T('Più tardi')}</button></div>`,
    el=>{el.querySelector('#ucp').onclick=()=>copyText(u.command).then(()=>toast(T('Comando copiato')),()=>toast(T('Copialo a mano')));
      const b=el.querySelector('#uin');b&&(b.onclick=()=>{b.disabled=true;api('/api/panel/update',{}).then(()=>panelUpdating(u)).catch(e=>{b.disabled=false;toast(e.message)})})})}
function panelUpdating(u){
  sheet(`<h3>${esc(T('Aggiorno Astral Panel alla v{0}…',u.version))}</h3><p>${T('Ci vuole circa un minuto. Il pannello si riavvia da solo: non chiudere questa pagina.')}</p>
    <div class="bar"><b id="upbar" style="width:8%"></b></div><p class="meta" id="upmsg">${T('Scarico la nuova versione…')}</p>`);
  const t0=Date.now();let seenDown=false;
  const tick=async()=>{
    if(!$('#upbar'))return;
    $('#upbar').style.width=Math.min(95,8+(Date.now()-t0)/1500)+'%';
    try{const st=await api('/api/panel/update');
      if(+st.version>=+u.version){$('#upbar').style.width='100%';$('#upmsg').textContent=T('Fatto! Ricarico il pannello…');
        if(appOld(u))toast(T('Ricordati di scaricare anche la nuova app'));setTimeout(()=>location.reload(),1500);return}
      if(st.state==='error'){$('#upmsg').innerHTML=T('Aggiornamento non riuscito. Ultime righe:')+`<code class="cline">${esc(st.log.split('\n').slice(-8).join('\n'))}</code>`;return}
      if(seenDown)$('#upmsg').textContent=T('Il pannello è ripartito, controllo la versione…');
    }catch{seenDown=true;$('#upmsg').textContent=T('Il pannello si sta riavviando…')}
    if(Date.now()-t0>300000){$('#upmsg').textContent=T('Ci sta mettendo troppo: ricarica la pagina tra poco, o lancia il comando a mano.');return}
    setTimeout(tick,2000)};
  setTimeout(tick,2000)}
function appVersion(){try{return window.AstralApp&&window.AstralApp.version?String(window.AstralApp.version()):''}catch{return ''}}
function versionsCard(){const u=A.me.update,av=appVersion();
  return `<div class="card"><h2>${T('Versioni')}</h2>
    <div class="kv"><span>${T('Pannello (sul server)')}</span><b>v${esc(A.me.version)}</b></div>
    ${av?`<div class="kv"><span>${T('App Android')}</span><b>v${esc(av)}</b></div>`:''}
    ${u?`<div class="kv"><span>${T('Ultima disponibile')}</span><b>v${esc(u.version)}</b></div><button class="btn pri wide" id="vupd" style="margin-top:12px">${I.up} ${T('Aggiorna')}</button>`
      :A.me.admin?`<p class="meta">${T('Il pannello è aggiornato.')}</p>`:''}</div>`}
const updateBanner=()=>A.me&&A.me.update?`<button class="card upd" id="updb">${I.up}<span><b>${esc(T('È uscito Astral Panel v{0}',A.me.update.version))}</b><span class="sub">${T('Tocca per vedere come aggiornare')}</span></span></button>`:'';

/* ---------- router ---------- */
function parse(){const p=(location.hash.replace(/^#\/?/,'')||'').split('/').filter(Boolean).map(decodeURIComponent);
  if(p[0]==='s'&&p[1])return{v:'server',sid:p[1],tab:p[2]||'overview'};
  if(p[0]==='new')return{v:'create'};if(p[0]==='admin')return{v:'admin',tab:p[1]||'users'};if(p[0]==='account')return{v:'account'};
  return{v:'home'}}
window.addEventListener('hashchange',()=>{closeSheet();render()});
function head(title,back){$('#title').textContent=title;$('#back').hidden=!back;if(back)$('#back').href=back}
function setNav(items){const n=$('#nav');if(!items){n.hidden=true;return}n.hidden=false;
  $('#navin').innerHTML=items.map(i=>`<a href="${i.href}" ${i.on?'aria-current="page"':''}>${i.icon}${esc(i.label)}</a>`).join('')}
async function render(){
  if(!A.me)return;clearTimers();A.dirty=false;window.scrollTo(0,0);const r=parse(),v=$('#view');
  v.innerHTML='<div class="empty"><span class="spin"></span></div>';
  try{
    if(r.v==='home')return home(v);
    if(r.v==='create')return create(v);
    if(r.v==='admin')return admin(v,r.tab);
    if(r.v==='account')return account(v);
    return server(v,r.sid,r.tab);
  }catch(e){v.innerHTML=`<div class="card empty">${esc(e.message)}</div>`}
}

/* ---------- pezzi comuni ---------- */
const pill=st=>`<span class="pill ${st}"><i></i>${esc(STATES[st]?T(STATES[st]):st)}</span>`;
function meter(label,pct,detail){pct=Math.max(0,Math.min(100,pct||0));
  return `<div class="meter"><div>${esc(label)}<span>${esc(detail)}</span></div><div class="bar"><b style="width:${pct.toFixed(1)}%"></b></div></div>`}
function jobsCard(list,title=T('Attività in corso')){const run=list.filter(j=>j.status==='running'||(j.age??Date.now()/1000-j.ended)<(j.status==='error'?120:20));if(!run.length)return'';
  return `<div class="card"><h2>${esc(title)}</h2>${run.map(j=>`<div class="job"><div class="meter"><div>${esc(T(j.label))}<span>${j.status==='error'?T('Errore'):j.status==='done'?T('Fatto'):j.progress+'%'}</span></div><div class="bar"><b style="width:${j.status==='error'?100:j.progress}%;${j.status==='error'?'background:var(--bad)':''}"></b></div></div><div class="meta">${esc(T(j.msg))}</div></div>`).join('')}</div>`}
function waitJob(id,onDone){const t=setInterval(async()=>{try{const j=(await api('/api/jobs')).jobs.find(x=>x.id===id);if(!j||j.status==='running')return;clearInterval(t);
  if(j.status==='error')toast(T('Errore: {0}',T(j.msg)));else{toast(T(j.msg));onDone&&onDone(j)}}catch{clearInterval(t)}},1500);A.timers.push(t)}

function chart(svg,hist,o){
  const draw=()=>{const W=svg.clientWidth,H=svg.clientHeight;if(!W)return;
    const now=Date.now()/1000,from=now-o.range*3600,pts=hist.filter(h=>h[0]>=from),idx=o.idx;
    if(pts.length<2){svg.innerHTML=`<text x="${W/2}" y="${H/2}" text-anchor="middle">${T('Il grafico si riempie un punto al minuto')}</text>`;o.note&&(o.note.textContent='');return}
    const vals=pts.map(p=>p[idx]),mx=Math.max(o.min||1,...vals)*1.15,Lm=40,B=22,Tm=8;
    const X=t=>Lm+(t-from)/(now-from)*(W-Lm-6),Y=v=>Tm+(1-v/mx)*(H-Tm-B);
    let d='';pts.forEach((p,i)=>{const x=X(p[0]).toFixed(1),y=Y(p[idx]).toFixed(1);d+=i?(o.step?`H${x}V${y}`:`L${x},${y}`):`M${x},${y}`});
    let g='';const step=o.range<=6?1:4;
    for(let h=0;h<=o.range;h+=step){if(W<360&&h%(step*2))continue;const t=now-h*3600;g+=`<text x="${X(t)}" y="${H-4}" text-anchor="${h?'middle':'end'}">${h?new Date(t*1000).toLocaleTimeString(L.locale(),{hour:'2-digit',minute:'2-digit'}):T('ora')}</text>`}
    const top=o.step?Math.ceil(mx/1.15):Math.round(mx/1.15);
    g+=`<line x1="${Lm}" x2="${W-6}" y1="${Y(top)}" y2="${Y(top)}" stroke="var(--line)" stroke-dasharray="3 4"/><text x="${Lm-6}" y="${Y(top)+4}" text-anchor="end">${top}${o.unit}</text><line x1="${Lm}" x2="${W-6}" y1="${Y(0)}" y2="${Y(0)}" stroke="var(--line)" stroke-width="2"/><text x="${Lm-6}" y="${Y(0)+4}" text-anchor="end">0</text>`;
    svg.innerHTML=`<defs><linearGradient id="gr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--acc);stop-opacity:.45"/><stop offset="1" style="stop-color:var(--acc);stop-opacity:0"/></linearGradient></defs>${g}<path d="${d}V${Y(0)}H${X(pts[0][0]).toFixed(1)}Z" fill="url(#gr)"/><path d="${d}" fill="none" style="stroke:var(--acc)" stroke-width="2.5" stroke-linejoin="round"/>`;
    const peak=Math.max(...vals),avg=vals.reduce((a,b)=>a+b,0)/vals.length;
    o.note&&(o.note.textContent=T('Picco {0} · media {1}',o.fmt(peak),o.fmt(avg)))};
  if(svg._ro)svg._ro.disconnect();svg._ro=new ResizeObserver(draw);svg._ro.observe(svg);draw();
}
function chartCard(modes){return `<div class="card"><h2>${T('Andamento')}</h2><div class="chips">${modes.map((m,i)=>`<button class="chip" data-m="${i}" aria-pressed="${!i}">${T(m)}</button>`).join('')}<span style="flex:1"></span><button class="chip" data-r="6" aria-pressed="true">${T('6 ore')}</button><button class="chip" data-r="24" aria-pressed="false">${T('24 ore')}</button></div><div class="fig"><svg id="chart"></svg></div><div class="meta" id="chartnote"></div></div>`}
function bindChart(v,getHist,defs){let m=0,range=6;const go=()=>chart($('#chart'),getHist(),{...defs[m],range,note:$('#chartnote')});
  $$('[data-m]',v).forEach(b=>b.onclick=()=>{m=+b.dataset.m;$$('[data-m]',v).forEach(x=>x.setAttribute('aria-pressed',x===b));go()});
  $$('[data-r]',v).forEach(b=>b.onclick=()=>{range=+b.dataset.r;$$('[data-r]',v).forEach(x=>x.setAttribute('aria-pressed',x===b));go()});
  return go}

/* ---------- home: elenco server ---------- */
function home(v){
  head(L.brand(A.me.title),null);setNav(null);
  let mhist=[],go=null;
  const paint=o=>{A.ov=o;
    const m=o.machine;
    const list=o.servers.map(s=>{const on=s.state==='online';return `<div class="card srv ${on?'on':s.state==='offline'||s.state==='crashed'?'off':''}" data-go="#/s/${enc(s.id)}" role="link" tabindex="0">
      ${block()}<div><h3>${esc(s.name)}</h3>${pill(s.state)}<div class="stats"><span><b>${s.ping?s.ping.players+'/'+s.ping.max:'–'}</b> ${T('giocatori')}</span><span>CPU <b>${s.cpu.toFixed(0)}%</b></span><span>RAM <b>${fmtB(s.mem)}</b></span><span>${T('porta')} <b>${s.port}</b></span></div></div>
      </div>`}).join('');
    v.innerHTML=updateBanner()+jobsCard(o.jobs)+(list||`<div class="card empty">${A.me.admin?T('Ancora nessun server: creane uno!'):T('Non hai ancora accesso a nessun server. Chiedi a un amministratore.')}</div>`)
      +(A.me.admin?`<a class="btn pri wide" href="#/new" style="margin-bottom:14px">${I.plus}${T('Nuovo server')}</a>`:'')
      +(m?`<div class="split"><div class="card"><h2>${T('La macchina')}</h2>${meter('CPU',m.cpu,`${m.cpu.toFixed(0)}% · ${m.cores} core`)}${meter(T('Memoria'),100*m.mem_used/(m.mem_total||1),m.mem_total?T('{0} di {1}',fmtB(m.mem_used),fmtB(m.mem_total)):T('n/d'))}${meter(T('Disco'),100*m.disk_used/(m.disk_total||1),T('{0} di {1}',fmtB(m.disk_used),fmtB(m.disk_total)))}${m.uptime?`<div class="meta">${T('Accesa da {0}',fmtUp(m.uptime))}</div>`:''}</div>${chartCard(['CPU'])}</div>`:'');
    const ub=$('#updb');ub&&(ub.onclick=showUpdate);
    $$('[data-go]',v).forEach(c=>{c.onclick=()=>location.hash=c.dataset.go;c.onkeydown=e=>{if(e.key==='Enter')location.hash=c.dataset.go}});
    if(m){go=bindChart(v,()=>mhist,[{idx:1,unit:'%',min:10,fmt:x=>x.toFixed(0)+'%'}]);go()}
  };
  every(()=>api('/api/overview').then(paint).catch(e=>v.innerHTML=`<div class="card empty">${esc(e.message)}</div>`),4000);
  if(A.me.admin)every(()=>api('/api/machine/history').then(r=>{mhist=r.hist;go&&go()}).catch(()=>{}),60000);
}

/* ---------- server ---------- */
const TABS=[['overview','Server',I.home,null],['console','Console',I.term,'console'],['players','Giocatori',I.people,'players'],['files','File',I.folder,'files'],['more','Altro',I.more,null]];
async function loadSrv(sid){A.srv=await api('/api/servers/'+enc(sid));A.sid=sid;return A.srv}
const can=p=>A.srv&&A.srv.perms.includes(p);
async function server(v,sid,tab){
  const s=await loadSrv(sid);
  head(s.name,tab==='overview'||TABS.some(t=>t[0]===tab)?'#/':`#/s/${enc(sid)}/more`);
  const navTab=['backups','tasks','settings','updates','plugins','crash'].includes(tab)?'more':tab;
  setNav(TABS.filter(t=>!t[3]||can(t[3])).map(t=>({href:`#/s/${enc(sid)}/${t[0]}`,label:T(t[1]),icon:t[2],on:t[0]===navTab})));
  ({overview,console:consoleView,players,files:filesView,more,backups:backupsView,tasks:tasksView,settings:settingsView,updates:updatesView,plugins:pluginsView,crash:crashView}[tab]||overview)(v,sid);
}

function overview(v,sid){
  const pc=can('power'),cc=can('console');
  v.innerHTML=`<div id="jobs"></div><div class="card" id="hero"><div class="hero">${block()}<div><span id="pill"></span><div class="big" id="pcount">–</div><div class="meta" id="pmeta"></div></div></div><div class="motd" id="motd" hidden></div><div class="msg" id="amsg" hidden></div></div><div id="alerts"></div>
  ${pc?`<div class="row3 big-btns"><button class="btn pri" id="b-start">${I.play}${T('Avvia')}</button><button class="btn" id="b-restart">${I.restart}${T('Riavvia')}</button><button class="btn bad" id="b-stop">${I.stop}${T('Ferma')}</button></div><div style="text-align:center;margin-top:10px" id="killrow" hidden><button class="btn sm" id="b-kill">${T("Forza l'arresto")}</button></div>`:''}
  ${cc?`<div class="quick"><button class="btn q" data-cmd="save-all">${I.save}${T('Salva')}</button><button class="btn q" data-cmd="time set day">${I.sun}${T('Giorno')}</button><button class="btn q" data-cmd="weather clear">${I.cloud}${T('Sereno')}</button><button class="btn" id="b-say">${I.chat}${T('Messaggio')}</button></div>`:''}
  <div style="height:14px"></div><div class="split"><div class="card"><h2>${T('Risorse')}</h2><div id="meters"></div></div>${chartCard(['Giocatori','CPU','RAM'])}</div>`;
  let hist=[];
  const go=bindChart(v,()=>hist,[{idx:3,unit:'',min:4,step:true,fmt:x=>x.toFixed(x%1?1:0)},{idx:1,unit:'%',min:10,fmt:x=>x.toFixed(0)+'%'},{idx:2,unit:'',min:512,fmt:x=>fmtB(x*1048576)}]);
  const paint=s=>{const st=s.state,p=s.ping;
    $('#hero').className='card '+(st==='online'?'on':st==='offline'||st==='crashed'?'off':'');
    $('#pill').innerHTML=pill(st);
    $('#pcount').innerHTML=p?`${p.players}<small> / ${p.max}</small>`:'–';
    $('#pmeta').textContent=p?T('giocatori online · {0} · {1} ms',p.version,p.latency):st==='starting'?T('aspetto che il mondo si carichi…'):st==='crashed'?T('guarda la console per capire cosa è successo'):T('il server è spento');
    $('#motd').hidden=!(p&&p.motd);$('#motd').textContent=p?p.motd:'';
    $('#amsg').hidden=!s.msg;$('#amsg').textContent=s.msg?T(s.msg):'';
    if(pc){$('#b-start').disabled=!['offline','crashed'].includes(st);$('#b-stop').disabled=st!=='online';$('#b-restart').disabled=st!=='online';$('#killrow').hidden=!['stopping','starting'].includes(st)}
    $$('.quick .btn',v).forEach(b=>b.disabled=st!=='online');
    $('#meters').innerHTML=meter('CPU',s.cpu,T('{0}% della macchina',s.cpu.toFixed(0)))+meter(T('Memoria'),100*s.mem/memB(s.settings.mem),T('{0} di {1}',fmtB(s.mem),s.settings.mem))
      +`<div class="meta">${s.uptime?T('Acceso da {0} · ',fmtUp(s.uptime)):''}${esc(typeName(s.type))} ${esc(s.version)} · ${T('porta {0}',s.port)}</div>`;
    $('#jobs').innerHTML=jobsCard(s.jobs);
    const pend=s.pending&&[s.pending.jar&&s.pending.jar.label,...s.pending.plugins].filter(Boolean);
    $('#alerts').innerHTML=(s.crash?`<div class="card alert"><a href="#/s/${enc(sid)}/crash">${I.alert}<span><b>${T('Perché si è fermato')}</b><span class="sub">${esc(T(s.crash.title))}${s.crash.count>1?' '+T('(e altro)'):''}</span></span></a><button class="x" id="crx" aria-label="${esc(T('Chiudi'))}">×</button></div>`:'')
      +(pend&&pend.length?`<div class="note">${I.up} ${T('Aggiornamenti pronti, si installano al prossimo riavvio: {0}',esc(pend.join(', ')))}</div>`:'');
    const x=$('#crx');x&&(x.onclick=()=>api(`/api/servers/${enc(sid)}/crash`,{}).then(()=>{A.srv.crash=null;$('#alerts .alert').remove()}).catch(e=>toast(e.message)));
  };
  paint(A.srv);
  every(()=>loadSrv(sid).then(paint).catch(()=>{}),4000);
  every(()=>api(`/api/servers/${enc(sid)}/history`).then(r=>{hist=r.hist;go()}).catch(()=>{}),60000);
  const power=(a,warn)=>act(`/api/servers/${enc(sid)}/power`,{action:a,warn},T({start:'Avvio in corso…',stop:'Spegnimento in corso…',restart:'Riavvio in corso…',kill:'Arresto forzato'}[a])).then(()=>setTimeout(()=>loadSrv(sid).then(paint),800));
  const warnBox=`<label class="check" style="margin-bottom:12px"><input type="checkbox" id="warn" checked><span>${T('Avvisa i giocatori un minuto prima')}<small>${T('Scrive un messaggio in chat e aspetta 60 secondi')}</small></span></label>`;
  if(pc){
    $('#b-start').onclick=()=>power('start');
    const ps=a=>{const on=A.srv.ping&&A.srv.ping.players;sheet(`<h3>${esc(T(a==='stop'?'Fermare {0}?':'Riavviare {0}?',A.srv.name))}</h3><p>${a==='stop'?T('Il mondo viene salvato prima di spegnersi.'):T('Ci vuole circa un minuto.')}</p>${on?warnBox:''}<div class="grid2"><button class="btn" data-close>${T('Annulla')}</button><button class="btn ${a==='stop'?'bad':'pri'}" id="okb">${a==='stop'?T('Ferma'):T('Riavvia')}</button></div>`,el=>el.querySelector('#okb').onclick=()=>{const w=el.querySelector('#warn');closeSheet();power(a,w&&w.checked)})};
    $('#b-stop').onclick=()=>ps('stop');$('#b-restart').onclick=()=>ps('restart');
    $('#b-kill').onclick=()=>confirm2(T("Forzare l'arresto?"),T('Il server viene chiuso subito, senza salvare. Usalo solo se è bloccato.'),T('Forza'),'bad',()=>power('kill'));
  }
  if(cc){
    $$('.q',v).forEach(b=>b.onclick=()=>act(`/api/servers/${enc(sid)}/command`,{command:b.dataset.cmd},T('Fatto: {0}',b.dataset.cmd)));
    $('#b-say').onclick=()=>ask(T('Messaggio a tutti'),T('Invia'),'',t=>t&&act(`/api/servers/${enc(sid)}/command`,{command:'say '+t},T('Messaggio inviato')),T('Compare nella chat di gioco.'));
  }
}

/* console dal vivo */
const CHAT=/<[^>]+>|joined the game|left the game|issued server command|advancement|was slain|died|fell|drowned|blew up|\[Server\]/;
function lineHtml(l){
  const cls=/^> /.test(l)?'c':/\[Astral Panel\]/.test(l)?'p':/ERROR|Exception|SEVERE/.test(l)?'e':/WARN/.test(l)?'w':CHAT.test(l)?'ch':'';
  const m=l.match(/^(\[[^\]]*\])(.*)$/);return `<div class="${cls}">${m?`<span class="ts">${esc(m[1])}</span>${esc(m[2])}`:esc(l)}</div>`}
function consoleView(v,sid){
  v.innerHTML=`<div class="note" id="offnote" hidden>${T('Il server è spento: i comandi funzionano quando è acceso.')}</div>
  <div class="chips scroll"><button class="chip" id="cchat" aria-pressed="false">${T('Solo chat e accessi')}</button><input type="search" id="cfind" placeholder="${T('Cerca')}" style="min-height:36px;width:150px;padding:4px 12px;border-radius:99px"></div>
  <div class="term" id="term" aria-live="off"></div>
  <div class="chips scroll" style="margin:10px 0 8px" id="cchips"></div>
  <form class="field" id="cform"><input type="text" id="cin" placeholder="${T('Comando, es. give Steve diamond 5')}" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="btn pri" type="submit" aria-label="${T('Invia')}" style="min-width:56px">${I.play}</button></form>`;
  const term=$('#term');let lines=[],off=-1,chat=false,q='',busy=false;
  const paint=(append)=>{const atEnd=term.scrollHeight-term.scrollTop-term.clientHeight<60;
    const show=lines.filter(l=>(!chat||CHAT.test(l))&&(!q||l.toLowerCase().includes(q)));
    if(append&&!chat&&!q)term.insertAdjacentHTML('beforeend',append.map(lineHtml).join(''));else term.innerHTML=show.slice(-1500).map(lineHtml).join('')||`<div class="ts">${T('Nessuna riga ancora.')}</div>`;
    if(atEnd||append===null)term.scrollTop=term.scrollHeight};
  const poll=async()=>{if(busy)return;busy=true;try{const r=await api(`/api/servers/${enc(sid)}/console?offset=${off}`);
    const neu=r.text?r.text.replace(/\n$/,'').split('\n'):[];
    if(r.reset){lines=neu;off=r.offset;paint(null)}else if(neu.length){lines=lines.concat(neu);if(lines.length>3000){lines=lines.slice(-2000);paint(null)}else paint(neu);off=r.offset}else off=r.offset}catch{}busy=false};
  every(poll,1000);
  every(()=>loadSrv(sid).then(s=>$('#offnote').hidden=['online','starting'].includes(s.state)).catch(()=>{}),5000);
  $('#cchat').onclick=()=>{chat=!chat;$('#cchat').setAttribute('aria-pressed',chat);paint(null)};
  $('#cfind').oninput=e=>{q=e.target.value.toLowerCase();paint(null)};
  const CH=['list','save-all','time set day','weather clear','difficulty normal','whitelist on','gamerule keepInventory true','tps'];
  $('#cchips').innerHTML=CH.map(c=>`<button class="chip" type="button">${esc(c)}</button>`).join('');
  $('#cchips').onclick=e=>{const b=e.target.closest('.chip');if(b){$('#cin').value=b.textContent;$('#cin').focus()}};
  let hist=store.get('chist',[]),hi=-1;
  $('#cform').onsubmit=e=>{e.preventDefault();const c=$('#cin').value.trim().replace(/^\//,'');if(!c)return;
    hist=[c,...hist.filter(x=>x!==c)].slice(0,40);store.set('chist',hist);hi=-1;$('#cin').value='';
    api(`/api/servers/${enc(sid)}/command`,{command:c}).then(()=>setTimeout(poll,250)).catch(e=>toast(e.message))};
  $('#cin').onkeydown=e=>{if(e.key==='ArrowUp'&&hist.length){hi=Math.min(hi+1,hist.length-1);$('#cin').value=hist[hi];e.preventDefault()}
    if(e.key==='ArrowDown'){hi=Math.max(hi-1,-1);$('#cin').value=hi<0?'':hist[hi];e.preventDefault()}};
}

/* giocatori */
function avatar(name){let h=0;for(const c of name)h=(h*31+c.charCodeAt(0))>>>0;
  const pal=['b1','b2','b4','line','b3'],bg=pal[h%5],fg=pal[(h%5+2)%5];let r='';
  for(let y=0;y<8;y++)for(let x=0;x<4;x++){h=(h*1103515245+12345)>>>0;if((h>>16)&1)r+=`<rect x="${x}" y="${y}" width="1" height="1" style="fill:var(--${fg})"/><rect x="${7-x}" y="${y}" width="1" height="1" style="fill:var(--${fg})"/>`}
  return `<svg viewBox="0 0 8 8" aria-hidden="true"><rect width="8" height="8" style="fill:var(--${bg})"/>${r}<rect x="2" y="3" width="1" height="1" style="fill:hsl(var(--h) 70% 9%)"/><rect x="5" y="3" width="1" height="1" style="fill:hsl(var(--h) 70% 9%)"/></svg>`}
function players(v,sid){
  v.innerHTML=`<div class="card"><h2 id="plh">${T('Online')}</h2><div id="plist"><div class="empty"><span class="spin"></span></div></div></div>
  <div class="card"><h2>${T('Whitelist e ban')}</h2><form class="field" id="wlform"><input type="text" id="wlname" placeholder="${T('Nome giocatore')}" autocomplete="off" autocapitalize="off" maxlength="16"><button class="btn pri" type="submit">${T('Aggiungi')}</button></form>
  <div id="lists"></div></div>`;
  let P=null;
  const pa=(n,a)=>act(`/api/servers/${enc(sid)}/players`,{name:n,action:a}).then(r=>{toast(T(r.out).slice(0,140));setTimeout(load,700)});
  const paint=()=>{
    $('#plh').textContent=T('Online ({0})',P.online.length);
    $('#plist').innerHTML=P.online.length?P.online.map(n=>`<button class="list-row" data-p="${esc(n)}">${avatar(n)}<b class="grow">${esc(n)}</b>${P.ops.includes(n)?'<span class="tag">OP</span>':''}</button>`).join('')
      :`<div class="empty">${P.running?T('Nessuno sta giocando in questo momento'):T('Il server è spento')}</div>`;
    const lst=(t,arr,a)=>`<details ${t==='Whitelist'?'open':''} style="margin-top:12px"><summary style="font-weight:800;min-height:36px;cursor:pointer">${T(t)} (${arr.length})</summary><div class="chips" style="margin-top:6px">${arr.length?arr.map(n=>`<button class="chip" data-p="${esc(n)}" data-a="${a}">${esc(n)} ✕</button>`).join(''):`<span class="meta">${T('Vuota')}</span>`}</div></details>`;
    $('#lists').innerHTML=lst('Whitelist',P.whitelist,'wl_remove')+lst('Bannati',P.banned,'pardon')+lst('Operatori',P.ops,'deop');
  };
  const load=()=>api(`/api/servers/${enc(sid)}/players`).then(r=>{P=r;paint()}).catch(e=>$('#plist').innerHTML=`<div class="empty">${esc(e.message)}</div>`);
  every(load,6000);
  const PA={wl_remove:'Togliere dalla whitelist',pardon:'Togliere il ban',deop:'Togliere i poteri da operatore'};
  v.onclick=e=>{const b=e.target.closest('[data-p]');if(!b||!P)return;const n=b.dataset.p;
    if(b.dataset.a)return confirm2(n,T(PA[b.dataset.a])+'?',T('Conferma'),'pri',()=>pa(n,b.dataset.a));
    const op=P.ops.includes(n);
    sheet(`<div class="list-row" style="margin-bottom:10px">${avatar(n)}<h3 style="margin:0">${esc(n)}</h3></div><div class="grid2">
      <button class="btn" data-x="survival">${T('Sopravvivenza')}</button><button class="btn" data-x="creative">${T('Creativa')}</button>
      <button class="btn" data-x="adventure">${T('Avventura')}</button><button class="btn" data-x="spectator">${T('Spettatore')}</button>
      <button class="btn" data-x="${op?'deop':'op'}">${op?T('Togli OP'):T('Rendi OP')}</button><button class="btn" data-x="kick">${T('Espelli')}</button>
      <button class="btn bad" data-x="ban" style="grid-column:1/-1">${T('Banna')}</button></div><button class="btn wide" style="margin-top:10px" data-close>${T('Chiudi')}</button>`,
      el=>$$('[data-x]',el).forEach(x=>x.onclick=()=>{const a=x.dataset.x;closeSheet();
        if(a==='ban')return confirm2(T('Bannare {0}?',n),T('Non potrà più entrare finché non togli il ban.'),T('Banna'),'bad',()=>pa(n,a));pa(n,a)}))};
  $('#wlform').onsubmit=e=>{e.preventDefault();const n=$('#wlname').value.trim();
    if(!/^[A-Za-z0-9_]{1,16}$/.test(n))return toast(T('Nome non valido: solo lettere, numeri e _'));pa(n,'wl_add');$('#wlname').value=''};
}

/* file */
const TEXT_EXT=/\.(txt|properties|json|ya?ml|toml|cfg|conf|ini|log|sh|bat|md|mcmeta|csv|xml|js|lang|secret|gitignore)$|^[^.]+$/i;
function filesView(v,sid){
  const key='fpath.'+sid;let path=sessionStorage.getItem(key)||'';
  const base=`/api/servers/${enc(sid)}/files`;
  const load=async()=>{sessionStorage.setItem(key,path);let r;
    try{r=await api(`${base}?path=${enc(path)}`)}catch(e){if(path){path='';return load()}v.innerHTML=`<div class="card empty">${esc(e.message)}</div>`;return}
    const parts=r.path?r.path.split('/'):[];
    v.innerHTML=`<div class="card"><div class="crumbs"><a href="#" data-cd="">${esc(A.srv.name)}</a>${parts.map((p,i)=>`/<a href="#" data-cd="${esc(parts.slice(0,i+1).join('/'))}">${esc(p)}</a>`).join('')}</div>
      <div class="toolbar"><label class="btn sm pri">${I.up}${T('Carica')}<input type="file" id="fup" multiple hidden></label><button class="btn sm" id="fnewd">${I.folder}${T('Cartella')}</button><button class="btn sm" id="fnewf">${I.file}File</button></div>
      <div id="upl"></div>
      ${r.entries.length?r.entries.map(e=>`<button class="list-row" data-n="${esc(e.name)}" data-d="${e.dir?1:0}" data-s="${e.size}">${e.dir?I.folder:I.file}<span class="grow">${esc(e.name)}<span class="sub">${e.dir?T('cartella'):fmtB(e.size)+' · '+fmtT(e.mtime)}</span></span></button>`).join(''):`<div class="empty">${T('Cartella vuota')}</div>`}</div>`;
    $$('[data-cd]',v).forEach(a=>a.onclick=e=>{e.preventDefault();path=a.dataset.cd;load()});
    $('#fup').onchange=e=>uploadAll([...e.target.files]);
    $('#fnewd').onclick=()=>ask(T('Nuova cartella'),T('Crea'),'',n=>n&&act(base+'/mkdir',{path:join(n)}).then(load));
    $('#fnewf').onclick=()=>ask(T('Nuovo file'),T('Crea'),T('nuovo.txt'),n=>n&&act(base+'/write',{path:join(n),content:''}).then(()=>{load();edit(join(n))}));
    $$('.list-row',v).forEach(b=>b.onclick=()=>{const n=b.dataset.n;if(b.dataset.d==='1'){path=join(n);return load()}fileSheet(n,+b.dataset.s)});
  };
  const join=n=>(path?path+'/':'')+n;
  const fileSheet=(n,size)=>{const p=join(n),text=TEXT_EXT.test(n)&&size<2e6,zip=/\.zip$/i.test(n);
    sheet(`<h3>${esc(n)}</h3><p>${fmtB(size)}</p><div style="display:grid;gap:10px">
      ${text?`<button class="btn pri" id="fo">${T('Apri e modifica')}</button>`:''}
      <a class="btn" href="${base}/download?path=${enc(p)}" download="${esc(n)}" data-close>${I.down}${T('Scarica')}</a>
      ${zip?`<button class="btn" id="fz">${T('Estrai qui')}</button>`:''}
      <div class="grid2"><button class="btn" id="fr">${T('Rinomina')}</button><button class="btn bad" id="fd">${T('Elimina')}</button></div>
      <button class="btn" data-close>${T('Chiudi')}</button></div>`,el=>{
      text&&(el.querySelector('#fo').onclick=()=>edit(p));
      zip&&(el.querySelector('#fz').onclick=()=>{closeSheet();act(base+'/unzip',{path:p},T('Archivio estratto')).then(load)});
      el.querySelector('#fr').onclick=()=>ask(T('Rinomina'),T('Rinomina'),n,nn=>nn&&nn!==n&&act(base+'/rename',{from:p,to:join(nn)},T('Rinominato')).then(load));
      el.querySelector('#fd').onclick=()=>confirm2(T('Eliminare {0}?',n),T('Non si può annullare. Se ti serve, fai prima un backup.'),T('Elimina'),'bad',()=>act(base+'/delete',{paths:[p]},T('Eliminato')).then(load));
    })};
  const edit=async p=>{let c;try{c=(await api(`${base}/read?path=${enc(p)}`)).content}catch(e){return toast(e.message)}
    sheet(`<h3>${esc(p.split('/').pop())}</h3><textarea id="ed" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea><div class="grid2" style="margin-top:10px"><button class="btn" data-close>${T('Chiudi')}</button><button class="btn pri" id="eds">${I.save}${T('Salva')}</button></div>`,el=>{
      const t=el.querySelector('#ed');t.value=c;
      el.querySelector('#eds').onclick=()=>act(base+'/write',{path:p,content:t.value},T('Salvato')).then(()=>{closeSheet();load()});
    },true)};
  const uploadAll=async fs=>{const box=$('#upl');
    for(const f of fs){box.innerHTML=meter(T('Carico {0}',f.name),0,'0%');
      try{await new Promise((res,rej)=>{const x=new XMLHttpRequest();x.open('POST',`${base}/upload?path=${enc(path)}&name=${enc(f.name)}`);x.setRequestHeader('X-Astral','1');x.setRequestHeader('X-Lang',L.lang||'it');
        x.upload.onprogress=e=>{if(e.total)box.innerHTML=meter(T('Carico {0}',f.name),100*e.loaded/e.total,Math.round(100*e.loaded/e.total)+'%')};
        x.onload=()=>{if(x.status===200)res();else{let m=T('Errore {0}',x.status);try{m=T(JSON.parse(x.responseText).error)}catch{}rej(new Error(m))}};
        x.onerror=()=>rej(new Error(T('Caricamento interrotto')));x.send(f)})}catch(e){toast(f.name+': '+e.message)}}
    box.innerHTML='';toast(T('Caricamento finito'));load()};
  load();
}

/* altro */
function more(v,sid){const s=A.srv,lk=(h,ic,t,sub)=>`<a class="list-row" href="#/s/${enc(sid)}/${h}">${ic}<span class="grow"><b>${T(t)}</b><span class="sub">${T(sub)}</span></span></a>`;
  v.innerHTML=`<div class="card">${[can('backups')&&lk('backups',I.box,'Backup','Copie di sicurezza del mondo e dei file'),can('schedules')&&lk('tasks',I.clock,'Pianificazioni','Riavvii, backup e comandi automatici'),s.plugins&&can('files')&&lk('plugins',I.puzzle,s.type==='fabric'?'Mod':'Plugin','Installa e aggiorna da Modrinth'),s.jar_updates&&can('settings')&&lk('updates',I.up,'Aggiornamenti','Nuove build e nuove versioni di Minecraft'),can('console')&&lk('crash',I.alert,'Diagnosi dei crash','Perché il server si è fermato e come rimediare'),can('settings')&&lk('settings',I.gear,'Impostazioni','Gioco, memoria, Java, aggiornamenti, Discord')].filter(Boolean).join('')||`<div class="empty">${T('Nessuna altra sezione per il tuo account')}</div>`}</div>
  <div class="card"><h2>${T('Informazioni')}</h2><div class="meta">${T('Tipo: {0}',esc(typeName(s.type)))} ${esc(s.version)}<br>${T('Porta: {0}',s.port)}<br>${T('Cartella: ')}<code>${esc(s.dir)}</code><br>${T('Utente di sistema: {0}',esc(s.user))}<br>${T('Codice: {0}',esc(s.id))}</div></div>`}

function backupsView(v,sid){
  const base=`/api/servers/${enc(sid)}/backups`;
  const load=()=>api(base).then(r=>{
    v.innerHTML=`<div id="jobs"></div><div class="card"><h2>${T('Backup')} <small>${T('tiene gli ultimi {0}',r.keep)}</small></h2><button class="btn pri wide" id="bnew" style="margin-bottom:12px">${I.box}${T('Crea un backup adesso')}</button>
    ${r.backups.length?r.backups.map(b=>`<button class="list-row" data-b="${esc(b.name)}">${I.box}<span class="grow"><b>${fmtT(b.time)}</b><span class="sub">${fmtB(b.size)} · ${/_auto/.test(b.name)?T('automatico'):T('manuale')}</span></span></button>`).join(''):`<div class="empty">${T('Nessun backup ancora')}</div>`}</div>
    <div class="meta" style="padding:0 6px">${T('Il backup si fa anche col server acceso: il salvataggio del mondo viene messo in pausa per qualche istante.')}</div>`;
    $('#bnew').onclick=()=>act(base,{},T('Backup avviato')).then(r=>{showJobs();waitJob(r.job,load)});
    $$('[data-b]',v).forEach(b=>b.onclick=()=>{const n=b.dataset.b;
      sheet(`<h3>${esc(T('Backup del {0}',b.querySelector('b').textContent))}</h3><p>${esc(n)}</p><div style="display:grid;gap:10px">
        <a class="btn" href="${base}/download?name=${enc(n)}" download="${esc(n)}" data-close>${I.down}${T('Scarica')}</a>
        <button class="btn pri" id="brs">${T('Ripristina questo backup')}</button><button class="btn bad" id="bdl">${T('Elimina')}</button><button class="btn" data-close>${T('Chiudi')}</button></div>`,el=>{
        el.querySelector('#brs').onclick=()=>confirm2(T('Ripristinare?'),T('Il server viene fermato e TUTTI i file attuali vengono sostituiti da quelli del backup. Quello che è successo dopo il backup si perde.'),T('Ripristina'),'bad',
          ()=>act(base+'/restore',{name:n},T('Ripristino avviato')).then(r=>{showJobs();waitJob(r.job,load)}));
        el.querySelector('#bdl').onclick=()=>confirm2(T('Eliminare il backup?'),T('Non si può annullare.'),T('Elimina'),'bad',()=>act(base+'/delete',{name:n},T('Backup eliminato')).then(load));
      })});
    showJobs();
  }).catch(e=>v.innerHTML=`<div class="card empty">${esc(e.message)}</div>`);
  const showJobs=()=>loadSrv(sid).then(s=>{const j=$('#jobs');j&&(j.innerHTML=jobsCard(s.jobs))}).catch(()=>{});
  load();every(showJobs,2000);
}

const DAYS=['Lun','Mar','Mer','Gio','Ven','Sab','Dom'];
function taskText(t,acts){const w=t.every==='hours'?(t.hours==1?T('Ogni ora'):T('Ogni {0} ore',t.hours)):T('{0} alle {1}',t.days.length===7?T('Ogni giorno'):t.days.map(d=>T(DAYS[d])).join(', '),t.time);
  return {title:T(acts[t.action])+(t.action==='command'?`: ${t.command}`:''),when:w}}
function tasksView(v,sid){
  const base=`/api/servers/${enc(sid)}/tasks`;
  const paint=r=>{v.innerHTML=`<div class="card"><h2>${T('Pianificazioni')}</h2>
    ${r.tasks.length?r.tasks.map(t=>{const x=taskText(t,r.actions);return `<div class="list-row">${I.clock}<span class="grow"><b>${esc(x.title)}</b><span class="sub">${esc(x.when)}${t.last?T(' · ultima {0}',fmtT(t.last)):''}${t.enabled?'':T(' · in pausa')}</span></span><button class="btn sm" data-e="${t.id}">${T('Modifica')}</button></div>`}).join(''):`<div class="empty">${T('Niente di pianificato. Un buon inizio: un backup ogni notte.')}</div>`}
    <button class="btn pri wide" id="tnew" style="margin-top:12px">${I.plus}${T('Nuova pianificazione')}</button></div>
    <div class="meta" style="padding:0 6px">${T("Gli orari seguono l'ora della macchina server.")}</div>`;
    $('#tnew').onclick=()=>editTask({action:'backup',every:'day',time:'04:00',days:[0,1,2,3,4,5,6],hours:6,warn:true,enabled:true},r);
    $$('[data-e]',v).forEach(b=>b.onclick=()=>editTask(r.tasks.find(t=>t.id===b.dataset.e),r));
  };
  const load=()=>api(base).then(paint);
  const editTask=(t,r)=>{const isNew=!t.id;
    sheet(`<h3>${isNew?T('Nuova pianificazione'):T('Modifica pianificazione')}</h3><form id="tf">
      <label class="f"><span>${T('Cosa fare')}</span><select id="ta">${Object.entries(r.actions).map(([k,l])=>`<option value="${k}" ${k===t.action?'selected':''}>${esc(T(l))}</option>`).join('')}</select></label>
      <label class="f" id="tcw"><span>${T('Comando')}</span><input type="text" id="tc" value="${esc(t.command||'')}" placeholder="${T('say Ricordatevi di votare!')}" autocapitalize="off"></label>
      <div class="chips"><button type="button" class="chip" data-ev="day">${T('A un orario')}</button><button type="button" class="chip" data-ev="hours">${T('Ogni tot ore')}</button></div>
      <div id="tday"><label class="f"><span>${T('Orario')}</span><input type="time" id="tt" value="${esc(t.time)}"></label><div class="days" style="margin-bottom:12px">${DAYS.map((d,i)=>`<button type="button" class="chip" data-d="${i}" aria-pressed="${t.days.includes(i)}">${T(d)}</button>`).join('')}</div></div>
      <label class="f" id="thr"><span>${T('Ogni quante ore')}</span><input type="number" id="th" min="1" max="168" value="${t.hours}"></label>
      <label class="check" id="twr"><input type="checkbox" id="tw" ${t.warn?'checked':''}><span>${T('Avvisa i giocatori un minuto prima')}</span></label>
      <label class="check"><input type="checkbox" id="ten" ${t.enabled?'checked':''}><span>${T('Attiva')}</span></label>
      <div class="grid2" style="margin-top:12px">${isNew?`<button type="button" class="btn" data-close>${T('Annulla')}</button>`:`<button type="button" class="btn bad" id="tdel">${T('Elimina')}</button>`}<button class="btn pri">${T('Salva')}</button></div>
      ${isNew?'':`<button type="button" class="btn wide" id="trun" style="margin-top:10px">${T('Esegui adesso')}</button>`}</form>`,el=>{
      let every_=t.every;const sync=()=>{const a=el.querySelector('#ta').value;el.querySelector('#tcw').hidden=a!=='command';el.querySelector('#twr').hidden=!['restart','stop'].includes(a);
        el.querySelector('#tday').hidden=every_!=='day';el.querySelector('#thr').hidden=every_!=='hours';$$('[data-ev]',el).forEach(b=>b.setAttribute('aria-pressed',b.dataset.ev===every_))};
      sync();el.querySelector('#ta').onchange=sync;$$('[data-ev]',el).forEach(b=>b.onclick=()=>{every_=b.dataset.ev;sync()});
      $$('[data-d]',el).forEach(b=>b.onclick=()=>b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true'));
      el.querySelector('#tf').onsubmit=e=>{e.preventDefault();
        act(base,{id:t.id,last:t.last,action:el.querySelector('#ta').value,command:el.querySelector('#tc').value,every:every_,time:el.querySelector('#tt').value,
          days:$$('[data-d][aria-pressed=true]',el).map(b=>+b.dataset.d),hours:+el.querySelector('#th').value,warn:el.querySelector('#tw').checked,enabled:el.querySelector('#ten').checked,lang:L.lang||'it'},T('Pianificazione salvata')).then(r=>{closeSheet();paint(r)})};
      if(!isNew){el.querySelector('#tdel').onclick=()=>act(base+'/delete',{id:t.id},T('Eliminata')).then(r=>{closeSheet();paint(r)});
        el.querySelector('#trun').onclick=()=>act(base+'/run',{id:t.id},T('Eseguita')).then(()=>closeSheet())}
    })};
  load().catch(e=>v.innerHTML=`<div class="card empty">${esc(e.message)}</div>`);
}

async function settingsView(v,sid){
  const s=A.srv,st=s.settings,p=s.props;
  let javas=null;if(A.me.admin){try{javas=(await api('/api/java')).javas}catch{}}
  const yes=v=>v==='true';
  const sel=(id,opts,val)=>`<select id="${id}">${opts.map(([k,l])=>`<option value="${esc(k)}" ${String(k)===String(val)?'selected':''}>${esc(l)}</option>`).join('')}</select>`;
  const chk=(id,on,label,hint='')=>`<label class="check"><input type="checkbox" id="${id}" ${on?'checked':''}><span>${T(label)}${hint?`<small>${T(hint)}</small>`:''}</span></label>`;
  const txt=(id,label,val,hint='',type='text')=>`<label class="f"><span>${T(label)}</span><input type="${type}" id="${id}" value="${esc(val)}" autocapitalize="off">${hint?`<small>${T(hint)}</small>`:''}</label>`;
  const opt=a=>a.map(([k,l])=>[k,T(l)]);
  v.innerHTML=`<form id="sf"><div class="card"><h2>${T('Il gioco')}</h2>
    ${txt('s-name','Nome nel pannello',st.name)}${txt('p-motd','Messaggio nella lista server (MOTD)',p.motd)}
    <div class="grid2">${txt('p-max-players','Giocatori massimi',p['max-players'],'','number')}${txt('s-port','Porta',st.port,'','number')}</div>
    <div class="grid2"><label class="f"><span>${T('Difficoltà')}</span>${sel('p-difficulty',opt([['peaceful','Pacifica'],['easy','Facile'],['normal','Normale'],['hard','Difficile']]),p.difficulty)}</label>
    <label class="f"><span>${T('Modalità')}</span>${sel('p-gamemode',opt([['survival','Sopravvivenza'],['creative','Creativa'],['adventure','Avventura'],['spectator','Spettatore']]),p.gamemode)}</label></div>
    <div class="grid2">${txt('p-view-distance','Distanza visiva',p['view-distance'],'chunk, 2-32','number')}${txt('p-simulation-distance','Distanza simulazione',p['simulation-distance'],'chunk, 3-32','number')}</div>
    ${chk('p-white-list',yes(p['white-list']),'Whitelist attiva','Entra solo chi è nella whitelist')}${chk('p-pvp',yes(p.pvp),'PvP','I giocatori possono colpirsi')}
    ${chk('p-online-mode',yes(p['online-mode']),'Solo account originali','Disattivalo solo se sai cosa fai')}${chk('p-allow-flight',yes(p['allow-flight']),'Permetti il volo','Utile con certe mod e plugin')}
    ${chk('p-hardcore',yes(p.hardcore),'Hardcore')}${chk('p-enable-command-block',yes(p['enable-command-block']),'Blocchi comandi')}
    <div class="grid2">${txt('p-spawn-protection','Protezione spawn',p['spawn-protection'],'blocchi','number')}${txt('p-level-seed','Seme del mondo',p['level-seed'],'vale per i mondi nuovi')}</div>
    ${txt('p-level-name','Cartella del mondo',p['level-name'])}</div>
    <div class="card"><h2>${T('Avvio')}</h2>
    <div class="grid2">${txt('s-mem','Memoria massima',st.mem,'es. 4G o 3584M')}${txt('s-min_mem','Memoria iniziale',st.min_mem)}</div>
    <label class="f"><span>Java</span>${javas?sel('s-java',[...javas.map(j=>[j.path,T('Java {0} · {1}',j.major,j.path)]),...(javas.some(j=>j.path===st.java)?[]:[[st.java,st.java]])],st.java):`<input type="text" id="s-java" value="${esc(st.java)}" readonly>`}${A.me.admin?`<small>${T('Ti manca una versione? Installala da Pannello › Java')}</small>`:''}</label>
    <label class="f"><span>${T('Come si avvia')}</span>${sel('s-launch',opt([['jar','Con un file .jar'],['script','Con uno script (es. Forge, NeoForge)']]),st.launch)}</label>
    <div class="grid2">${txt('s-jar','File .jar',st.jar)}${txt('s-script','Script',st.script)}</div>
    ${txt('s-jvm_args','Argomenti Java extra',st.jvm_args,'Facoltativi, es. -XX:+UseG1GC')}</div>
    <div class="card"><h2>${T('Automatismi')}</h2>${chk('s-autostart',st.autostart,'Accendi quando parte la macchina')}${chk('s-restart_on_crash',st.restart_on_crash,'Riaccendi se si blocca o va in crash')}
    ${txt('s-backups_keep','Backup da tenere',st.backups_keep,'I più vecchi vengono cancellati','number')}</div>
    ${s.jar_updates||s.plugins?`<div class="card"><h2>${T('Aggiornamenti automatici')}</h2>
    ${s.jar_updates?`<label class="f"><span>${T('File del server')}</span>${sel('s-auto_update',opt([['off','Non aggiornare da solo'],['build','Nuove build della stessa versione'],['version','Anche nuove versioni di Minecraft']]),st.auto_update)}<small>${T('Prima di cambiare versione di Minecraft faccio un backup del mondo.')}</small></label>`:''}
    <label class="f"><span>${T('Quali versioni')}</span>${sel('s-update_mode',opt([['safe','Solo stabili e plugin dichiarati compatibili'],['latest','Sempre l\'ultima, anche sperimentale']]),st.update_mode)}</label>
    ${s.plugins?chk('s-auto_plugins',st.auto_plugins,'Aggiorna i plugin da Modrinth','Solo quelli che si trovano su Modrinth'):''}
    ${chk('s-update_restart',st.update_restart,'Riavvia da solo per installarli','Avvisa i giocatori un minuto prima. Se è spento, li installa al prossimo avvio.')}
    <div class="meta">${T('Controllo ogni 6 ore. I file vecchi restano in .astral-update/old.')}</div></div>`:''}
    <div class="card"><h2>${T('Notifiche Discord')}</h2>${txt('s-discord_webhook','Webhook del canale',st.discord_webhook||'','Discord › Impostazioni canale › Integrazioni › Webhook › Copia URL')}
    <div class="perm-grid">${Object.entries(s.discord_events).map(([k,l])=>`<label class="check"><input type="checkbox" id="de-${k}" ${(st.discord_events||[]).includes(k)?'checked':''}><span>${esc(T(l))}</span></label>`).join('')}</div>
    <button type="button" class="btn wide" id="sdt" style="margin-top:10px">${T('Invia un messaggio di prova')}</button></div>
    <button class="btn pri wide" style="margin-bottom:14px">${I.save}${T('Salva le impostazioni')}</button><div class="meta" style="padding:0 6px 14px">${T('Le modifiche valgono dal prossimo riavvio del server.')}</div></form>
    ${A.me.admin?`<div class="card"><h2>${T('Zona pericolosa')}</h2><button class="btn bad wide" id="sdel">${T('Elimina questo server')}</button></div>`:''}`;
  const syncL=()=>{const sc=$('#s-launch').value==='script';$('#s-jar').closest('label').hidden=sc;$('#s-script').closest('label').hidden=!sc};syncL();$('#s-launch').onchange=syncL;
  const done=draft($('#sf'),'settings.'+sid);
  $('#sdt').onclick=()=>act(`/api/servers/${enc(sid)}/discord-test`,{url:$('#s-discord_webhook').value},T('Messaggio di prova inviato'));
  $('#sf').onsubmit=e=>{e.preventDefault();const body={props:{}};
    $$('[id^="s-"]',v).forEach(i=>{if(i.id==='sdel')return;const k=i.id.slice(2);body[k]=i.type==='checkbox'?i.checked:i.type==='number'?+i.value:i.value});
    $$('[id^="p-"]',v).forEach(i=>{body.props[i.id.slice(2)]=i.type==='checkbox'?String(i.checked):i.value});
    body.discord_events=$$('[id^="de-"]',v).filter(i=>i.checked).map(i=>i.id.slice(3));
    act(`/api/servers/${enc(sid)}`+'/settings',body,T('Impostazioni salvate')).then(r=>{done();A.srv=r;head(r.name,`#/s/${enc(sid)}/more`)})};
  if(A.me.admin)$('#sdel').onclick=()=>sheet(`<h3>${esc(T('Eliminare {0}?',s.name))}</h3><p>${T('Il server sparisce dal pannello. Spegnilo prima.')}</p>
    ${chk('dfiles',false,'Cancella anche tutti i file','Mondo, plugin e configurazioni. I backup restano.')}
    <label class="f"><span>${T('Scrivi il nome del server per confermare')}</span><input type="text" id="dname" autocomplete="off"></label>
    <div class="grid2"><button class="btn" data-close>${T('Annulla')}</button><button class="btn bad" id="dok">${T('Elimina')}</button></div>`,el=>{
    el.querySelector('#dok').onclick=()=>{if(el.querySelector('#dname').value.trim()!==s.name)return toast(T('Il nome non corrisponde'));
      act(`/api/servers/${enc(sid)}/delete`,{delete_files:el.querySelector('#dfiles').checked},T('Server eliminato')).then(()=>{closeSheet();location.hash='#/'})}});
}

/* aggiornamenti del file del server */
function updatesView(v,sid){
  const base=`/api/servers/${enc(sid)}/updates`,s=A.srv,st=s.settings;
  const modeTxt={off:T('Spenti'),build:T('Nuove build della stessa versione'),version:T('Anche nuove versioni di Minecraft')};
  const load=()=>api(base).then(r=>{
    const cur=`${esc(typeName(r.current.type))} ${esc(r.current.version)}${r.current.build?' · build '+esc(r.current.build):''}`;
    const pend=[r.pending.jar&&r.pending.jar.label,...r.pending.plugins].filter(Boolean);
    const opt=(t,mode,sub)=>t?`<div class="list-row">${I.up}<span class="grow"><b>${esc(t.label)}</b><span class="sub">${T(sub)}</span></span><button class="btn sm pri" data-up="${mode}" data-l="${esc(t.label)}">${T('Installa')}</button></div>`:'';
    v.innerHTML=`<div id="jobs"></div><div class="card"><h2>${T('File del server')}</h2><div class="meta" style="margin-bottom:8px">${T('Adesso: {0}',cur)}</div>
      ${pend.length?`<div class="note">${T('Pronti, si installano al prossimo riavvio: {0}',esc(pend.join(', ')))}</div>`:''}
      ${!r.supported?`<div class="empty">${T('Gli aggiornamenti funzionano con Paper, Purpur, Vanilla e Fabric avviati da un file .jar.')}</div>`
       :r.error?`<div class="empty">${esc(T(r.error))}</div>`
       :(opt(r.build,'build','Nuova build, stessa versione di Minecraft')+opt(r.version,'version','Nuova versione di Minecraft: prima faccio un backup del mondo'))||`<div class="empty">${T('È già aggiornato')}</div>`}</div>
      <div class="card"><h2>${T('In automatico')}</h2><div class="meta">${T('File del server: {0}',modeTxt[st.auto_update])}<br>${s.plugins?T('Plugin da Modrinth: {0}',st.auto_plugins?T('sì'):T('no'))+'<br>':''}${T('Controllo ogni 6 ore')}${st.update_restart?' · '+T('riavvia da solo quando c\'è qualcosa di nuovo'):''}</div>
      ${can('settings')?`<a class="btn wide" style="margin-top:12px" href="#/s/${enc(sid)}/settings">${I.gear}${T('Cambia nelle impostazioni')}</a>`:''}</div>`;
    $$('[data-up]',v).forEach(b=>b.onclick=()=>{const on=['online','starting'].includes(A.srv.state),jump=b.dataset.up==='version';
      sheet(`<h3>${esc(T('Installare {0}?',b.dataset.l))}</h3><p>${jump?T('Si passa a una nuova versione di Minecraft: il mondo viene convertito e non si può tornare indietro. Prima faccio un backup. Alcuni plugin potrebbero non funzionare finché non vengono aggiornati.'):T('Il file nuovo viene scaricato e messo al posto di quello vecchio al prossimo riavvio. Il vecchio resta in .astral-update/old.')}</p>
        ${on?`<label class="check" style="margin-bottom:12px"><input type="checkbox" id="urs" checked><span>${T('Riavvia subito')}<small>${T('Avvisa i giocatori un minuto prima')}</small></span></label>`:''}
        <div class="grid2"><button class="btn" data-close>${T('Annulla')}</button><button class="btn pri" id="uok">${T('Installa')}</button></div>`,el=>el.querySelector('#uok').onclick=()=>{
        const rs=el.querySelector('#urs');closeSheet();act(base,{mode:b.dataset.up,restart:!!(rs&&rs.checked)},T('Aggiornamento avviato')).then(r=>{showJobs();waitJob(r.job,()=>loadSrv(sid).then(load))})})});
    showJobs();
  }).catch(e=>v.innerHTML=`<div class="card empty">${esc(e.message)}</div>`);
  const showJobs=()=>loadSrv(sid).then(s=>{const j=$('#jobs');j&&(j.innerHTML=jobsCard(s.jobs))}).catch(()=>{});
  load();every(showJobs,2000);
}

/* plugin: installati, aggiornamenti e negozio Modrinth */
function pluginsView(v,sid){
  const base=`/api/servers/${enc(sid)}/plugins`,word=A.srv.type==='fabric'?T('mod'):T('plugin');
  const icon=u=>u?`<img class="picon" src="${esc(u)}" alt="" loading="lazy">`:I.puzzle;
  v.innerHTML=`<div id="jobs"></div><div class="card"><h2>${T('Installati')}</h2><div id="plist"><div class="empty"><span class="spin"></span> ${T('Controllo su Modrinth…')}</div></div></div>
    <div class="card"><h2>${T('Aggiungi')}</h2><form class="field" id="psf"><input type="search" id="psq" placeholder="${esc(T('Cerca su Modrinth'))}" autocapitalize="off" autocomplete="off"><button class="btn pri">${T('Cerca')}</button></form>
    <label class="check" style="margin:10px 0 0"><input type="checkbox" id="psall"><span>${T('Mostra anche quelli non dichiarati per la {0}',esc(A.srv.version))}</span></label><div id="pres"></div></div>`;
  const running=()=>['online','starting'].includes(A.srv.state);
  const after=r=>{showJobs();waitJob(r.job,()=>loadSrv(sid).then(load))};
  const load=()=>api(base).then(r=>{const ups=r.plugins.filter(p=>p.latest&&p.enabled&&!p.pending);
    $('#plist').innerHTML=(r.adding.length?`<div class="note">${T('Pronti per il prossimo riavvio: {0}',esc(r.adding.join(', ')))}</div>`:'')
      +(ups.length?`<button class="btn pri wide" id="pall" style="margin-bottom:8px">${I.up}${T('Aggiorna tutti ({0})',ups.length)}</button>`:'')
      +(r.plugins.length?r.plugins.map(p=>`<button class="list-row" data-f="${esc(p.file)}">${icon(p.project&&p.project.icon)}<span class="grow"><b>${esc(p.project?p.project.title:p.file)}</b><span class="sub">${p.current?esc(p.current)+' · ':''}${esc(p.file)}</span></span>${!p.enabled?`<span class="tag">${T('SPENTO')}</span>`:p.pending?`<span class="tag">${T('IN ATTESA')}</span>`:p.latest?`<span class="tag up">${esc(p.latest.version)}</span>`:''}</button>`).join('')
        :`<div class="empty">${T('Nessun {0} nella cartella {1}',word,esc(r.dir))}</div>`);
    const all=$('#pall');all&&(all.onclick=()=>upd(null,T('Aggiornare {0} plugin?',ups.length)));
    $$('[data-f]',v).forEach(b=>b.onclick=()=>{const p=r.plugins.find(x=>x.file===b.dataset.f);
      sheet(`<h3>${esc(p.project?p.project.title:p.file)}</h3><p>${esc(p.file)}${p.current?'<br>'+T('Versione {0}',esc(p.current)):''}${p.latest?'<br><b>'+T('Disponibile: {0}',esc(p.latest.version))+'</b>':''}${p.project?'':'<br>'+T('Non trovato su Modrinth: va aggiornato a mano.')}</p><div style="display:grid;gap:10px">
        ${p.latest&&p.enabled&&!p.pending?`<button class="btn pri" id="pu">${I.up}${T('Aggiorna')}</button>`:''}
        <button class="btn ${p.enabled?'bad':''}" id="pt">${p.enabled?T('Disattiva'):T('Riattiva')}</button>
        ${p.project&&p.project.slug?`<a class="btn" href="https://modrinth.com/project/${enc(p.project.slug)}" target="_blank" rel="noopener">${T('Pagina su Modrinth')}</a>`:''}<button class="btn" data-close>${T('Chiudi')}</button></div>`,el=>{
        const u=el.querySelector('#pu');u&&(u.onclick=()=>{closeSheet();upd([p.file],T('Aggiornare {0}?',p.project.title))});
        el.querySelector('#pt').onclick=()=>act(base+'/toggle',{file:p.file},p.enabled?T('Disattivato: vale dal prossimo riavvio'):T('Riattivato: vale dal prossimo riavvio')).then(()=>{closeSheet();load()});
      })});
  }).catch(e=>$('#plist').innerHTML=`<div class="empty">${esc(e.message)}</div>`);
  const upd=(files,title)=>{const on=running();sheet(`<h3>${esc(title)}</h3><p>${T('Le versioni nuove si installano al prossimo riavvio; le vecchie restano in .astral-update/old.')}</p>
    ${on?`<label class="check" style="margin-bottom:12px"><input type="checkbox" id="prs" checked><span>${T('Riavvia subito')}<small>${T('Avvisa i giocatori un minuto prima')}</small></span></label>`:''}
    <div class="grid2"><button class="btn" data-close>${T('Annulla')}</button><button class="btn pri" id="pok">${T('Aggiorna')}</button></div>`,el=>el.querySelector('#pok').onclick=()=>{
    const rs=el.querySelector('#prs');closeSheet();act(base+'/update',{files,restart:!!(rs&&rs.checked)},T('Aggiornamento avviato')).then(after)})};
  const search=()=>{const box=$('#pres');box.innerHTML='<div class="empty"><span class="spin"></span></div>';
    api(`${base}/search?q=${enc($('#psq').value)}&all=${$('#psall').checked?1:0}`).then(r=>{
      box.innerHTML=r.hits.length?r.hits.map(h=>`<div class="list-row">${icon(h.icon)}<span class="grow"><b>${esc(h.title)}</b><span class="sub">${esc(h.description)}</span><span class="sub">${T('{0} download',h.downloads.toLocaleString(L.locale()))}${h.compatible?'':' · '+T('non dichiarato per la {0}',esc(A.srv.version))}</span></span><button class="btn sm" data-i="${esc(h.id)}" data-t="${esc(h.title)}">${T('Installa')}</button></div>`).join(''):`<div class="empty">${T('Nessun risultato')}</div>`;
      $$('[data-i]',box).forEach(b=>b.onclick=()=>act(base+'/install',{project:b.dataset.i,title:b.dataset.t},T('Installo {0}…',b.dataset.t)).then(after));
    }).catch(e=>box.innerHTML=`<div class="empty">${esc(e.message)}</div>`)};
  $('#psf').onsubmit=e=>{e.preventDefault();search()};$('#psall').onchange=search;
  const showJobs=()=>loadSrv(sid).then(s=>{const j=$('#jobs');j&&(j.innerHTML=jobsCard(s.jobs))}).catch(()=>{});
  load();search();every(showJobs,2000);
}

/* diagnosi dei crash */
function crashView(v,sid){
  const SRC={crash:'crash report',console:'console di adesso',previous:"log dell'avvio prima"};
  api(`/api/servers/${enc(sid)}/crash`).then(r=>{
    v.innerHTML=`<div class="card"><h2>${T('Diagnosi dei crash')}</h2><div class="meta" style="margin-bottom:6px">${T("Leggo l'ultimo crash report e i log, e ti dico cosa è andato storto.")}</div>
      ${r.causes.length?r.causes.map((c,i)=>`<div class="cause"><b>${esc(T(c.title))}</b><p>${esc(T(c.detail))}</p><p class="fix">${I.check}${esc(T(c.fix))}</p>
        ${c.line?`<code class="cline">${esc(c.line)}</code>`:''}<div class="meta">${fmtT(c.time)} · ${T(SRC[c.source]||c.source)}</div>
        ${c.plugin&&c.plugin.file&&can('files')?`<button class="btn sm bad" data-off="${esc(c.plugin.file)}" style="margin-top:8px">${T('Disattiva {0}',esc(c.plugin.name))}</button>`:''}</div>`).join('')
        :`<div class="empty">${T('Non vedo errori nei log recenti.')}</div>`}</div>
      ${A.srv.plugins&&can('files')?`<a class="btn wide" href="#/s/${enc(sid)}/plugins">${I.puzzle}${T('Vai ai plugin')}</a>`:''}`;
    $$('[data-off]',v).forEach(b=>b.onclick=()=>confirm2(T('Disattivare {0}?',b.dataset.off),T('Il file viene rinominato in .disabled: puoi riattivarlo quando vuoi dalla pagina Plugin. Vale dal prossimo avvio.'),T('Disattiva'),'bad',
      ()=>act(`/api/servers/${enc(sid)}/plugins/toggle`,{file:b.dataset.off},T('Disattivato')).then(()=>b.remove())));
  }).catch(e=>v.innerHTML=`<div class="card empty">${esc(e.message)}</div>`);
}

/* ---------- nuovo server ---------- */
function create(v){
  head(T('Nuovo server'),'#/');setNav(null);
  if(!A.me.admin){v.innerHTML=`<div class="card empty">${T('Solo gli amministratori possono creare server.')}</div>`;return}
  const types=[['paper','Paper','Veloce, con i plugin'],['vanilla','Vanilla','Quello ufficiale'],['fabric','Fabric','Per le mod'],['purpur','Purpur','Paper con extra'],['import','Importa','Una cartella che hai già']];
  v.innerHTML=`<form id="cf" class="card"><h2>${T('Che server vuoi?')}</h2><div class="types">${types.map(([k,t,d],i)=>`<label><input type="radio" name="ty" value="${k}" ${i?'':'checked'}><b>${T(t)}</b>${T(d)}</label>`).join('')}</div>
    <label class="f"><span>${T('Nome')}</span><input type="text" id="cname" placeholder="${T('Survival con gli amici')}" maxlength="40" required></label>
    <div id="cnew"><label class="f"><span>${T('Versione di Minecraft')}</span><select id="cver"><option>${T('Carico…')}</option></select></label>
    <div class="grid2"><label class="f"><span>${T('Memoria')}</span><select id="cmem">${['1G','2G','3G','4G','6G','8G','12G','16G'].map(m=>`<option ${m==='2G'?'selected':''}>${m}</option>`).join('')}</select></label>
    <label class="f"><span>${T('Porta')}</span><input type="number" id="cport" placeholder="${T('automatica')}"></label></div>
    <div class="grid2"><label class="f"><span>${T('Giocatori massimi')}</span><input type="number" id="cmax" value="10"></label><label class="f"><span>MOTD</span><input type="text" id="cmotd" placeholder="${T('come il nome')}"></label></div>
    <label class="check"><input type="checkbox" id="ceula"><span>${T("Accetto l'")}<a href="https://aka.ms/MinecraftEULA" target="_blank" rel="noopener">${T('EULA di Minecraft')}</a><small>${T('È obbligatoria per qualsiasi server')}</small></span></label>
    <label class="check"><input type="checkbox" id="cstart" checked><span>${T('Accendilo appena è pronto')}</span></label></div>
    <div id="cimp" hidden><label class="f"><span>${T('Cartella sul server')}</span><input type="text" id="cdir" placeholder="/opt/minecraft" autocapitalize="off"><small>${T('Quella che contiene server.properties')}</small></label>
    <label class="f"><span>${T('Memoria')}</span><input type="text" id="cimem" value="2G"></label></div>
    <button class="btn pri wide" style="margin-top:8px">${I.plus}${T('Crea il server')}</button><div id="cjob" style="margin-top:14px"></div></form>`;
  const loadV=async t=>{const s=$('#cver');s.innerHTML=`<option>${T('Carico…')}</option>`;try{const r=await api('/api/versions?type='+t);s.innerHTML=r.versions.map(x=>`<option>${esc(x)}</option>`).join('')}catch(e){s.innerHTML='<option value="">'+esc(e.message)+'</option>'}};
  const ty=()=>$('input[name=ty]:checked').value;
  $$('input[name=ty]').forEach(r=>r.onchange=()=>{const imp=ty()==='import';$('#cnew').hidden=imp;$('#cimp').hidden=!imp;if(!imp)loadV(ty())});
  loadV('paper');
  $('#cf').onsubmit=async e=>{e.preventDefault();const name=$('#cname').value.trim();
    if(ty()==='import')return act('/api/servers',{import:true,dir:$('#cdir').value,name,mem:$('#cimem').value},T('Server importato')).then(r=>location.hash='#/s/'+enc(r.id));
    if(!$('#ceula').checked)return toast(T("Per creare un server bisogna accettare l'EULA"));
    const r=await act('/api/servers',{name,type:ty(),version:$('#cver').value,mem:$('#cmem').value,port:+$('#cport').value||0,max_players:+$('#cmax').value||10,motd:$('#cmotd').value,eula:true,start:$('#cstart').checked});
    $('#cf button.pri').disabled=true;
    every(async()=>{const j=(await api('/api/jobs')).jobs.find(x=>x.id===r.job);if(!j)return;$('#cjob').innerHTML=jobsCard([j],T('Creazione'));
      if(j.status==='done'&&j.result)location.hash='#/s/'+enc(j.result);if(j.status==='error')$('#cf button.pri').disabled=false},1200)};
}

/* ---------- amministrazione ---------- */
function admin(v,tab){
  head(T('Pannello'),'#/');setNav(null);
  if(!A.me.admin){v.innerHTML=`<div class="card empty">${T('Solo per amministratori.')}</div>`;return}
  const tabs=[['users','Utenti'],['java','Java'],['audit','Registro'],['panel','Pannello']];
  const top=`<div class="chips">${tabs.map(([k,l])=>`<a class="chip" href="#/admin/${k}" aria-pressed="${k===tab}" style="text-decoration:none;display:inline-flex;align-items:center;color:inherit">${T(l)}</a>`).join('')}</div>`;
  if(tab==='users'){const load=()=>api('/api/users').then(r=>{
      v.innerHTML=top+`<div class="card"><h2>${T('Utenti')}</h2>${r.users.map(u=>`<button class="list-row" data-u="${esc(u.name)}">${avatar(u.name)}<span class="grow"><b>${esc(u.name)}</b><span class="sub">${u.admin?T('Amministratore: può fare tutto'):Object.keys(u.servers).length?Object.keys(u.servers).map(id=>esc((r.servers.find(s=>s.id===id)||{name:id}).name)).join(', '):T('Nessun server')}</span></span>${u.admin?'<span class="tag">ADMIN</span>':''}</button>`).join('')}
        <button class="btn pri wide" id="unew" style="margin-top:12px">${I.plus}${T('Nuovo utente')}</button></div>`;
      $('#unew').onclick=()=>editUser(null,r,load);$$('[data-u]',v).forEach(b=>b.onclick=()=>editUser(r.users.find(u=>u.name===b.dataset.u),r,load))});
    return load()}
  if(tab==='java'){const load=()=>api('/api/java').then(r=>{
      v.innerHTML=top+`<div id="jobs"></div><div class="card"><h2>${T('Java installati')}</h2>${r.javas.length?r.javas.map(j=>`<div class="list-row">${I.box}<span class="grow"><b>Java ${j.major}</b><span class="sub">${esc(j.path)}</span></span></div>`).join(''):`<div class="empty">${T('Nessuno trovato')}</div>`}</div>
        <div class="card"><h2>${T('Installa')}</h2><p class="meta" style="margin-top:0">${T('Minecraft 26.x vuole Java 25, dalla 1.20.5 alla 1.21.x Java 21, dalla 1.18 alla 1.20.4 Java 17.')}</p><div class="row3">${[17,21,25].map(m=>`<button class="btn" data-j="${m}">Java ${m}</button>`).join('')}</div></div>`;
      $$('[data-j]',v).forEach(b=>b.onclick=()=>act('/api/java',{major:+b.dataset.j},T('Installazione avviata')).then(r=>waitJob(r.job,load)))});
    every(()=>api('/api/jobs').then(r=>{const j=$('#jobs');j&&(j.innerHTML=jobsCard(r.jobs.filter(x=>x.kind==='java')))}),2000);return load()}
  if(tab==='audit')return api('/api/audit').then(r=>{
    v.innerHTML=top+`<div class="card audit"><h2>${T('Registro attività')}</h2>${r.entries.length?r.entries.map(e=>`<div class="list-row"><span class="grow"><b>${esc(e.user)}</b> · ${esc(e.action)}${e.server?` · <span class="tag">${esc(e.server)}</span>`:''}<span class="sub">${fmtT(e.t)}${e.detail?' · '+esc(e.detail):''}</span></span></div>`).join(''):`<div class="empty">${T('Ancora niente')}</div>`}</div>`});
  return api('/api/panel').then(r=>{
    v.innerHTML=top+`<form class="card" id="pf"><h2>${T('Pannello')}</h2><label class="f"><span>${T('Nome del pannello')}</span><input type="text" id="ptitle" value="${esc(r.title)}" maxlength="40"></label><button class="btn pri wide">${T('Salva')}</button></form>
      <div class="card"><h2>${T('Informazioni')}</h2><div class="meta">${T('Astral Panel {0}',esc(r.version))}<br>${T('Dati in ')}<code>${esc(r.data)}</code><br><a href="https://github.com/gigaastral/astral-panel" target="_blank" rel="noopener">${T('Progetto su GitHub')}</a></div></div>`;
    const done=draft($('#pf'),'panel');
    $('#pf').onsubmit=e=>{e.preventDefault();act('/api/panel',{title:$('#ptitle').value},T('Salvato')).then(r=>{done();A.me.title=r.title;paintBrand()})}});
}
function editUser(u,r,done){const isNew=!u;u=u||{name:'',admin:false,servers:{}};
  sheet(`<h3>${isNew?T('Nuovo utente'):esc(u.name)}</h3><form id="uf">
    ${isNew?`<label class="f"><span>${T('Nome utente')}</span><input type="text" id="un" autocapitalize="off" autocomplete="off" required></label>`:''}
    <label class="f"><span>${isNew?T('Password'):T('Nuova password')}</span><input type="password" id="up" autocomplete="new-password" ${isNew?'required':''} placeholder="${isNew?T('almeno 8 caratteri'):T('lascia vuoto per non cambiarla')}"></label>
    <label class="check"><input type="checkbox" id="ua" ${u.admin?'checked':''}><span>${T('Amministratore')}<small>${T('Può fare tutto, anche creare server e gestire utenti')}</small></span></label>
    <div id="uperm">${r.servers.map(s=>`<div class="section-title">${esc(s.name)}</div><div class="perm-grid">${Object.entries(r.perms).map(([k,l])=>`<label class="check"><input type="checkbox" data-s="${esc(s.id)}" data-p="${k}" ${(u.servers[s.id]||[]).includes(k)?'checked':''}><span>${esc(T(l))}</span></label>`).join('')}</div>`).join('')||`<p>${T('Non ci sono ancora server.')}</p>`}
    <p class="meta">${T('Chi vede un server ne vede sempre lo stato. Con «File» o «Impostazioni» può far girare codice sul server: dallo solo a persone fidate.')}</p></div>
    <div class="grid2" style="margin-top:12px">${isNew||u.name===A.me.user?`<button type="button" class="btn" data-close>${T('Annulla')}</button>`:`<button type="button" class="btn bad" id="udel">${T('Elimina')}</button>`}<button class="btn pri">${T('Salva')}</button></div></form>`,el=>{
    const sync=()=>el.querySelector('#uperm').hidden=el.querySelector('#ua').checked;sync();el.querySelector('#ua').onchange=sync;
    el.querySelector('#uf').onsubmit=e=>{e.preventDefault();const servers={};
      $$('[data-s]',el).forEach(c=>{if(c.checked)(servers[c.dataset.s]=servers[c.dataset.s]||[]).push(c.dataset.p)});
      act('/api/users',{name:isNew?el.querySelector('#un').value.trim():u.name,password:el.querySelector('#up').value||null,admin:el.querySelector('#ua').checked,servers},T('Utente salvato')).then(()=>{closeSheet();done()})};
    const d=el.querySelector('#udel');d&&(d.onclick=()=>confirm2(T('Eliminare {0}?',u.name),T('Non potrà più entrare.'),T('Elimina'),'bad',()=>act('/api/users',{name:u.name,delete:true},T('Utente eliminato')).then(done)));
  })}

/* ---------- account ---------- */
function account(v){
  head(T('Il mio account'),'#/');setNav(null);
  v.innerHTML=`<div class="card"><div class="list-row">${avatar(A.me.user)}<span class="grow"><b>${esc(A.me.user)}</b><span class="sub">${A.me.admin?T('Amministratore'):T('Utente')}</span></span></div></div>
  <div class="card"><h2>${T('Aspetto')}</h2>
    <div class="section-title">${T('Lingua')}</div><div class="chips">${Object.entries(L.LANGS).map(([k,n])=>`<button class="chip" data-lang="${k}" aria-pressed="${k===(L.lang||'it')}">${esc(n)}</button>`).join('')}</div>
    <div class="section-title">${T('Colore')}</div><div class="swatches">${Object.entries(L.ACCENTS).map(([k,n])=>`<button class="sw" data-acc="${k}" aria-pressed="${k===L.accent}" style="--h:${L.HUES[k]}"><i></i>${esc(T(n))}</button>`).join('')}</div>
    </div>
  <form class="card" id="pwf"><h2>${T('Cambia password')}</h2><label class="f"><span>${T('Password attuale')}</span><input type="password" id="op" autocomplete="current-password" required></label>
  <label class="f"><span>${T('Nuova password')}</span><input type="password" id="np" autocomplete="new-password" minlength="8" required></label><button class="btn pri wide">${T('Cambia password')}</button></form>
  <div class="card"><h2>${T('App sul telefono')}</h2>${window.AstralApp?`<p class="meta" style="margin-top:0">${T("Stai usando l'app Android.")}</p><button class="btn wide" id="chg">${T('Collega un altro pannello')}</button>${window.AstralApp.forgetPanel?`<button class="btn wide" id="fgt" style="margin-top:10px">${T('Scollega questo pannello')}</button><p class="meta">${T("Esci e fa dimenticare all'app questo indirizzo.")}</p>`:''}`:`<p class="meta" style="margin-top:0">${T("Su Android puoi usare l'app Astral Panel, oppure dal browser: menu ⋮ › «Installa app». Su iPhone: Condividi › «Aggiungi alla schermata Home».")}</p>`}</div>
  ${versionsCard()}
  <div class="grid2"><button class="btn" id="lo">${T('Esci')}</button><button class="btn bad" id="loa">${T('Esci ovunque')}</button></div>`;
  const vu=$('#vupd');vu&&(vu.onclick=showUpdate);
  $$('[data-lang]',v).forEach(b=>b.onclick=()=>{L.setLang(b.dataset.lang);render()});
  $$('[data-acc]',v).forEach(b=>b.onclick=()=>{L.setAccent(b.dataset.acc);$$('[data-acc]',v).forEach(x=>x.setAttribute('aria-pressed',x===b))});
  $('#pwf').onsubmit=e=>{e.preventDefault();act('/api/me',{old_password:$('#op').value,new_password:$('#np').value},T('Password cambiata')).then(()=>{$('#op').value=$('#np').value=''})};
  if(window.AstralApp)$('#chg').onclick=()=>window.AstralApp.openSetup();
  const fg=$('#fgt');fg&&(fg.onclick=()=>api('/api/logout',{}).catch(()=>{}).finally(()=>window.AstralApp.forgetPanel()));
  $('#lo').onclick=()=>api('/api/logout',{}).finally(()=>{A.me=null;showLogin()});
  $('#loa').onclick=()=>confirm2(T('Uscire ovunque?'),T('Dovrai rifare il login su ogni dispositivo, compreso questo.'),T('Esci ovunque'),'bad',()=>api('/api/me',{logout_all:true}).finally(()=>{A.me=null;showLogin()}));
}

document.addEventListener('visibilitychange',()=>{if(!document.hidden&&A.me&&!$('#main').hidden&&!A.dirty)A.timers.length||render()});
// tornando nel pannello o nell'app: ricontrolla se c'è una nuova versione (al massimo un avviso ogni 30 minuti)
document.addEventListener('visibilitychange',()=>{if(document.hidden||!A.me||!A.me.admin)return;
  api('/api/me').then(m=>{A.me.update=m.update;if(m.update&&Date.now()-(A.updShown||0)>18e5&&!$('#sheet').classList.contains('open'))showUpdate()}).catch(()=>{})});
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
paintBrand();
(L.lang?Promise.resolve():pickLang()).then(()=>boot()).catch(()=>showLogin());
}
