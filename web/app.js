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
  map:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M2 4l6-2 8 2 6-2v18l-6 2-8-2-6 2zm7 1v13l6 1.5V6.5z"/></svg>',
  trophy:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 2h12v2h4v5h-2v2h-3v2h-3v3h3v2H7v-2h3v-3H7v-2H4V9H2V4h4zm0 4H4v3h2zm12 0v3h2V6z"/></svg>',
  copy:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 2h12v14H8zm-4 6h2v12h10v2H4z"/></svg>',
  down:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M11 3h2v8h4v2h-2v2h-2v2h-2v-2H9v-2H7v-2h4zM4 19h16v2H4z"/></svg>',
};
const STATES={online:'Acceso',offline:'Spento',starting:'Si sta avviando',stopping:'Si sta fermando',crashed:'Arrestato per errore',paused:'In pausa'};
const TYPES={paper:'Paper',vanilla:'Vanilla',fabric:'Fabric',purpur:'Purpur',soulshale:'Soulshale',forge:'Forge',neoforge:'NeoForge',custom:'Importato'};
const typeName=t=>TYPES[t]?T(TYPES[t]):t;
const fmtB=b=>!b?'0 B':b>=1073741824?(b/1073741824).toFixed(1)+' GB':b>=1048576?(b/1048576).toFixed(0)+' MB':b>=1024?(b/1024).toFixed(0)+' KB':b+' B';
const fmtUp=s=>{const d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60);return d?T('{0} g {1} h',d,h):h?T('{0} h {1} min',h,m):T('{0} min',m)};
const fmtT=t=>new Date(t*1000).toLocaleString(L.locale(),{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
const memB=m=>{const n=parseInt(m);return /G$/.test(m)?n*1073741824:n*1048576};
const store={get(k,d){try{return JSON.parse(localStorage.getItem('astral.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('astral.'+k,JSON.stringify(v))}catch{}}};

const A={me:null,timers:[],srv:null,sid:null,ov:null,dirty:false};
function every(fn,ms){fn();A.timers.push(setInterval(()=>{if(!document.hidden)fn()},ms))}
function clearTimers(){A.timers.forEach(clearInterval);A.timers=[];(A.streams||[]).forEach(x=>x.close());A.streams=[]}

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
  try{paintLogo()}catch{}setTimeout(()=>$('#luser').focus(),50)}
$('#lform').addEventListener('submit',async e=>{
  e.preventDefault();$('#lerr').textContent='';
  try{const code=$('#lcode').value.trim(),r=await api('/api/login',{user:$('#luser').value.trim(),password:$('#lpw').value,code:$('#lcodef').hidden?undefined:code});
    if(r.need_code){$('#lcodef').hidden=false;$('#lcode').value='';$('#lcode').focus();$('#lerr').textContent=r.error?T(r.error):'';return}
    $('#lpw').value='';$('#lcode').value='';$('#lcodef').hidden=true;await boot()}
  catch(err){$('#lerr').textContent=err.message}
});
async function boot(){
  A.me=await api('/api/me');paintBrand();paintLogo();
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
function askPw(title,fn){sheet(`<h3>${esc(title)}</h3><form id="apf"><label class="f"><span>${T('La tua password')}</span><input type="password" id="apw" autocomplete="current-password" required></label>
  <div class="grid2"><button class="btn" type="button" data-close>${T('Annulla')}</button><button class="btn bad">${T('Conferma')}</button></div></form>`,el=>{
  el.querySelector('#apw').focus();el.querySelector('#apf').onsubmit=e=>{e.preventDefault();fn(el.querySelector('#apw').value)}})}
/* notifiche sul telefono (solo nell'app Android) */
const PUSH_KINDS=[['crash','Crash'],['stopped','Server spento'],['online','Server acceso'],['join','Giocatori che entrano'],['health','Salute (lag, RAM, disco)'],['pause','Pausa e risveglio'],['backup','Backup'],['update','Aggiornamenti']];
function pushCard(){let st={};try{st=JSON.parse(window.AstralApp.notifyState())}catch{}const k=st.kinds||['crash','stopped','health','update'];
  return `<div class="card"><h2>${T('Notifiche sul telefono')}</h2><label class="check"><input type="checkbox" id="pon" ${st.enabled?'checked':''}><span>${T('Attive')}<small>${T('Arrivano anche ad app chiusa: l\'app controlla il pannello ogni 15 minuti circa (Android decide l\'orario preciso).')}</small></span></label>
    <div class="perm-grid" id="pkinds">${PUSH_KINDS.map(([id,l])=>`<label class="check"><input type="checkbox" data-k="${id}" ${k.includes(id)?'checked':''}><span>${esc(T(l))}</span></label>`).join('')}</div></div>`}
function bindPush(v){const on=$('#pon');if(!on)return;
  const save=()=>{const kinds=$$('[data-k]',v).filter(i=>i.checked).map(i=>i.dataset.k);const r=window.AstralApp.notifySet(on.checked,kinds.join(','));
    if(r==='asking')return;if(r==='denied'){on.checked=false;toast(T('Permesso per le notifiche negato: attivalo dalle impostazioni di Android'))}else toast(on.checked?T('Notifiche attive'):T('Notifiche spente'))};
  on.onchange=save;$$('[data-k]',v).forEach(i=>i.onchange=save)}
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
    const now=Date.now()/1000,from=now-o.range*3600,idx=o.idx,pts=hist.filter(h=>h[0]>=from&&h[idx]!=null);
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
    const rb=A.me.admin&&m&&m.uptime&&m.uptime<3600?`<a class="card banner" href="#/admin/check">${I.restart}<span class="grow"><b>${T('La macchina si è riavviata {0} fa',fmtUp(m.uptime))}</b><span class="sub">${T('Tocca per controllare che sia ripartito tutto')}</span></span></a>`:'';
    v.innerHTML=rb+updateBanner()+jobsCard(o.jobs)+(list||`<div class="card empty">${A.me.admin?T('Ancora nessun server: creane uno!'):T('Non hai ancora accesso a nessun server. Chiedi a un amministratore.')}</div>`)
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
  head(s.name,tab==='overview'||TABS.some(t=>t[0]===tab)||['chat','stats','polls'].includes(tab)?'#/':`#/s/${enc(sid)}/more`);
  const navTab=['backups','tasks','settings','updates','plugins','crash','map','heavy','bedrock','optimize','snapshots','worlds','logs','bridge','network','activity','migrate','soul-settings'].includes(tab)?'more':['chat','stats','polls'].includes(tab)?'players':tab;
  setNav(TABS.filter(t=>!t[3]||can(t[3])).map(t=>({href:`#/s/${enc(sid)}/${t[0]}`,label:T(t[1]),icon:t[2],on:t[0]===navTab})));
  ({overview,console:consoleView,players,files:filesView,more,backups:backupsView,tasks:tasksView,settings:settingsView,updates:updatesView,plugins:pluginsView,crash:crashView,heavy:heavyView,chat:chatView,stats:statsView,map:mapView,bedrock:bedrockView,optimize:optimizeView,snapshots:snapshotsView,worlds:worldsView,logs:logsView,polls:pollsView,bridge:bridgeView,network:networkView,activity:activityView,migrate:migrateView,'soul-settings':soulSettingsView}[tab]||overview)(v,sid);
}

function quickCard(sid){const q=(A.srv.settings.quick||[]).map((c,i)=>[c,i]).filter(([c])=>c.all||can('console'));
  return q.length?`<div class="card"><h2>${T('Comandi rapidi')}</h2><div class="quick qc">${q.map(([c,i])=>`<button class="btn" data-qi="${i}" title="${esc(c.cmd)}">${esc(c.label)}</button>`).join('')}</div></div>`:''}
document.addEventListener('click',e=>{const b=e.target.closest('[data-qi]');if(!b||!A.srv)return;
  act(`/api/servers/${enc(A.srv.id)}/quick`,{i:+b.dataset.qi},T('Fatto: {0}',b.textContent))});
function overview(v,sid){
  const pc=can('power'),cc=can('console');
  v.innerHTML=`<div id="jobs"></div><div class="card" id="hero"><div class="hero">${A.srv.icon?`<img class="block sicon" alt="" src="/api/servers/${enc(sid)}/icon?v=${Date.now()}">`:block()}<div><span id="pill"></span><div class="big" id="pcount">–</div><div class="meta" id="pmeta"></div></div></div><div class="motd" id="motd" hidden></div><div class="msg" id="amsg" hidden></div></div><div id="alerts"></div>
  ${quickCard(sid)}
  ${pc?`<div class="row3 big-btns"><button class="btn pri" id="b-start">${I.play}${T('Avvia')}</button><button class="btn" id="b-restart">${I.restart}${T('Riavvia')}</button><button class="btn bad" id="b-stop">${I.stop}${T('Ferma')}</button></div><div style="text-align:center;margin-top:10px" id="killrow" hidden><button class="btn sm" id="b-kill">${T("Forza l'arresto")}</button></div>`:''}
  ${cc?`<div class="quick"><button class="btn q" data-cmd="save-all">${I.save}${T('Salva')}</button><button class="btn q" data-cmd="time set day">${I.sun}${T('Giorno')}</button><button class="btn q" data-cmd="weather clear">${I.cloud}${T('Sereno')}</button><button class="btn" id="b-say">${I.chat}${T('Messaggio')}</button></div>`:''}
  <div style="height:14px"></div><div class="split"><div class="card"><h2>${T('Risorse')}</h2><div id="meters"></div></div>${chartCard(['Giocatori','CPU','RAM',...(A.srv.health.supported?['TPS','MSPT']:[])])}</div>`;
  let hist=[];
  const go=bindChart(v,()=>hist,[{idx:3,unit:'',min:4,step:true,fmt:x=>x.toFixed(x%1?1:0)},{idx:1,unit:'%',min:10,fmt:x=>x.toFixed(0)+'%'},{idx:2,unit:'',min:512,fmt:x=>fmtB(x*1048576)},
    {idx:4,unit:'',min:20,fmt:x=>x.toFixed(1)},{idx:5,unit:' ms',min:50,fmt:x=>x.toFixed(0)+' ms'}]);
  const paint=s=>{const st=s.state,p=s.ping;
    $('#hero').className='card '+(st==='online'?'on':st==='offline'||st==='crashed'?'off':'');
    $('#pill').innerHTML=pill(st);
    $('#pcount').innerHTML=p?`${p.players}<small> / ${p.max}</small>`:'–';
    $('#pmeta').textContent=p?T('giocatori online · {0} · {1} ms',p.version,p.latency):st==='starting'?T('aspetto che il mondo si carichi…'):st==='crashed'?T('guarda la console per capire cosa è successo'):st==='paused'?T('nessuno online: si risveglia appena qualcuno prova a entrare'):T('il server è spento');
    $('#motd').hidden=!(p&&p.motd);$('#motd').textContent=p?p.motd:'';
    $('#amsg').hidden=!s.msg;$('#amsg').textContent=s.msg?T(s.msg):'';
    if(pc){$('#b-start').disabled=!['offline','crashed','paused'].includes(st);$('#b-stop').disabled=st!=='online';$('#b-restart').disabled=st!=='online';$('#killrow').hidden=!['stopping','starting'].includes(st)}
    $$('.quick .btn,[data-qi]',v).forEach(b=>b.disabled=st!=='online');
    $('#meters').innerHTML=meter('CPU',s.cpu,T('{0}% della macchina',s.cpu.toFixed(0)))+(s.type==='soulshale'?`<div class="meta">${T('Memoria usata')}: ${fmtB(s.mem)}</div>`:meter(T('Memoria'),100*s.mem/memB(s.settings.mem),T('{0} di {1}',fmtB(s.mem),s.settings.mem)))
      +healthHtml(s)+`<div class="meta">${s.uptime?T('Acceso da {0} · ',fmtUp(s.uptime)):''}${esc(typeName(s.type))} ${esc(s.version)} · ${T('porta {0}',s.port)}</div>`;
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
  const take=r=>{if(!r.reset&&off>=0&&r.offset<=off)return;   // già ricevuto (dal vivo e richiesta normale insieme)
    const neu=r.text?r.text.replace(/\n$/,'').split('\n'):[];
    if(r.reset){lines=neu;off=r.offset;paint(null)}else if(neu.length){lines=lines.concat(neu);if(lines.length>3000){lines=lines.slice(-2000);paint(null)}else paint(neu);off=r.offset}else off=r.offset};
  const poll=async()=>{if(busy)return;busy=true;try{take(await api(`/api/servers/${enc(sid)}/console?offset=${off}`))}catch{}busy=false};
  // dal vivo: il pannello manda le righe appena arrivano (Server-Sent Events); se non va, si chiede ogni secondo
  const live=()=>{if(!window.EventSource){every(poll,1000);return}
    const es=new EventSource(`/api/servers/${enc(sid)}/stream?offset=${off}`);A.streams=A.streams||[];A.streams.push(es);let ok=false;
    es.onmessage=e=>{ok=true;try{take(JSON.parse(e.data))}catch{}};
    es.onerror=()=>{es.close();A.streams=A.streams.filter(x=>x!==es);if(!$('#term'))return;
      if(ok)setTimeout(()=>{if($('#term'))poll().then(live)},1500);else every(poll,1000)}};
  poll().then(live);
  every(()=>loadSrv(sid).then(s=>$('#offnote').hidden=['online','starting'].includes(s.state)).catch(()=>{}),5000);
  $('#cchat').onclick=()=>{chat=!chat;$('#cchat').setAttribute('aria-pressed',chat);paint(null)};
  $('#cfind').oninput=e=>{q=e.target.value.toLowerCase();paint(null)};
  const CH=['list','save-all','time set day','weather clear','difficulty normal','whitelist on','gamerule keepInventory true','tps'];
  let recent=[];
  const chips=()=>{$('#cchips').innerHTML=recent.slice(0,8).map(c=>`<button class="chip rec" type="button" title="${T('Usato di recente')}">${I.clock}${esc(c)}</button>`).join('')
      +CH.filter(c=>!recent.slice(0,8).includes(c)).map(c=>`<button class="chip" type="button">${esc(c)}</button>`).join('');
    $('#cdl').innerHTML=[...new Set([...recent,...CH])].map(c=>`<option value="${esc(c)}">`).join('')};
  $('#cin').setAttribute('list','cdl');$('#cform').insertAdjacentHTML('beforeend','<datalist id="cdl"></datalist>');
  chips();api(`/api/servers/${enc(sid)}/commands`).then(r=>{recent=r.recent||[];chips()}).catch(()=>{});
  $('#cchips').onclick=e=>{const b=e.target.closest('.chip');if(b){$('#cin').value=b.textContent.trim();$('#cin').focus()}};
  let hist=store.get('chist',[]),hi=-1;
  $('#cform').onsubmit=e=>{e.preventDefault();const c=$('#cin').value.trim().replace(/^\//,'');if(!c)return;
    hist=[c,...hist.filter(x=>x!==c)].slice(0,40);store.set('chist',hist);hi=-1;$('#cin').value='';
    recent=[c,...recent.filter(x=>x!==c)];chips();
    api(`/api/servers/${enc(sid)}/command`,{command:c}).then(()=>setTimeout(poll,250)).catch(e=>toast(e.message))};
  $('#cin').onkeydown=e=>{if(e.key==='ArrowUp'&&hist.length){hi=Math.min(hi+1,hist.length-1);$('#cin').value=hist[hi];e.preventDefault()}
    if(e.key==='ArrowDown'){hi=Math.max(hi-1,-1);$('#cin').value=hi<0?'':hist[hi];e.preventDefault()}};
}

/* giocatori */
function avatar(name){let h=0;for(const c of name)h=(h*31+c.charCodeAt(0))>>>0;
  const pal=['b1','b2','b4','line','b3'],bg=pal[h%5],fg=pal[(h%5+2)%5];let r='';
  for(let y=0;y<8;y++)for(let x=0;x<4;x++){h=(h*1103515245+12345)>>>0;if((h>>16)&1)r+=`<rect x="${x}" y="${y}" width="1" height="1" style="fill:var(--${fg})"/><rect x="${7-x}" y="${y}" width="1" height="1" style="fill:var(--${fg})"/>`}
  return `<svg viewBox="0 0 8 8" aria-hidden="true"><rect width="8" height="8" style="fill:var(--${bg})"/>${r}<rect x="2" y="3" width="1" height="1" style="fill:hsl(var(--h) 70% 9%)"/><rect x="5" y="3" width="1" height="1" style="fill:hsl(var(--h) 70% 9%)"/></svg>`}
function playerTabs(sid,cur){return `<div class="chips" style="margin-bottom:12px">${[['players','Giocatori'],['chat','Chat'],['stats','Classifiche'],['polls','Votazioni']].map(([k,l])=>`<a class="chip" href="#/s/${enc(sid)}/${k}" aria-pressed="${k===cur}" style="text-decoration:none;display:inline-flex;align-items:center;color:inherit">${T(l)}</a>`).join('')}</div>`}
const ago=t=>{const d=Date.now()/1000-t;return d<120?T('adesso'):d<3600?T('{0} min fa',Math.floor(d/60)):d<86400?T('{0} h fa',Math.floor(d/3600)):T('{0} giorni fa',Math.floor(d/86400))};
const STAT_ROWS=[['play','Ore di gioco','h'],['mined','Blocchi minati',''],['kills','Mob uccisi',''],['deaths','Morti',''],['distance','Distanza percorsa','km']];
function players(v,sid){
  v.innerHTML=playerTabs(sid,'players')+`<div class="card"><h2 id="plh">${T('Online')}</h2><div id="plist"><div class="empty"><span class="spin"></span></div></div></div>
  <div class="card"><h2>${T('Whitelist e ban')}</h2><form class="field" id="wlform"><input type="text" id="wlname" placeholder="${T('Nome giocatore')}" autocomplete="off" autocapitalize="off" maxlength="16"><button class="btn pri" type="submit">${T('Aggiungi')}</button></form>
  <div id="lists"></div><div class="meta" id="olnote" hidden></div></div>
  <div class="card"><h2 id="kh">${T('Tutti i giocatori')}</h2><input type="search" id="kfind" placeholder="${T('Cerca')}" style="margin-bottom:8px"><div id="known"></div></div>`;
  let P=null,kq='';
  const pa=(n,a)=>act(`/api/servers/${enc(sid)}/players`,{name:n,action:a}).then(r=>{toast(T(r.out).slice(0,140));setTimeout(load,700)});
  const paint=()=>{
    $('#plh').textContent=T('Online ({0})',P.online.length);
    $('#plist').innerHTML=P.online.length?P.online.map(n=>`<button class="list-row" data-p="${esc(n)}">${avatar(n)}<b class="grow">${esc(n)}</b>${P.ops.includes(n)?'<span class="tag">OP</span>':''}</button>`).join('')
      :`<div class="empty">${P.running?T('Nessuno sta giocando in questo momento'):T('Il server è spento')}</div>`;
    const lst=(t,arr,a)=>`<details ${t==='Whitelist'?'open':''} style="margin-top:12px"><summary style="font-weight:800;min-height:36px;cursor:pointer">${T(t)} (${arr.length})</summary><div class="chips" style="margin-top:6px">${arr.length?arr.map(n=>`<button class="chip" data-p="${esc(n)}" data-a="${a}">${esc(n)} ✕</button>`).join(''):`<span class="meta">${T('Vuota')}</span>`}</div></details>`;
    $('#lists').innerHTML=lst('Whitelist',P.whitelist,'wl_remove')+lst('Bannati',P.banned,'pardon')+lst('Operatori',P.ops,'deop');
    $('#olnote').hidden=!P.offline_mode;$('#olnote').textContent=T('Il server accetta anche account non originali: whitelist, op e ban usano l\'UUID offline giusto per ogni nome.');
    const kn=P.known.filter(k=>!kq||k.name.toLowerCase().includes(kq));
    $('#kh').textContent=T('Tutti i giocatori ({0})',P.known.length);
    $('#known').innerHTML=kn.slice(0,80).map(k=>`<button class="list-row" data-p="${esc(k.name)}">${avatar(k.name)}<span class="grow"><b>${esc(k.name)}</b><span class="sub">${P.online.includes(k.name)?T('online adesso'):T('visto {0}',ago(k.seen))}${k.stats?' · '+T('{0} h di gioco',k.stats.play):''}</span></span>${P.ops.includes(k.name)?'<span class="tag">OP</span>':''}${P.banned.includes(k.name)?`<span class="tag">${T('bannato')}</span>`:''}</button>`).join('')||`<div class="empty">${T('Nessun giocatore ancora')}</div>`;
  };
  $('#kfind').oninput=e=>{kq=e.target.value.toLowerCase();P&&paint()};
  const load=()=>api(`/api/servers/${enc(sid)}/players`).then(r=>{P=r;paint()}).catch(e=>$('#plist').innerHTML=`<div class="empty">${esc(e.message)}</div>`);
  every(load,6000);
  const PA={wl_remove:'Togliere dalla whitelist',pardon:'Togliere il ban',deop:'Togliere i poteri da operatore'};
  v.onclick=e=>{const b=e.target.closest('[data-p]');if(!b||!P)return;const n=b.dataset.p;
    if(b.dataset.a)return confirm2(n,T(PA[b.dataset.a])+'?',T('Conferma'),'pri',()=>pa(n,b.dataset.a));
    const op=P.ops.includes(n),on=P.online.includes(n),wl=P.whitelist.includes(n),ban=P.banned.includes(n),k=P.known.find(x=>x.name===n);
    const stats=k&&k.stats?`<div class="statgrid">${STAT_ROWS.map(([id,l,u])=>`<div><b>${esc(String(k.stats[id]))}${u?' '+u:''}</b><span>${T(l)}</span></div>`).join('')}</div>`:'';
    sheet(`<div class="list-row" style="margin-bottom:10px">${avatar(n)}<span class="grow"><h3 style="margin:0">${esc(n)}</h3><span class="sub">${on?T('online adesso'):k?T('visto {0}',ago(k.seen)):''}</span></span></div>${stats}<div class="grid2">
      ${on?`<button class="btn" data-x="survival">${T('Sopravvivenza')}</button><button class="btn" data-x="creative">${T('Creativa')}</button>
      <button class="btn" data-x="adventure">${T('Avventura')}</button><button class="btn" data-x="spectator">${T('Spettatore')}</button>`:''}
      <button class="btn" data-x="${op?'deop':'op'}">${op?T('Togli OP'):T('Rendi OP')}</button><button class="btn" data-x="${wl?'wl_remove':'wl_add'}">${wl?T('Togli dalla whitelist'):T('Metti in whitelist')}</button>
      ${on?`<button class="btn" data-x="kick">${T('Espelli')}</button>`:''}<button class="btn ${ban?'':'bad'}" data-x="${ban?'pardon':'ban'}" ${on?'':'style="grid-column:1/-1"'}>${ban?T('Togli il ban'):T('Banna')}</button></div>${k&&k.uuid?`<button class="btn wide" style="margin-top:10px" data-x="inv">${I.box}${T('Inventario e posizione')}</button>`:''}<button class="btn wide" style="margin-top:10px" data-close>${T('Chiudi')}</button>`,
      el=>$$('[data-x]',el).forEach(x=>x.onclick=()=>{const a=x.dataset.x;if(a==='inv')return showInventory(sid,k.uuid,n);closeSheet();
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
    sheet(`<h3>${esc(p.split('/').pop())}</h3><div id="ed"></div><div class="grid2" style="margin-top:10px"><button class="btn" data-close>${T('Chiudi')}</button><button class="btn pri" id="eds">${I.save}${T('Salva')}</button></div>`,el=>{
      const ed=codeEditor(el.querySelector('#ed'),c,p);
      const save=()=>act(base+'/write',{path:p,content:ed.value},T('Salvato')).then(()=>{closeSheet();load()});
      el.querySelector('#eds').onclick=()=>{const e=ed.check();if(!e)return save();
        confirm2(T('Il file ha un errore'),(e.line?T('Riga {0}: ',e.line):'')+e.msg+' — '+T('Se lo salvi così il server potrebbe non partire o ignorare le impostazioni.'),T('Salva comunque'),'bad',save)};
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
  v.innerHTML=`<div class="card">${[can('backups')&&lk('backups',I.box,'Backup','Copie di sicurezza del mondo e dei file'),can('schedules')&&lk('tasks',I.clock,'Pianificazioni','Riavvii, backup, comandi e annunci automatici'),can('console')&&lk('heavy',I.cpu||I.box,'Chunk pesanti','Trova farm e macchine che fanno laggare'),s.plugins&&can('files')&&lk('plugins',I.puzzle,s.type==='fabric'?'Mod':'Plugin','Installa e aggiorna da Modrinth'),s.jar_updates&&can('settings')&&lk('updates',I.up,'Aggiornamenti','Nuove build e nuove versioni di Minecraft'),can('console')&&lk('crash',I.alert,'Diagnosi dei crash','Perché il server si è fermato e come rimediare'),s.map_supported&&lk('map',I.map,'Mappa del mondo (BlueMap)','Mappa 3D del mondo, quando il plugin è compatibile'),s.type==='velocity'&&A.me.admin&&lk('network',I.box,'Rete di server','Collega più server dietro questo proxy'),s.type!=='velocity'&&can('files')&&lk('worlds',I.map,'Mondi','Cambia, carica e scarica i mondi'),['paper','purpur','fabric','soulshale'].includes(s.type)&&can('settings')&&lk('bedrock',I.people,'Giocatori Bedrock','Telefono, Xbox, Switch e PS'),can('settings')&&lk('optimize',I.up,'Ottimizza','Meno lag su macchine piccole come la PS4'),s.plugins&&can('settings')&&lk('snapshots',I.restart,'Punti di ripristino','Torna a prima di un aggiornamento'),can('settings')&&lk('bridge',I.chat,'Chat su Discord','Collega la chat di gioco a un canale Discord'),can('console')&&lk('logs',I.file,'Cerca nei log','Chi ha detto cosa, chi è entrato, errori passati'),s.type==='soulshale'&&can('settings')&&lk('soul-settings',I.gear,'Tutte le impostazioni Soulshale','Cerca, leggi, modifica e ripristina ogni chiave'),A.me.admin&&s.type!=='velocity'&&lk('migrate',I.restart,'Migra a un altro tipo','Da Paper a Soulshale, Forge, Fabric… in una copia nuova'),A.me.admin&&lk('activity',I.clock,'Registro attività','Chi ha fatto cosa su questo server'),can('settings')&&lk('settings',I.gear,'Impostazioni','Gioco, memoria, Java, aggiornamenti, Discord')].filter(Boolean).join('')||`<div class="empty">${T('Nessuna altra sezione per il tuo account')}</div>`}</div>
  <div class="card"><h2>${T('Informazioni')}</h2><div class="meta">${T('Tipo: {0}',esc(typeName(s.type)))} ${esc(s.version)}<br>${T('Porta: {0}',s.port)}<br>${T('Cartella: ')}<code>${esc(s.dir)}</code><br>${T('Utente di sistema: {0}',esc(s.user))}<br>${T('Codice: {0}',esc(s.id))}</div></div>`}

function backupsView(v,sid){
  const base=`/api/servers/${enc(sid)}/backups`;
  const load=()=>api(base).then(r=>{
    v.innerHTML=`<div id="jobs"></div><div class="card"><h2>${T('Backup')} <small>${T('tiene gli ultimi {0}',r.keep)}</small></h2><button class="btn pri wide" id="bnew" style="margin-bottom:12px">${I.box}${T('Crea un backup adesso')}</button>
    ${r.backups.length?r.backups.map(b=>`<button class="list-row" data-b="${esc(b.name)}">${I.box}<span class="grow"><b>${fmtT(b.time)}</b><span class="sub">${fmtB(b.size)} · ${/_auto/.test(b.name)?T('automatico'):T('manuale')}</span></span></button>`).join(''):`<div class="empty">${T('Nessun backup ancora')}</div>`}</div>
    <div class="meta" style="padding:0 6px 14px">${T('Il backup si fa anche col server acceso: il salvataggio del mondo viene messo in pausa per qualche istante.')}</div>
    <div class="card"><h2>${T('Copie fuori dalla macchina')}</h2><div id="remote">${r.offsite?`<div class="empty"><span class="spin"></span></div>`:`<p class="meta" style="margin-top:0">${T('Se il disco si rompe perdi anche i backup. Puoi copiarli in automatico su Google Drive, Dropbox o un PC di casa.')}</p>${A.me.admin?`<a class="btn wide" href="#/admin/offsite">${T('Configura i backup esterni')}</a>`:''}`}</div></div>`;
    if(r.offsite)api(base+'/remote').then(x=>{$('#remote').innerHTML=x.backups.length?x.backups.map(b=>`<button class="list-row" data-rb="${esc(b.name)}">${I.cloud}<span class="grow"><b>${esc(b.name.replace(/_(auto|manuale)?\.zip$/,'').replace('_',' ').replace(/-(\d\d)-(\d\d)$/,':$1:$2'))}</b><span class="sub">${fmtB(b.size)}</span></span></button>`).join(''):`<div class="empty">${T('Ancora nessuna copia: la prima si fa al prossimo backup')}</div>`;
      $$('[data-rb]',v).forEach(b=>b.onclick=()=>confirm2(T('Riportare questo backup?'),T('Lo scarico sulla macchina; poi lo trovi in alto e puoi ripristinarlo.'),T('Riporta qui'),'pri',()=>act(base+'/fetch',{name:b.dataset.rb},T('Download avviato')).then(r=>{showJobs();waitJob(r.job,load)})))}).catch(e=>$('#remote').innerHTML=`<div class="empty">${esc(e.message)}</div>`);
    $('#bnew').onclick=()=>act(base,{},T('Backup avviato')).then(r=>{showJobs();waitJob(r.job,load)});
    $$('[data-b]',v).forEach(b=>b.onclick=()=>{const n=b.dataset.b;
      sheet(`<h3>${esc(T('Backup del {0}',b.querySelector('b').textContent))}</h3><p>${esc(n)}</p><div style="display:grid;gap:10px">
        <a class="btn" href="${base}/download?name=${enc(n)}" download="${esc(n)}" data-close>${I.down}${T('Scarica')}</a>
        ${A.me.admin?`<button class="btn" id="bcl">${I.copy}${T('Apri in una copia di prova')}</button>`:''}
        <button class="btn" id="brb">${I.map}${T('Riporta indietro solo una zona')}</button>
        <button class="btn pri" id="brs">${T('Ripristina questo backup')}</button><button class="btn bad" id="bdl">${T('Elimina')}</button><button class="btn" data-close>${T('Chiudi')}</button></div>`,el=>{
        el.querySelector('#brs').onclick=()=>confirm2(T('Ripristinare?'),T('Il server viene fermato e TUTTI i file attuali vengono sostituiti da quelli del backup. Quello che è successo dopo il backup si perde.'),T('Ripristina'),'bad',
          ()=>act(base+'/restore',{name:n},T('Ripristino avviato')).then(r=>{showJobs();waitJob(r.job,load)}));
        const bc=el.querySelector('#bcl');bc&&(bc.onclick=()=>confirm2(T('Aprire il backup in una copia?'),T('Creo un server nuovo, spento, con il mondo com\'era in questo backup. Il server vero non viene toccato.'),T('Crea la copia'),'pri',
          ()=>act(`/api/servers/${enc(sid)}/clone`,{backup:n},T('Copia avviata')).then(r=>{showJobs();waitJob(r.job,j=>{if(j.result)location.hash=`#/s/${enc(j.result)}`})})));
        el.querySelector('#brb').onclick=()=>rollbackSheet(sid,n,b.querySelector('b').textContent,()=>{showJobs();load()});
        el.querySelector('#bdl').onclick=()=>confirm2(T('Eliminare il backup?'),T('Non si può annullare.'),T('Elimina'),'bad',()=>act(base+'/delete',{name:n},T('Backup eliminato')).then(load));
      })});
    showJobs();
  }).catch(e=>v.innerHTML=`<div class="card empty">${esc(e.message)}</div>`);
  const showJobs=()=>loadSrv(sid).then(s=>{const j=$('#jobs');j&&(j.innerHTML=jobsCard(s.jobs))}).catch(()=>{});
  load();every(showJobs,2000);
}

function rollbackSheet(sid,name,when,done){
  api(`/api/servers/${enc(sid)}/regions`).then(r=>{
    if(!Object.keys(r.dims||{}).length)return sheet(`<h3>${T('Riporta indietro una zona')}</h3><p>${T('Questa funzione lavora su regioni Anvil (.mca). Il mondo attuale non contiene regioni Anvil; per Soulshale il rollback completo dal backup resta disponibile nei Punti di ripristino.')}</p><button class="btn" data-close>${T('Chiudi')}</button>`);
    sheet(`<h3>${T('Riporta indietro una zona')}</h3>
    <p>${T('I blocchi, le casse e le entità nella zona tornano com\'erano il {0}. Il resto del mondo non cambia. Se il server è acceso lo spengo (con avviso) e poi lo riaccendo.',esc(when))}</p>
    <form id="rbf"><label class="f"><span>${T('Dimensione')}</span><select id="rbd">${Object.entries(r.dims).map(([k,l])=>`<option value="${esc(k)}">${esc(T(l))}</option>`).join('')}</select></label>
    <div class="grid2"><label class="f"><span>${T('Da X')}</span><input type="number" id="rx1" required></label><label class="f"><span>${T('Da Z')}</span><input type="number" id="rz1" required></label></div>
    <div class="grid2"><label class="f"><span>${T('A X')}</span><input type="number" id="rx2" required></label><label class="f"><span>${T('A Z')}</span><input type="number" id="rz2" required></label></div>
    <p class="meta">${T('Le coordinate le vedi in gioco con F3 (riga «XYZ»): mettiti in due angoli opposti della zona. Si lavora a pezzi di 16×16 blocchi, quindi i bordi possono allargarsi un po\'. Massimo 1024×1024 blocchi. Prima di cambiare qualcosa salvo una copia dei file in .astral-rollback.')}</p>
    <div class="grid2"><button class="btn" type="button" data-close>${T('Annulla')}</button><button class="btn bad">${T('Riporta indietro')}</button></div></form>`,el=>{
    el.querySelector('#rbf').onsubmit=e=>{e.preventDefault();const g=id=>+el.querySelector(id).value;
      act(`/api/servers/${enc(sid)}/rollback`,{backup:name,dim:el.querySelector('#rbd').value,x1:g('#rx1'),z1:g('#rz1'),x2:g('#rx2'),z2:g('#rz2')},T('Rollback avviato')).then(r=>{closeSheet();waitJob(r.job,done);done()})};
    });
  }).catch(e=>toast(e.message))}

/* chunk pesanti */
function heavyView(v,sid){
  if(A.srv.type==='soulshale'){
    v.innerHTML=`<div class="card"><h2>${T('Chunk pesanti')}</h2><p class="meta">${T('Soulshale ha un controllo nativo dei chunk più carichi. Il risultato viene mostrato nella console; non richiede la lettura dei file Anvil.')}</p><button class="btn pri wide" id="shc">${T('Analizza i chunk')}</button><pre id="shout" class="console" style="white-space:pre-wrap;margin-top:12px"></pre></div>`;
    $('#shc').onclick=()=>act(srvBase(sid)+'/command',{command:'soul chunks',capture:true}).then(r=>$('#shout').textContent=r.out||T('Nessun risultato ricevuto'));return;
  }
  const base=`/api/servers/${enc(sid)}/heavy`;
  Promise.all([api(base),api(`/api/servers/${enc(sid)}/regions`).catch(()=>({dims:{}}))]).then(([r,d])=>{
    v.innerHTML=`<div id="jobs"></div><div class="card"><h2>${T('Chunk pesanti')}</h2><p class="meta" style="margin-top:0">${T('Cerco i chunk con più entità (mob, oggetti a terra) e blocchi che lavorano sempre (tramogge, spawner, fornaci): di solito sono farm o macchine che fanno laggare. Leggo i file del mondo salvati, quindi va bene anche a server spento.')}</p>
      <div class="field"><select id="hd">${Object.entries(d.dims).map(([k,l])=>`<option value="${esc(k)}" ${r.dim===k?'selected':''}>${esc(T(l))}</option>`).join('')}</select><button class="btn pri" id="hgo">${T('Cerca')}</button></div></div>
      <div class="card"><h2>${T('Risultati')}${r.t?` <small>${fmtT(r.t)}</small>`:''}</h2>${r.chunks===null||r.chunks===undefined?`<div class="empty">${T('Ancora nessuna ricerca')}</div>`:r.chunks.length?r.chunks.map((c,i)=>`<div class="list-row"><span class="medal">${i+1}</span><span class="grow"><b>X ${c.x} · Z ${c.z}</b><span class="sub">${c.top.map(([k,n])=>`${n}× ${esc(k)}`).join(' · ')}</span></span><button class="btn sm" data-tp="${c.x} ~ ${c.z}">${T('Copia TP')}</button></div>`).join('')
        :`<div class="empty">${T('Niente di strano: nessun chunk pesante')}</div>`}${r.scanned?`<p class="meta">${T('Controllate le {0} regioni modificate più di recente.',r.scanned)}</p>`:''}</div>`;
    $('#hgo').onclick=()=>act(base,{dim:$('#hd').value},T('Ricerca avviata')).then(x=>waitJob(x.job,()=>heavyView(v,sid)));
    $$('[data-tp]',v).forEach(b=>b.onclick=()=>copyText('tp @s '+b.dataset.tp).then(()=>toast(T('Copiato: tp @s {0}',b.dataset.tp))));
    every(()=>loadSrv(sid).then(s=>{const j=$('#jobs');j&&(j.innerHTML=jobsCard(s.jobs.filter(x=>x.kind==='heavy')))}).catch(()=>{}),2000);
  }).catch(e=>v.innerHTML=`<div class="card empty">${esc(e.message)}</div>`)}

const DAYS=['Lun','Mar','Mer','Gio','Ven','Sab','Dom'];
function taskText(t,acts){const w=t.every==='hours'?(t.hours==1?T('Ogni ora'):T('Ogni {0} ore',t.hours)):T('{0} alle {1}',t.days.length===7?T('Ogni giorno'):t.days.map(d=>T(DAYS[d])).join(', '),t.time);
  return {title:T(acts[t.action])+(['command','announce'].includes(t.action)?`: ${t.command}`:''),when:w}}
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
      let every_=t.every;const sync=()=>{const a=el.querySelector('#ta').value;el.querySelector('#tcw').hidden=!['command','announce'].includes(a);el.querySelector('#tcw span').textContent=a==='announce'?T('Messaggio (& per i colori)'):T('Comando');el.querySelector('#twr').hidden=!['restart','stop'].includes(a);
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
    ${txt('s-name','Nome nel pannello',st.name)}${motdEditor(p.motd)}
    <div class="grid2">${txt('p-max-players','Giocatori massimi',p['max-players'],'','number')}${txt('s-port','Porta',st.port,'','number')}</div>
    <div class="grid2"><label class="f"><span>${T('Difficoltà')}</span>${sel('p-difficulty',opt([['peaceful','Pacifica'],['easy','Facile'],['normal','Normale'],['hard','Difficile']]),p.difficulty)}</label>
    <label class="f"><span>${T('Modalità')}</span>${sel('p-gamemode',opt([['survival','Sopravvivenza'],['creative','Creativa'],['adventure','Avventura'],['spectator','Spettatore']]),p.gamemode)}</label></div>
    <div class="grid2">${txt('p-view-distance','Distanza visiva',p['view-distance'],'chunk, 2-32','number')}${txt('p-simulation-distance','Distanza simulazione',p['simulation-distance'],'chunk, 3-32','number')}</div>
    ${chk('p-white-list',yes(p['white-list']),'Whitelist attiva','Entra solo chi è nella whitelist')}${chk('p-pvp',yes(p.pvp),'PvP','I giocatori possono colpirsi')}
    ${chk('p-online-mode',yes(p['online-mode']),'Solo account originali','Disattivalo solo se sai cosa fai')}${chk('p-allow-flight',yes(p['allow-flight']),'Permetti il volo','Utile con certe mod e plugin')}
    ${chk('p-hardcore',yes(p.hardcore),'Hardcore')}${chk('p-enable-command-block',yes(p['enable-command-block']),'Blocchi comandi')}
    <div class="grid2">${txt('p-spawn-protection','Protezione spawn',p['spawn-protection'],'blocchi','number')}${txt('p-level-seed','Seme del mondo',p['level-seed'],'vale per i mondi nuovi')}</div>
    ${txt('p-level-name','Cartella del mondo',p['level-name'])}</div>
    ${s.type==='soulshale'?`<div class="card"><h2>${T('Avvio')}</h2><p class="meta" style="margin:0 0 10px">${T('Soulshale è un programma nativo: non usa Java e gestisce da solo la memoria.')}</p><a class="btn pri wide" href="#/s/${enc(sid)}/soul-settings">${I.gear}${T('Apri tutte le impostazioni Soulshale')}</a><a class="btn wide" style="margin-top:8px" href="#/s/${enc(sid)}/files">${I.file}${T('Apri i file del server')}</a></div>`:`<div class="card"><h2>${T('Avvio')}</h2>
    <div class="grid2">${txt('s-mem','Memoria massima',st.mem,'es. 4G o 3584M')}${txt('s-min_mem','Memoria iniziale',st.min_mem)}</div>
    <label class="f"><span>Java</span>${javas?sel('s-java',[...javas.map(j=>[j.path,T('Java {0} · {1}',j.major,j.path)]),...(javas.some(j=>j.path===st.java)?[]:[[st.java,st.java]])],st.java):`<input type="text" id="s-java" value="${esc(st.java)}" readonly>`}${A.me.admin?`<small>${T('Ti manca una versione? Installala da Pannello › Java')}</small>`:''}</label>
    <label class="f"><span>${T('Come si avvia')}</span>${sel('s-launch',opt([['jar','Con un file .jar'],['script','Con uno script (es. Forge, NeoForge)']]),st.launch)}</label>
    <div class="grid2">${txt('s-jar','File .jar',st.jar)}${txt('s-script','Script',st.script)}</div>
    ${txt('s-jvm_args','Argomenti Java extra',st.jvm_args,'Facoltativi, es. -XX:+UseG1GC')}</div>`}
    <div class="card"><h2>${T('Automatismi')}</h2>${chk('s-autostart',st.autostart,'Accendi quando parte la macchina')}${chk('s-restart_on_crash',st.restart_on_crash,'Riaccendi se si blocca o va in crash')}
    ${txt('s-backups_keep','Backup da tenere',st.backups_keep,'I più vecchi vengono cancellati','number')}
    <label class="f"><span>${T('Pausa quando è vuoto')}</span>${sel('s-pause_idle',[[0,T('Mai')],[10,T('Dopo 10 minuti senza giocatori')],[15,T('Dopo 15 minuti')],[30,T('Dopo 30 minuti')],[60,T('Dopo un\'ora')]],st.pause_idle)}<small>${T('Si spegne e libera CPU e RAM. Nella lista server resta visibile come «In pausa» e si riaccende da solo quando qualcuno prova a entrare (ci mette circa un minuto).')}</small></label></div>
    <div class="card"><h2>${T('Messaggi in chat')}</h2>${txt('s-welcome','Messaggio di benvenuto',st.welcome,'Lo vede chi entra. {nome} diventa il nome del giocatore, & per i colori (es. &6). Vuoto = niente messaggio.')}
    ${chk('s-welcome_first',st.welcome_first,'Solo la prima volta che entra')}
    <p class="meta">${T('Per gli annunci a orario (es. «Riavvio alle 4»), crea una pianificazione «Annuncio in chat».')}</p></div>
    <div class="card"><h2>${T('Comandi rapidi')}</h2><p class="meta" style="margin-top:0">${T('Pulsanti nella pagina del server. Quelli «per tutti» li vede anche chi non ha la console.')}</p>
    <div id="qlist"></div><button class="btn wide" type="button" id="qadd">${I.plus}${T('Aggiungi un comando')}</button></div>
    <div class="card"><h2>${T('Pagina pubblica')}</h2>${chk('s-public',st.public,'Mostra questo server nella pagina pubblica','Una pagina senza login da dare agli amici: stato, chi è online, indirizzo')}
    ${txt('s-public_address','Indirizzo per entrare',st.public_address,'Quello da scrivere in Minecraft, es. mioserver.duckdns.org')}
    ${chk('s-public_stats',st.public_stats,'Mostra le classifiche')}${s.map_supported?chk('s-public_map',st.public_map,'Mostra la mappa a tutti','Chiunque abbia il link vede la mappa del mondo'):''}
    <a class="btn wide" href="/status" target="_blank" rel="noopener" style="margin-top:6px">${T('Apri la pagina pubblica')}</a></div>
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
    ${s.type==='soulshale'?`<div id="spropCard"></div>`:''}
    ${s.map_supported?`<div class="card"><h2>${I.map} ${T('Mappa del mondo')}</h2><p class="meta" style="margin-top:0">${T('Una mappa 3D del mondo con i giocatori in tempo reale, dentro il pannello.')}</p><a class="btn wide" href="#/s/${enc(sid)}/map">${T('Apri la mappa (BlueMap)')}</a></div>`:s.type==='soulshale'?`<div class="note">${T('BlueMap su Soulshale richiede un mondo Anvil (.mca). I mondi creati nel formato Soulshale non sono leggibili da BlueMap.')}</div>`:''}
    <div class="card"><h2>${T('Icona del server')}</h2><div class="list-row"><span class="mcicon big" id="icoprev">${s.icon?`<img alt="" src="/api/servers/${enc(sid)}/icon?v=${Date.now()}">`:''}</span><span class="grow sub">${T('Compare nella lista server di Minecraft. Va bene qualsiasi immagine: la ritaglio e la porto a 64×64.')}</span></div>
    <div class="grid2" style="margin-top:10px"><button class="btn" type="button" id="icopick">${T('Scegli immagine')}</button><button class="btn" type="button" id="icodel" ${s.icon?'':'disabled'}>${T('Togli icona')}</button></div></div>
    ${A.me.admin?`<div class="card"><h2>${T('Server di prova')}</h2><p class="meta" style="margin-top:0">${T('Crea una copia completa di questo server (mondo, plugin e impostazioni) su un\'altra porta, per provare plugin e aggiornamenti senza rischiare il mondo vero. Resta spenta finché non la accendi.')}</p><div id="cljob"></div><button class="btn wide" type="button" id="sclone">${T('Crea una copia di prova')}</button></div>`:''}
    ${A.me.admin?`<div class="card"><h2>${T('Zona pericolosa')}</h2><button class="btn bad wide" id="sdel">${T('Elimina questo server')}</button></div>`:''}`;
  const syncL=()=>{if(!$('#s-launch'))return;const sc=$('#s-launch').value==='script';$('#s-jar').closest('label').hidden=sc;$('#s-script').closest('label').hidden=!sc};syncL();if($('#s-launch'))$('#s-launch').onchange=syncL;
  const done=draft($('#sf'),'settings.'+sid);
  bindMotd(v);
  if(s.type==='soulshale')soulPropertiesCard(sid);
  const qrow=(c={label:'',cmd:'',all:false})=>`<div class="qrow"><input type="text" class="ql" maxlength="24" placeholder="${T('Nome, es. Giorno')}" value="${esc(c.label)}">
    <input type="text" class="qc" maxlength="250" placeholder="${T('Comando, es. time set day')}" value="${esc(c.cmd)}" autocapitalize="off" spellcheck="false">
    <label class="check"><input type="checkbox" class="qa" ${c.all?'checked':''}><span>${T('Per tutti')}</span></label><button type="button" class="btn sm" data-qx aria-label="${T('Togli')}">✕</button></div>`;
  $('#qlist').innerHTML=(st.quick||[]).map(qrow).join('');
  $('#qadd').onclick=()=>{$('#qlist').insertAdjacentHTML('beforeend',qrow());$('#qlist').dispatchEvent(new Event('input',{bubbles:true}))};
  $('#qlist').onclick=e=>{const x=e.target.closest('[data-qx]');if(x){x.parentElement.remove();$('#sf').dispatchEvent(new Event('input'))}};
  const ic=()=>{const i=$('#icoprev');if(i)i.innerHTML=`<img alt="" src="/api/servers/${enc(sid)}/icon?v=${Date.now()}">`;$('#mcico').innerHTML=i?i.innerHTML:'';$('#icodel').disabled=false};
  if(s.icon)$('#mcico').innerHTML=`<img alt="" src="/api/servers/${enc(sid)}/icon?v=${Date.now()}">`;
  $('#icopick').onclick=()=>pickIcon(sid,ic);
  $('#icodel').onclick=()=>act(`/api/servers/${enc(sid)}/icon`,{remove:true},T('Icona tolta')).then(()=>{$('#icoprev').innerHTML='';$('#mcico').innerHTML='';$('#icodel').disabled=true});
  const cl=$('#sclone');cl&&(cl.onclick=()=>confirm2(T('Creare una copia di prova?'),T('Copio tutta la cartella del server: serve spazio su disco quanto il server stesso.'),T('Crea la copia'),'pri',
    ()=>act(`/api/servers/${enc(sid)}/clone`,{},T('Copia avviata')).then(r=>{cl.disabled=true;const t=setInterval(()=>api('/api/jobs').then(x=>{const j=x.jobs.find(y=>y.id===r.job);if(!j)return;$('#cljob').innerHTML=jobsCard([j],T('Copia in corso'));
      if(j.status!=='running'){clearInterval(t);cl.disabled=false;if(j.status==='done'&&j.result)$('#cljob').innerHTML+=`<a class="btn pri wide" href="#/s/${enc(j.result)}">${T('Apri la copia')}</a>`}}),1500);A.timers.push(t)})));
  $('#sdt').onclick=()=>act(`/api/servers/${enc(sid)}/discord-test`,{url:$('#s-discord_webhook').value},T('Messaggio di prova inviato'));
  $('#sf').onsubmit=e=>{e.preventDefault();const body={props:{}};
    $$('[id^="s-"]',v).forEach(i=>{if(i.id==='sdel')return;const k=i.id.slice(2);body[k]=i.type==='checkbox'?i.checked:i.type==='number'?+i.value:i.value});
    $$('[id^="p-"]',v).forEach(i=>{body.props[i.id.slice(2)]=i.type==='checkbox'?String(i.checked):i.value});
    body.discord_events=$$('[id^="de-"]',v).filter(i=>i.checked).map(i=>i.id.slice(3));
    body.quick=$$('.qrow',v).map(r=>({label:r.querySelector('.ql').value.trim(),cmd:r.querySelector('.qc').value.trim(),all:r.querySelector('.qa').checked})).filter(q=>q.label&&q.cmd);
    act(`/api/servers/${enc(sid)}`+'/settings',body,T('Impostazioni salvate')).then(r=>{done();A.srv=r;head(r.name,`#/s/${enc(sid)}/more`)})};
  if(A.me.admin)$('#sdel').onclick=()=>sheet(`<h3>${esc(T('Eliminare {0}?',s.name))}</h3><p>${T('Il server sparisce dal pannello. Spegnilo prima.')}</p>
    ${chk('dfiles',false,'Cancella anche tutti i file','Mondo, plugin e configurazioni. I backup restano.')}
    <label class="f"><span>${T('Scrivi il nome del server per confermare')}</span><input type="text" id="dname" autocomplete="off"></label>
    <div class="grid2"><button class="btn" data-close>${T('Annulla')}</button><button class="btn bad" id="dok">${T('Elimina')}</button></div>`,el=>{
    el.querySelector('#dok').onclick=()=>{if(el.querySelector('#dname').value.trim()!==s.name)return toast(T('Il nome non corrisponde'));
      act(`/api/servers/${enc(sid)}/delete`,{delete_files:el.querySelector('#dfiles').checked},T('Server eliminato')).then(()=>{closeSheet();location.hash='#/'})}});
}

function soulPropertiesCard(sid){
  const box=$('#spropCard');if(!box)return;
  const base=`/api/servers/${enc(sid)}/soul-properties`;
  api(base).then(r=>{
    box.innerHTML=`<div class="card"><h2>${T('Tutte le impostazioni di server.properties')}</h2><p class="meta">${T('Elenco dinamico di tutte le chiavi Vanilla/Soulshale presenti nel file, comprese quelle non mostrate nei controlli rapidi qui sopra. Per modificarle il server deve essere spento.')}</p><label class="f"><span>${T('Filtra')}</span><input id="spq" type="search" placeholder="${T('Cerca un nome o un valore')}"></label><div id="sprows"></div></div>`;
    const paint=()=>{const q=$('#spq').value.trim().toLowerCase(),rows=r.properties.filter(p=>(p.key+' '+p.value).toLowerCase().includes(q));
      $('#sprows').innerHTML=rows.length?rows.map((p,i)=>`<div class="list-row soulprop"><span class="grow"><b><code>${esc(p.key)}</code></b><input data-spval="${i}" value="${esc(p.value)}" ${r.running||p.secret?'disabled':''} aria-label="${esc(p.key)}"></span><button class="btn sm" data-spsave="${i}" ${r.running||p.secret?'disabled':''}>${T('Salva')}</button></div>`).join(''):`<div class="empty">${T('Nessuna impostazione corrisponde')}</div>`;
      $$('[data-spsave]',box).forEach(b=>b.onclick=()=>{const p=rows[+b.dataset.spsave],input=box.querySelector(`[data-spval="${b.dataset.spsave}"]`);act(base,{key:p.key,value:input.value},T('Impostazione salvata')).then(soulPropertiesCard.bind(null,sid))});
    };$('#spq').oninput=paint;paint();
    if(r.running)$('#sprows').insertAdjacentHTML('beforeend',`<div class="note">${T('Spegni il server per modificare server.properties.')}</div>`);
  }).catch(e=>box.innerHTML=`<div class="card empty">${esc(e.message)}</div>`);
}

/* migrazione verso un altro tipo di server */
function migrateView(v,sid){
  const s=A.srv,base=`/api/servers/${enc(sid)}/migrate`;
  const kinds=[['paper','Paper'],['purpur','Purpur'],['vanilla','Vanilla'],['fabric','Fabric'],['forge','Forge'],['neoforge','NeoForge'],['soulshale','Soulshale']];
  v.innerHTML=`<div id="jobs"></div><form id="mf" class="card"><h2>${T('Migra a un altro tipo')}</h2>
    <p class="meta" style="margin-top:0">${T('Crea un server nuovo e ci porta il mondo, i giocatori e le impostazioni, più plugin o mod se il tipo è compatibile. Questo server resta com\'è.')}</p>
    <label class="f"><span>${T('Nuovo tipo')}</span><select id="mk">${kinds.map(([k,l])=>`<option value="${k}" ${k===s.type?'':''}>${l}</option>`).join('')}</select></label>
    <label class="f"><span>${T('Versione')}</span><select id="mv"><option>${T('Carico…')}</option></select></label>
    <label class="f"><span>${T('Nome del nuovo server')}</span><input type="text" id="mn" maxlength="40"></label>
    <div id="mp"></div>
    <label class="check"><input type="checkbox" id="ms"><span>${T('Accendilo appena è pronto')}</span></label>
    <button class="btn pri wide" id="mgo" disabled>${I.restart}${T('Migra')}</button></form>`;
  const kind=()=>$('#mk').value,ver=()=>$('#mv').value;
  const li=a=>a.length?`<ul>${a.map(x=>`<li>${esc(T(x))}</li>`).join('')}</ul>`:'';
  const preview=async()=>{$('#mgo').disabled=true;if(!ver()||ver()===T('Carico…'))return;$('#mp').innerHTML='';
    try{const p=await api(`${base}?type=${enc(kind())}&version=${enc(ver())}`);
      $('#mp').innerHTML=(p.blockers.length?`<div class="note bad"><b>${T('Non si può')}</b>${li(p.blockers)}</div>`:'')
        +(p.copy.length?`<div class="card"><h3>${T('Verrà copiato')}</h3>${li(p.copy)}</div>`:'')
        +(p.skip.length?`<div class="card"><h3>${T('Non verrà copiato')}</h3>${li(p.skip)}</div>`:'')
        +(p.warnings.length?`<div class="note"><b>${T('Attenzione')}</b>${li(p.warnings)}</div>`:'');
      $('#mgo').disabled=!p.ok}catch(e){$('#mp').innerHTML=`<div class="note bad">${esc(e.message)}</div>`}};
  const loadV=async()=>{$('#mv').innerHTML=`<option>${T('Carico…')}</option>`;$('#mp').innerHTML='';
    try{const r=await api('/api/versions?type='+enc(kind()));$('#mv').innerHTML=r.versions.map(x=>`<option>${esc(x)}</option>`).join('');
      const same=r.versions.find(x=>x===s.version);if(same)$('#mv').value=same;if(!$('#mn').value||$('#mn').dataset.auto)$('#mn').value=`${s.name} (${kinds.find(k=>k[0]===kind())[1]})`.slice(0,40),$('#mn').dataset.auto=1;
      preview()}catch(e){$('#mv').innerHTML='<option value="">'+esc(e.message)+'</option>'}};
  $('#mn').oninput=()=>delete $('#mn').dataset.auto;
  $('#mk').onchange=loadV;$('#mv').onchange=preview;
  $('#mf').onsubmit=async e=>{e.preventDefault();$('#mgo').disabled=true;
    try{const r=await act(base,{type:kind(),version:ver(),name:$('#mn').value,start:$('#ms').checked,mem:s.settings.mem},T('Migrazione avviata'));
      every(async()=>{const j=(await api('/api/jobs')).jobs.find(x=>x.id===r.job);if(!j)return;$('#jobs').innerHTML=jobsCard([j],T('Migrazione'));
        if(j.status==='done'&&j.result)location.hash='#/s/'+enc(j.result);if(j.status==='error')$('#mgo').disabled=false},1200)}catch{$('#mgo').disabled=false}};
  loadV();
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
      ${!r.supported?`<div class="empty">${T('Gli aggiornamenti funzionano con Paper, Purpur, Vanilla, Fabric e Soulshale.')}</div>`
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
  if(A.srv.type==='soulshale'){
    v.insertAdjacentHTML('afterbegin',`<div class="card"><h2>${T('Plugin Soulshale')}</h2><p class="meta" style="margin-top:0">${T('Gestisce plugin nativi .soul, cartelle native e WebAssembly .wasm. Per aggiungerli usa il catalogo ufficiale o carica il file dalla pagina File. Le autorizzazioni WASM sono in plugins/wasm/permissions.toml.')}</p><div id="soulplist"><div class="empty"><span class="spin"></span></div></div><div class="grid2" style="margin-top:10px"><a class="btn" href="https://soulshale.org/plugins" target="_blank" rel="noopener">${T('Catalogo Soulshale')}</a><a class="btn" href="#/s/${enc(sid)}/files">${T('Gestisci file e permessi')}</a></div></div><div class="note">${T('I plugin Java Bukkit/Paper usano Open Bukkit Layer (beta): non tutti sono compatibili. Il negozio Modrinth qui sotto gestisce questi .jar.')}</div>`);
    const native=()=>api(`/api/servers/${enc(sid)}/soul-plugins`).then(r=>{
      const box=$('#soulplist');if(!box)return;
      box.innerHTML=r.plugins.length?r.plugins.map(p=>`<div class="list-row">${p.kind==='wasm'?I.box:I.puzzle}<span class="grow"><b>${esc(p.meta.name||p.meta.id||p.file)}</b><span class="sub">${p.kind==='wasm'?'WASM':'Nativo'}${p.meta.version?' · '+esc(p.meta.version):''}${p.meta.api?' · API '+esc(p.meta.api):''} · ${fmtB(p.size)}</span></span><span class="tag ${p.enabled?'':'up'}">${p.enabled?T('ATTIVO'):T('SPENTO')}</span><button class="btn sm" data-soulplug="${esc(p.file)}" ${r.running?'disabled':''}>${p.enabled?T('Disattiva'):T('Attiva')}</button></div>`).join(''):`<div class="empty">${T('Nessun plugin nativo o WASM installato')}</div>`;
      $$('[data-soulplug]',box).forEach(b=>b.onclick=()=>confirm2(T('Cambiare stato al plugin?'),T('La modifica entra in vigore al prossimo avvio del server.'),T('Continua'),'pri',()=>act(`/api/servers/${enc(sid)}/soul-plugins`,{file:b.dataset.soulplug},T('Stato del plugin aggiornato')).then(native)));
      if(r.running)box.insertAdjacentHTML('beforeend',`<p class="meta">${T('Spegni il server per attivare o disattivare un plugin nativo o WASM.')}</p>`);
      if(r.permissions)box.insertAdjacentHTML('beforeend',`<div class="note">${T('Trovato permissions.toml: controlla da File i diritti concessi ai plugin WASM.')}</div>`);
    }).catch(e=>{const box=$('#soulplist');if(box)box.innerHTML=`<div class="empty">${esc(e.message)}</div>`});
    native();
  }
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

/* Tutte le impostazioni Soulshale, validate dal comando ufficiale del server. */
function soulSettingsView(v,sid){
  const B=srvBase(sid)+'/soul-settings';
  const groups=['profile','performance','storage','backup','watchdog','network','exploits','movement','hunger','anticheat','attributes','security','commands','chat','writing','admin','restart','updates','pregen','proxy','bedrock','multiversion','plugins','tunnel','debug','worlds','generation','logging'];
  const draw=(r,query={})=>{
    v.innerHTML=`<div class="card"><h2>${T('Tutte le impostazioni Soulshale')}</h2><p class="meta">${T('Questa schermata usa il comando di configurazione di Soulshale: mostra chiavi, descrizioni, valori ammessi e se serve riavviare. Comprende ogni chiave della versione installata, anche quelle aggiunte dopo l’aggiornamento del pannello.')}</p>
      <form id="ssf"><label class="f"><span>${T('Cerca per nome o descrizione')}</span><input id="ssq" maxlength="80" value="${esc(query.q||'')}" placeholder="${T('es. chunks, backup, bedrock, spawn')}"></label><button class="btn pri wide">${I.file}${T('Cerca impostazioni')}</button></form>
      <div class="perm-grid" style="margin-top:12px">${groups.map(g=>`<button class="btn sm" type="button" data-ssgroup="${g}">${T(g)}</button>`).join('')}</div>
      <label class="f"><span>${T('Chiave completa')}</span><input id="ssk" value="${esc(query.key||'')}" placeholder="performance.chunks.max-jobs" autocapitalize="off"></label>
      <div class="grid2"><button class="btn" type="button" id="ssget">${T('Leggi valore e descrizione')}</button><button class="btn" type="button" id="ssreset">${T('Ripristina valore del profilo')}</button></div>
      <label class="f"><span>${T('Nuovo valore (come nel TOML)')}</span><input id="ssval" placeholder="true, 64, \"auto\" o [\"uno\", \"due\"]"></label><button class="btn pri wide" type="button" id="ssset">${I.save}${T('Applica impostazione')}</button>
      <pre class="console" id="ssout" style="white-space:pre-wrap;max-height:45vh;overflow:auto;margin-top:12px">${esc(r.text||'')}</pre>
      ${!r.running?`<div class="note">${T('Il server è spento. Accendilo per cercare tutte le chiavi e usare la validazione nativa; puoi aprire soulshale.toml nel gestore file per editarlo a mano.')}</div><a class="btn wide" href="#/s/${enc(sid)}/files">${T('Apri file Soulshale')}</a>`:''}
      <p class="meta"><a href="https://docs.soulshale.org/configuration/overview" target="_blank" rel="noopener">${T('Documentazione completa Soulshale')}</a></p></div>`;
    $('#ssf').onsubmit=e=>{e.preventDefault();run({q:$('#ssq').value.trim()})};
    $$('[data-ssgroup]',v).forEach(b=>b.onclick=()=>{$('#ssq').value=b.dataset.ssgroup;run({q:b.dataset.ssgroup})});
    $('#ssget').onclick=()=>run({key:$('#ssk').value.trim()});
    $('#ssreset').onclick=()=>mutate('reset');
    $('#ssset').onclick=()=>mutate('set');
  };
  const run=q=>api(B+(q.key?'?key='+enc(q.key):q.q?'?q='+enc(q.q):'')).then(r=>draw(r,q)).catch(e=>toast(e.message));
  const mutate=action=>{const key=$('#ssk').value.trim(),value=$('#ssval').value.trim();if(!key)return toast(T('Scrivi la chiave completa dell’impostazione'));confirm2(T(action==='set'?'Applicare il nuovo valore?':'Ripristinare il valore del profilo?'),T('Soulshale valida il valore. Le sue istruzioni dicono se la modifica si applica subito o richiede un riavvio.'),T('Continua'),'pri',()=>act(B,{action,key,value},T('Impostazione inviata a Soulshale')).then(r=>draw({running:true,text:r.text,key},{key})).catch(e=>toast(e.message)))};
  run({});
}

/* diagnosi dei crash */
/* salute: TPS e MSPT */
function healthHtml(s){const h=s.health;if(!h||!h.supported||s.state!=='online'||h.tps==null)return'';
  const lvl=h.tps>=19?'ok':h.tps>=15?'warn':'bad';
  return meter('TPS',h.tps/20*100,`${h.tps.toFixed(1)} / 20`)+`<div class="meta health ${lvl}">${lvl==='ok'?T('Va liscio'):lvl==='warn'?T('Un po\' di lag'):T('Lagga parecchio')}${h.mspt!=null?' · '+T('{0} ms per tick (massimo 50)',h.mspt.toFixed(0)):''}${h.swap>300*1048576?' · '+T('Linux sta usando la swap: abbassa la memoria del server'):''}</div>`}

/* chat */
function chatView(v,sid){
  v.innerHTML=playerTabs(sid,'chat')+`<div class="card chat"><div id="chlog" aria-live="polite"><div class="empty"><span class="spin"></span></div></div>
    <form class="field" id="chform" style="margin-top:10px"><input type="text" id="chin" maxlength="240" placeholder="${T('Scrivi a tutti i giocatori…')}" autocomplete="off"><button class="btn pri" type="submit" style="min-width:56px" aria-label="${T('Invia')}">${I.play}</button></form>
    <div class="meta">${T('Il messaggio compare in gioco con il tuo nome del pannello.')}</div></div>`;
  const log=$('#chlog');let off=-1,msgs=[],busy=false;
  const row=m=>m.kind==='joined'||m.kind==='left'?`<div class="sys">${esc(m.name)} ${m.kind==='joined'?T('è entrato'):T('è uscito')} <span class="ts">${esc(m.t.slice(0,5))}</span></div>`
    :`<div class="cmsg ${m.kind}">${m.kind==='chat'?avatar(m.name):''}<div><b>${esc(m.kind==='server'?T('Server'):m.name)}${m.kind==='panel'?' · '+T('pannello'):''}</b> <span class="ts">${esc(m.t.slice(0,5))}</span><p>${esc(m.text)}</p></div></div>`;
  const paint=()=>{const end=log.scrollHeight-log.scrollTop-log.clientHeight<80;
    log.innerHTML=msgs.slice(-300).map(row).join('')||`<div class="empty">${T('Ancora nessun messaggio da quando il server si è acceso')}</div>`;if(end)log.scrollTop=log.scrollHeight};
  const poll=async()=>{if(busy)return;busy=true;try{const r=await api(`/api/servers/${enc(sid)}/chat?offset=${off}`);
    if(r.reset)msgs=r.messages;else msgs=msgs.concat(r.messages);off=r.offset;if(r.reset||r.messages.length)paint();
    $('#chin').disabled=!r.running;$('#chin').placeholder=r.running?T('Scrivi a tutti i giocatori…'):T('Il server è spento')}catch{}busy=false};
  every(poll,2000);
  $('#chform').onsubmit=e=>{e.preventDefault();const t=$('#chin').value.trim();if(!t)return;
    api(`/api/servers/${enc(sid)}/chat`,{text:t}).then(()=>{$('#chin').value='';setTimeout(poll,300)}).catch(e=>toast(e.message))};
}

/* classifiche */
function statsView(v,sid){
  v.innerHTML=playerTabs(sid,'stats')+`<div id="boards"><div class="empty"><span class="spin"></span></div></div>`;
  api(`/api/servers/${enc(sid)}/stats`).then(r=>{const medal=['🥇','🥈','🥉'];
    $('#boards').innerHTML=`<div class="split">${Object.entries(r.boards).filter(([,b])=>b.rows.length).map(([k,b])=>`<div class="card"><h2>${I.trophy} ${T(b.title)}</h2>${b.rows.map((x,i)=>`<div class="list-row rank">${i<3?`<span class="medal">${medal[i]}</span>`:`<span class="medal">${i+1}</span>`}${avatar(x.name)}<b class="grow">${esc(x.name)}</b><span class="val">${esc(String(x.value))}${b.unit?' '+b.unit:''}</span></div>`).join('')}</div>`).join('')}</div>`
      +(r.players?`<div class="meta" style="padding:0 6px">${T('Dati letti dal mondo: si aggiornano quando il server salva (di solito ogni 5 minuti).')}</div>`:`<div class="card empty">${T('Nessun giocatore ancora')}</div>`);
  }).catch(e=>$('#boards').innerHTML=`<div class="card empty">${esc(e.message)}</div>`);
}

/* mappa del mondo (BlueMap) */
function mapView(v,sid){
  const base=`/api/servers/${enc(sid)}/map`;
  const load=()=>api(base).then(m=>{
    if(!m.plugins){v.innerHTML=`<div class="card empty">${T('La mappa funziona con server Paper, Purpur e simili.')}</div>`;return}
    if(m.ready){v.innerHTML=`<div class="card" style="padding:8px"><iframe class="mapframe" src="/map/${enc(sid)}/" title="${T('Mappa del mondo')}"></iframe></div>
      <div class="grid2"><a class="btn" href="/map/${enc(sid)}/" target="_blank" rel="noopener">${I.map}${T('Apri a schermo intero')}</a><button class="btn" id="mrl">${I.restart}${T('Ricarica')}</button></div>
      <div class="meta" style="padding:10px 6px">${T('La prima volta BlueMap disegna tutto il mondo: sulla PS4 può volerci qualche ora, e intanto la CPU lavora di più.')}</div>`;
      $('#mrl').onclick=()=>{$('.mapframe').src=$('.mapframe').src};return}
    const step=!m.installed?['1','Installa BlueMap','Lo scarico da Modrinth: si attiva al prossimo riavvio del server.','install']
      :!m.configured?['2','Riavvia il server','BlueMap crea i suoi file al primo avvio. Poi torna qui.',null]
      :!m.accepted?['3','Attiva la mappa','BlueMap deve scaricare le texture di Minecraft dai server di Mojang. Toccando il tasto accetti questo download e lo faccio disegnare con un solo thread, per non pesare sulla CPU.','accept']
      :['4','Accendi il server','La mappa si vede quando il server è acceso e BlueMap è partito (ci vuole un minuto).',null];
    v.innerHTML=`<div id="jobs"></div><div class="card"><h2>${I.map} ${T('Mappa del mondo')}</h2><p class="meta" style="margin-top:0">${T('Una mappa 3D del mondo con i giocatori in tempo reale, dentro il pannello.')}</p>
      <div class="list-row"><span class="medal">${step[0]}</span><span class="grow"><b>${T(step[1])}</b><span class="sub">${T(step[2])}</span></span></div>
      ${step[3]?`<button class="btn pri wide" id="mgo" style="margin-top:12px">${T(step[1])}</button>`:''}</div>`;
    const b=$('#mgo');b&&(b.onclick=()=>act(base,{action:step[3]},step[3]==='install'?T('Installazione avviata'):T('Mappa attivata')).then(r=>r.job?waitJob(r.job,load):load()));
  }).catch(e=>v.innerHTML=`<div class="card empty">${esc(e.message)}</div>`);
  load();
}

/* editor del MOTD con i codici colore § */
const MC={0:'#000000',1:'#0000AA',2:'#00AA00',3:'#00AAAA',4:'#AA0000',5:'#AA00AA',6:'#FFAA00',7:'#AAAAAA',8:'#555555',9:'#5555FF',a:'#55FF55',b:'#55FFFF',c:'#FF5555',d:'#FF55FF',e:'#FFFF55',f:'#FFFFFF'};
function motdHtml(t){let out='',st={c:'#AAAAAA',b:0,i:0,u:0,s:0};
  String(t).replace(/\\n/g,'\n').split(/(§[0-9a-fk-or])/i).forEach(part=>{const m=part.match(/^§([0-9a-fk-or])$/i);
    if(m){const k=m[1].toLowerCase();if(MC[k])st={c:MC[k],b:0,i:0,u:0,s:0};else if(k==='l')st.b=1;else if(k==='o')st.i=1;else if(k==='n')st.u=1;else if(k==='m')st.s=1;else if(k==='r')st={c:'#AAAAAA',b:0,i:0,u:0,s:0};return}
    if(part)out+=`<span style="color:${st.c};${st.b?'font-weight:800;':''}${st.i?'font-style:italic;':''}${st.u||st.s?`text-decoration:${st.u?'underline ':''}${st.s?'line-through':''};`:''}">${esc(part).replace(/\n/g,'<br>')}</span>`});
  return out}
function motdEditor(val){return `<label class="f"><span>${T('Messaggio nella lista server (MOTD)')}</span><input type="text" id="p-motd" value="${esc(val)}" maxlength="120" autocomplete="off"></label>
  <div class="chips mcpal">${Object.entries(MC).map(([k,c])=>`<button type="button" class="chip sw" data-mc="${k}" title="§${k}" style="--c:${c}"><i></i></button>`).join('')}
  <button type="button" class="chip" data-mc="l"><b>B</b></button><button type="button" class="chip" data-mc="o"><i>I</i></button><button type="button" class="chip" data-mc="n"><u>U</u></button><button type="button" class="chip" data-mc="r">${T('Normale')}</button><button type="button" class="chip" data-mc="nl">↵</button></div>
  <div class="motdprev"><span class="mcicon" id="mcico"></span><div><b>${esc(A.srv.name)}</b><div id="motdp"></div></div></div>`}
function bindMotd(v){const inp=$('#p-motd'),pv=()=>$('#motdp').innerHTML=motdHtml(inp.value);pv();inp.addEventListener('input',pv);
  $$('[data-mc]',v).forEach(b=>b.onclick=()=>{const k=b.dataset.mc,code=k==='nl'?'\\n':'§'+k,a=inp.selectionStart??inp.value.length,z=inp.selectionEnd??a;
    inp.value=inp.value.slice(0,a)+code+inp.value.slice(z);inp.focus();inp.setSelectionRange(a+code.length,a+code.length);inp.dispatchEvent(new Event('input',{bubbles:true}))})}

/* icona del server: qualsiasi immagine diventa un PNG 64×64 */
function pickIcon(sid,done){
  const f=document.createElement('input');f.type='file';f.accept='image/*';f.hidden=true;document.body.append(f);   // nel DOM: staccato, Chrome a volte perde l'evento
  f.onchange=async()=>{const file=f.files[0];f.remove();if(!file)return;
    let img;try{img=await createImageBitmap(file)}catch{
      try{img=await new Promise((ok,ko)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=ko;i.src=URL.createObjectURL(file)})}
      catch{return toast(T('Non riesco a leggere questa immagine: prova con un PNG o un JPG'))}}
    const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),w=img.width,h=img.height,sz=Math.min(w,h);
    x.imageSmoothingQuality='high';x.drawImage(img,(w-sz)/2,(h-sz)/2,sz,sz,0,0,64,64);
    act(`/api/servers/${enc(sid)}/icon`,{png:c.toDataURL('image/png')},T('Icona salvata: compare dopo un riavvio del server')).then(done)};
  f.click()}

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
  const types=[['paper','Paper','Veloce, con i plugin'],['vanilla','Vanilla','Quello ufficiale'],['fabric','Fabric','Per le mod'],['purpur','Purpur','Paper con extra'],['soulshale','Soulshale','Rust: poca RAM, niente Java'],['modpack','Modpack','Da Modrinth, in un tocco'],['velocity','Velocity','Proxy: collega più server'],['import','Importa','Una cartella che hai già']];
  v.innerHTML=`<form id="cf" class="card"><h2>${T('Che server vuoi?')}</h2><div class="types">${types.map(([k,t,d],i)=>`<label><input type="radio" name="ty" value="${k}" ${i?'':'checked'}><b>${T(t)}</b>${T(d)}</label>`).join('')}</div>
    <label class="f"><span>${T('Nome')}</span><input type="text" id="cname" placeholder="${T('Survival con gli amici')}" maxlength="40" required></label>
    <div id="cnew"><label class="f"><span>${T('Versione di Minecraft')}</span><select id="cver"><option>${T('Carico…')}</option></select></label><div id="cmp" hidden></div>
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
  $$('input[name=ty]').forEach(r=>r.onchange=()=>{const t=ty(),imp=t==='import',mp=t==='modpack';$('#cnew').hidden=imp;$('#cimp').hidden=!imp;
    $('#cver').closest('label').hidden=mp;$('#cmp').hidden=!mp;$('#cmem').closest('label').hidden=t==='soulshale';$('#cver').closest('label').querySelector('span').textContent=T(t==='soulshale'?'Versione di Soulshale (e Minecraft)':'Versione di Minecraft');$('#cmotd').closest('label').hidden=mp||t==='velocity';if(mp&&!$('#mpq'))modpackPicker($('#cmp'));if(mp){$('#cmem').value='6G'}
    $('#ceula').closest('label').hidden=t==='velocity';if(!imp&&!mp)loadV(t)});
  loadV('paper');
  $('#cf').onsubmit=async e=>{e.preventDefault();const name=$('#cname').value.trim();
    if(ty()==='import')return act('/api/servers',{import:true,dir:$('#cdir').value,name,mem:$('#cimem').value},T('Server importato')).then(r=>location.hash='#/s/'+enc(r.id));
    if(!$('#ceula').checked&&ty()!=='velocity')return toast(T("Per creare un server bisogna accettare l'EULA"));
    if(ty()==='modpack'&&!($('#cmp').dataset.project&&$('#mpver')&&$('#mpver').value))return toast(T('Scegli un modpack e la sua versione'));
    const r=ty()==='modpack'?await act('/api/servers',{modpack:true,name,project:$('#cmp').dataset.project,title:$('#cmp').dataset.title,version:$('#mpver').value,mem:$('#cmem').value,port:+$('#cport').value||0,max_players:+$('#cmax').value||10,eula:true,start:$('#cstart').checked})
      :await act('/api/servers',{name,type:ty(),version:$('#cver').value,mem:$('#cmem').value,port:+$('#cport').value||0,max_players:+$('#cmax').value||10,motd:$('#cmotd').value,eula:true,start:$('#cstart').checked});
    $('#cf button.pri').disabled=true;
    every(async()=>{const j=(await api('/api/jobs')).jobs.find(x=>x.id===r.job);if(!j)return;$('#cjob').innerHTML=jobsCard([j],T('Creazione'));
      if(j.status==='done'&&j.result)location.hash='#/s/'+enc(j.result);if(j.status==='error')$('#cf button.pri').disabled=false},1200)};
}

/* ---------- amministrazione ---------- */
function admin(v,tab){
  head(T('Pannello'),'#/');setNav(null);
  if(!A.me.admin){v.innerHTML=`<div class="card empty">${T('Solo per amministratori.')}</div>`;return}
  const tabs=[['users','Utenti'],['check','Controllo'],['hw','Macchina'],['java','Java'],['offsite','Backup esterni'],['audit','Registro'],['panel','Pannello']];
  const top=`<div class="chips">${tabs.map(([k,l])=>`<a class="chip" href="#/admin/${k}" aria-pressed="${k===tab}" style="text-decoration:none;display:inline-flex;align-items:center;color:inherit">${T(l)}</a>`).join('')}</div>`;
  if(tab==='users'){const load=()=>api('/api/users').then(r=>{
      v.innerHTML=top+`<div class="card"><h2>${T('Utenti')}</h2>${r.users.map(u=>`<button class="list-row" data-u="${esc(u.name)}">${avatar(u.name)}<span class="grow"><b>${esc(u.name)}</b><span class="sub">${u.admin?T('Amministratore: può fare tutto'):Object.keys(u.servers).length?Object.keys(u.servers).map(id=>esc((r.servers.find(s=>s.id===id)||{name:id}).name)).join(', '):T('Nessun server')}</span></span>${u.admin?'<span class="tag">ADMIN</span>':''}</button>`).join('')}
        <button class="btn pri wide" id="unew" style="margin-top:12px">${I.plus}${T('Nuovo utente')}</button></div>
        <div class="card"><h2>${T('Inviti')}</h2><p class="meta" style="margin-top:0">${T('Un link da mandare a un amico: apre il pannello, sceglie nome e password e ha già i permessi che decidi tu.')}</p><div id="invl"></div>
        <button class="btn wide" id="inew" style="margin-top:10px">${I.plus}${T('Crea un invito')}</button></div>`;
      $('#inew').onclick=()=>newInvite(r,load);
      api('/api/invites').then(x=>{$('#invl').innerHTML=x.invites.map(i=>`<div class="list-row">${I.chat}<span class="grow"><b>${esc(i.note||T('Invito'))}</b><span class="sub">${T('{0} server · scade {1} · ancora {2} usi',Object.keys(i.servers).length,fmtT(i.expires),i.uses)}${i.used_by.length?' · '+T('usato da {0}',esc(i.used_by.join(', '))):''}</span></span><button class="btn sm bad" data-iv="${esc(i.id)}">${T('Annulla')}</button></div>`).join('');
        $$('[data-iv]',v).forEach(b=>b.onclick=()=>act('/api/invites',{action:'revoke',id:b.dataset.iv},T('Invito annullato')).then(load))}).catch(()=>{});
      $('#unew').onclick=()=>editUser(null,r,load);$$('[data-u]',v).forEach(b=>b.onclick=()=>editUser(r.users.find(u=>u.name===b.dataset.u),r,load))});
    return load()}
  if(tab==='java'){const load=()=>api('/api/java').then(r=>{
      v.innerHTML=top+`<div id="jobs"></div><div class="card"><h2>${T('Java installati')}</h2>${r.javas.length?r.javas.map((j,i)=>`<div class="list-row">${I.box}<span class="grow"><b>Java ${j.major}</b><span class="sub">${esc(j.path)}</span>${j.used&&j.used.length?`<span class="sub">${T('Usata da: {0}',esc(j.used.join(', ')))}</span>`:''}</span><button class="btn sm${j.used&&j.used.length?'':' bad'}" data-jx="${i}">${T('Disinstalla')}</button></div>`).join(''):`<div class="empty">${T('Nessuno trovato')}</div>`}</div>
        <div class="card"><h2>${T('Installa')}</h2><p class="meta" style="margin-top:0">${T('Ogni versione di Minecraft chiede la sua Java: fino alla 1.16.5 (es. 1.12.2) Java 8, 1.17.x Java 16, dalla 1.18 alla 1.20.4 Java 17, dalla 1.20.5 alla 1.21.x Java 21, 26.x Java 25. Java 11 serve solo a qualche modpack vecchio.')}</p><div class="row3">${[8,11,16,17,21,25].map(m=>`<button class="btn" data-j="${m}">Java ${m}</button>`).join('')}</div></div>`;
      $$('[data-jx]',v).forEach(b=>b.onclick=()=>{const j=r.javas[+b.dataset.jx];
        if(j.used&&j.used.length)return toast(T('Java {0} la usano: {1}. Cambia la Java nelle loro impostazioni prima di toglierla.',j.major,j.used.join(', ')),'bad');
        confirm2(T('Disinstallare Java {0}?',j.major),T("I server che la usavano non partiranno più finché non scegli un'altra Java. Puoi reinstallarla quando vuoi."),T('Disinstalla'),'bad',
          ()=>act('/api/java',{remove:j.path},T('Disinstallazione avviata')).then(r=>waitJob(r.job,load)))});
      $$('[data-j]',v).forEach(b=>b.onclick=()=>act('/api/java',{major:+b.dataset.j},T('Installazione avviata')).then(r=>waitJob(r.job,load)))});
    every(()=>api('/api/jobs').then(r=>{const j=$('#jobs');j&&(j.innerHTML=jobsCard(r.jobs.filter(x=>x.kind==='java')))}),2000);return load()}
  if(tab==='offsite')return offsiteView(v,top);
  if(tab==='check'){v.innerHTML=top+`<div class="card empty"><span class="spin"></span> ${T('Controllo…')}</div>`;
    return api('/api/checkup').then(r=>{v.innerHTML=top+`<div class="card"><h2>${T('È ripartito tutto?')}</h2>
      <p class="meta" style="margin-top:0">${r.uptime!=null?T('La macchina è accesa da {0}.',fmtUp(r.uptime)):''} ${T('Dopo un blackout o un riavvio, controlla qui che sia tutto a posto.')}</p>
      ${r.checks.map(c=>`<div class="list-row"><span class="chk ${c.ok?'ok':'bad'}">${c.ok?'✓':'!'}</span><span class="grow"><b>${esc(T(c.title))}</b><span class="sub">${esc(T(c.detail))}</span>${c.fix?`<span class="sub fix">${esc(T(c.fix))}</span>`:''}</span></div>`).join('')}
      <button class="btn wide" id="ckr" style="margin-top:10px">${T('Ricontrolla')}</button></div>`;$('#ckr').onclick=()=>admin(v,'check')})}
  if(tab==='audit')return auditAdmin(v,top);
  if(tab==='hw')return hwAdmin(v,top);
  return api('/api/panel').then(r=>{
    v.innerHTML=top+`<form class="card" id="pf"><h2>${T('Pannello')}</h2><label class="f"><span>${T('Nome del pannello')}</span><input type="text" id="ptitle" value="${esc(r.title)}" maxlength="40"></label><button class="btn pri wide">${T('Salva')}</button></form>${logoCard()}
      <div class="card"><h2>${T('Informazioni')}</h2><div class="meta">${T('Astral Panel {0}',esc(r.version))}<br>${T('Dati in ')}<code>${esc(r.data)}</code><br><a href="https://github.com/gigaastral/astral-panel" target="_blank" rel="noopener">${T('Progetto su GitHub')}</a></div></div>`;
    bindLogo(v);const done=draft($('#pf'),'panel');
    $('#pf').onsubmit=e=>{e.preventDefault();act('/api/panel',{title:$('#ptitle').value},T('Salvato')).then(r=>{done();A.me.title=r.title;paintBrand()})}});
}
function offsiteView(v,top){
  const load=()=>api('/api/offsite').then(r=>{const c=r.settings,last=c.last;
    v.innerHTML=top+`<div id="jobs"></div><div class="card"><h2>${T('Backup fuori dalla macchina')}</h2><p class="meta" style="margin-top:0">${T('Dopo ogni backup ne copio una copia altrove, così se il disco si rompe non perdi il mondo. Uso rclone.')}</p>
      ${c.enabled?`<div class="list-row">${I.cloud}<span class="grow"><b>${esc(T(c.label||c.type))}</b><span class="sub">${T('Cartella: {0} · tiene gli ultimi {1} per server',esc(c.folder),c.keep)}</span></span></div>
      ${last?`<div class="note ${last.ok?'':'bad'}">${last.ok?T('Ultima copia riuscita: {0}',fmtT(last.t)):T('Ultima copia non riuscita ({0}): {1}',fmtT(last.t),esc(last.error||''))}</div>`:''}
      <div class="grid2" style="margin-top:10px"><button class="btn" id="otest">${T('Prova la connessione')}</button><button class="btn bad" id="ooff">${T('Disattiva')}</button></div>`
      :!r.rclone?`<button class="btn pri wide" id="oinst">${T('Installa rclone')}</button>`
      :`<form id="of"><label class="f"><span>${T('Dove copiarli')}</span><select id="otype">${Object.entries(r.types).map(([k,l])=>`<option value="${k}">${esc(T(l))}</option>`).join('')}</select></label>
        <div data-for="drive dropbox"><div class="note">${T('Sul tuo PC scarica rclone da rclone.org, apri il terminale nella sua cartella e scrivi:')}<br><code id="ocmd">rclone authorize "drive"</code><br>${T('Si apre il browser: accedi e consenti. Poi copia il testo che rclone stampa tra le frecce (inizia con {) e incollalo qui.')}</div>
          <label class="f"><span>${T('Codice di rclone')}</span><textarea id="otoken" rows="3" spellcheck="false"></textarea></label></div>
        <div data-for="sftp smb" hidden><div class="grid2"><label class="f"><span>${T('Computer (IP o nome)')}</span><input type="text" id="ohost" placeholder="192.168.3.39" autocapitalize="off"></label><label class="f"><span>${T('Utente')}</span><input type="text" id="ouser" autocapitalize="off"></label></div>
          <label class="f"><span>${T('Password')}</span><input type="password" id="opw" autocomplete="new-password"></label><div class="meta" data-for="smb">${T('Per una cartella condivisa di Windows: il nome della condivisione va all\'inizio della cartella qui sotto, es. Backup/astral.')}</div></div>
        <div data-for="custom" hidden><label class="f"><span>${T('Sezione di rclone.conf')}</span><textarea id="oconf" rows="6" spellcheck="false" placeholder="[onedrive]&#10;type = onedrive&#10;token = {...}"></textarea><small>${T('Per OneDrive e altri servizi: configura rclone sul PC con «rclone config» e copia qui la sezione dal file rclone.conf.')}</small></label></div>
        <div class="grid2"><label class="f"><span>${T('Cartella')}</span><input type="text" id="ofolder" value="${esc(c.folder)}" autocapitalize="off"></label><label class="f"><span>${T('Quanti tenerne per server')}</span><input type="number" id="okeep" value="${c.keep}" min="1" max="365"></label></div>
        <button class="btn pri wide">${T('Salva e prova')}</button></form>`}</div>`;
    const ty=$('#otype');if(ty){const sync=()=>{$$('[data-for]',v).forEach(d=>d.hidden=!d.dataset.for.split(' ').includes(ty.value));$('#ocmd').textContent=`rclone authorize "${ty.value==='dropbox'?'dropbox':'drive'}"`};ty.onchange=sync;sync();
      $('#of').onsubmit=e=>{e.preventDefault();act('/api/offsite',{action:'configure',type:ty.value,token:$('#otoken').value,host:$('#ohost').value,user:$('#ouser').value,password:$('#opw').value,conf:$('#oconf').value,folder:$('#ofolder').value,keep:+$('#okeep').value},T('Backup esterni attivi')).then(load)}}
    const b=(id,f)=>{const e=$(id);e&&(e.onclick=f)};
    b('#oinst',()=>act('/api/offsite',{action:'install'},T('Installazione avviata')).then(r=>waitJob(r.job,load)));
    b('#otest',()=>act('/api/offsite',{action:'test'},T('Connessione riuscita')));
    b('#ooff',()=>confirm2(T('Disattivare i backup esterni?'),T('Le copie già fatte restano dove sono.'),T('Disattiva'),'bad',()=>act('/api/offsite',{action:'disable'},T('Disattivati')).then(load)));
  });
  every(()=>api('/api/jobs').then(r=>{const j=$('#jobs');j&&(j.innerHTML=jobsCard(r.jobs.filter(x=>x.kind==='offsite')))}),2000);return load()}
function newInvite(r,done){
  sheet(`<h3>${T('Nuovo invito')}</h3><form id="if">
    <label class="f"><span>${T('Per chi (solo per ricordartelo)')}</span><input type="text" id="inote" maxlength="60" placeholder="${T('es. Marco')}"></label>
    ${r.servers.map(s=>`<div class="section-title">${esc(s.name)}</div><div class="perm-grid">${Object.entries(r.perms).map(([k,l])=>`<label class="check"><input type="checkbox" data-s="${esc(s.id)}" data-p="${k}" ${['power','console','players'].includes(k)?'':''}><span>${esc(T(l))}</span></label>`).join('')}</div>`).join('')}
    <p class="meta">${T('Chi vede un server ne vede sempre lo stato, anche senza altri permessi.')}</p>
    <div class="grid2"><label class="f"><span>${T('Scade tra')}</span><select id="idays"><option value="1">${T('1 giorno')}</option><option value="7" selected>${T('7 giorni')}</option><option value="30">${T('30 giorni')}</option></select></label>
    <label class="f"><span>${T('Quante persone')}</span><input type="number" id="iuses" value="1" min="1" max="20"></label></div>
    <div class="grid2"><button type="button" class="btn" data-close>${T('Annulla')}</button><button class="btn pri">${T('Crea il link')}</button></div></form>`,el=>{
    el.querySelector('#if').onsubmit=e=>{e.preventDefault();const servers={};
      $$('[data-s]',el).forEach(c=>{servers[c.dataset.s]=servers[c.dataset.s]||[];if(c.checked)servers[c.dataset.s].push(c.dataset.p)});
      const pick={};for(const [k,ps] of Object.entries(servers))if(ps.length)pick[k]=ps;
      const chosen=Object.keys(pick).length?pick:Object.fromEntries(Object.keys(servers).slice(0,1).map(k=>[k,[]]));
      act('/api/invites',{servers:chosen,days:+el.querySelector('#idays').value,uses:+el.querySelector('#iuses').value,note:el.querySelector('#inote').value},T('Invito creato')).then(x=>{
        const link=location.origin+'/#/invite/'+x.token;
        sheet(`<h3>${T('Ecco il link')}</h3><p>${T('Mandalo solo alla persona giusta: chi lo apre può creare l\'account.')}</p><div class="secret">${esc(link)}</div>
          <div class="grid2" style="margin-top:10px"><button class="btn pri" id="icp">${I.copy}${T('Copia il link')}</button><button class="btn" data-close>${T('Chiudi')}</button></div>`,el2=>{
          el2.querySelector('#icp').onclick=()=>copyText(link).then(()=>toast(T('Link copiato')))});done()})}})}
function editUser(u,r,done){const isNew=!u;u=u||{name:'',admin:false,servers:{}};
  sheet(`<h3>${isNew?T('Nuovo utente'):esc(u.name)}</h3><form id="uf">
    ${isNew?`<label class="f"><span>${T('Nome utente')}</span><input type="text" id="un" autocapitalize="off" autocomplete="off" required></label>`:''}
    <label class="f"><span>${isNew?T('Password'):T('Nuova password')}</span><input type="password" id="up" autocomplete="new-password" ${isNew?'required':''} placeholder="${isNew?T('almeno 8 caratteri'):T('lascia vuoto per non cambiarla')}"></label>
    ${u.totp?`<div class="note">${I.check} ${T('Ha l\'accesso a due fattori attivo.')} <button type="button" class="btn sm" id="utf">${T('Disattivalo')}</button></div>`:''}
    <label class="check"><input type="checkbox" id="ua" ${u.admin?'checked':''}><span>${T('Amministratore')}<small>${T('Può fare tutto, anche creare server e gestire utenti')}</small></span></label>
    <div id="uperm">${r.servers.map(s=>`<div class="section-title">${esc(s.name)}</div><div class="perm-grid">${Object.entries(r.perms).map(([k,l])=>`<label class="check"><input type="checkbox" data-s="${esc(s.id)}" data-p="${k}" ${(u.servers[s.id]||[]).includes(k)?'checked':''}><span>${esc(T(l))}</span></label>`).join('')}</div>`).join('')||`<p>${T('Non ci sono ancora server.')}</p>`}
    <p class="meta">${T('Chi vede un server ne vede sempre lo stato. Con «File» o «Impostazioni» può far girare codice sul server: dallo solo a persone fidate.')}</p></div>
    <div class="grid2" style="margin-top:12px">${isNew||u.name===A.me.user?`<button type="button" class="btn" data-close>${T('Annulla')}</button>`:`<button type="button" class="btn bad" id="udel">${T('Elimina')}</button>`}<button class="btn pri">${T('Salva')}</button></div></form>`,el=>{
    const sync=()=>el.querySelector('#uperm').hidden=el.querySelector('#ua').checked;sync();el.querySelector('#ua').onchange=sync;
    const tf=el.querySelector('#utf');tf&&(tf.onclick=()=>act('/api/users',{name:u.name,reset_totp:true},T('Accesso a due fattori disattivato per {0}',u.name)).then(()=>{closeSheet();done()}));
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
    ${themeCard()}</div>
  <form class="card" id="pwf"><h2>${T('Cambia password')}</h2><label class="f"><span>${T('Password attuale')}</span><input type="password" id="op" autocomplete="current-password" required></label>
  <label class="f"><span>${T('Nuova password')}</span><input type="password" id="np" autocomplete="new-password" minlength="8" required></label><button class="btn pri wide">${T('Cambia password')}</button></form>
  <div class="card"><h2>${T('App sul telefono')}</h2>${window.AstralApp?`<p class="meta" style="margin-top:0">${T("Stai usando l'app Android.")}</p><button class="btn wide" id="chg">${T('Collega un altro pannello')}</button>${window.AstralApp.forgetPanel?`<button class="btn wide" id="fgt" style="margin-top:10px">${T('Scollega questo pannello')}</button><p class="meta">${T("Esci e fa dimenticare all'app questo indirizzo.")}</p>`:''}`:`<p class="meta" style="margin-top:0">${T("Su Android puoi usare l'app Astral Panel, oppure dal browser: menu ⋮ › «Installa app». Su iPhone: Condividi › «Aggiungi alla schermata Home».")}</p>`}</div>
  <div class="card"><h2>${T('Accesso a due fattori')}</h2>${A.me.totp?`<p class="meta" style="margin-top:0">${I.check} ${T('Attivo: al login serve anche il codice dell\'app di autenticazione.')}</p><button class="btn wide" id="tfoff">${T('Disattiva')}</button>`
    :`<p class="meta" style="margin-top:0">${T('Oltre alla password chiede un codice di 6 cifre che cambia ogni 30 secondi, da Google Authenticator, Microsoft Authenticator, Aegis o simili. Consigliato se il pannello è raggiungibile da Internet.')}</p><button class="btn pri wide" id="tfon">${T('Attiva')}</button>`}</div>
  ${window.AstralApp&&window.AstralApp.notifyState?pushCard():''}
  ${versionsCard()}
  <div class="grid2"><button class="btn" id="lo">${T('Esci')}</button><button class="btn bad" id="loa">${T('Esci ovunque')}</button></div>`;
  const vu=$('#vupd');vu&&(vu.onclick=showUpdate);
  const on=$('#tfon'),off=$('#tfoff');
  on&&(on.onclick=()=>api('/api/me',{totp:'setup'}).then(r=>sheet(`<h3>${T('Attiva l\'accesso a due fattori')}</h3>
    <p>${T('1. Nell\'app di autenticazione aggiungi un account con questa chiave (o tocca il tasto se sei sul telefono):')}</p>
    <div class="secret">${esc(r.secret.match(/.{1,4}/g).join(' '))}</div>
    <div class="grid2" style="margin:10px 0"><button class="btn" type="button" id="tfcp">${I.copy}${T('Copia la chiave')}</button><a class="btn" href="${esc(r.uri)}">${T('Apri nell\'app')}</a></div>
    <form id="tff"><label class="f"><span>${T('2. Scrivi il codice di 6 cifre che ti mostra')}</span><input type="text" id="tfc" inputmode="numeric" autocomplete="one-time-code" maxlength="7" required></label>
    <div class="grid2"><button class="btn" type="button" data-close>${T('Annulla')}</button><button class="btn pri">${T('Attiva')}</button></div></form>`,el=>{
      el.querySelector('#tfcp').onclick=()=>copyText(r.secret);
      el.querySelector('#tff').onsubmit=e=>{e.preventDefault();act('/api/me',{totp:'enable',code:el.querySelector('#tfc').value},T('Accesso a due fattori attivo')).then(()=>{closeSheet();A.me.totp=true;render()})}})).catch(e=>toast(e.message)));
  off&&(off.onclick=()=>askPw(T('Disattivare l\'accesso a due fattori?'),pw=>act('/api/me',{totp:'disable',password:pw},T('Disattivato')).then(()=>{closeSheet();A.me.totp=false;render()})));
  bindPush(v);bindTheme(v);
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
function showInvite(tok){clearTimers();$('#login').hidden=true;$('#main').hidden=true;$('#nav').hidden=true;
  const box=document.createElement('div');box.className='login';box.id='invite';document.body.append(box);
  setTimeout(()=>{try{paintBrand()}catch{}},0);box.innerHTML=`<div class="card"><svg class="block" viewBox="0 0 16 16" aria-hidden="true"></svg><h1>${esc(L.brand('Astral Panel'))}</h1><div id="iinfo"><span class="spin"></span></div></div>`;
  fetch('/api/invite?t='+encodeURIComponent(tok)).then(r=>r.json()).then(r=>{
    if(r.error){$('#iinfo').innerHTML=`<p class="msg">${esc(T(r.error))}</p><button class="btn wide" id="igo">${T('Vai al login')}</button>`;$('#igo').onclick=()=>{location.hash='';box.remove();showLogin()};return}
    $('#iinfo').innerHTML=`<p class="sub">${T('{0} ti ha invitato su: {1}',esc(r.by),esc(r.servers.join(', ')))}</p>
      <form id="iform"><input type="text" id="iuser" placeholder="${T('Scegli un nome utente')}" autocapitalize="off" autocomplete="username" required>
      <input type="password" id="ipw" placeholder="${T('Scegli una password (almeno 8 caratteri)')}" autocomplete="new-password" minlength="8" required>
      <button class="btn pri wide">${T('Crea l\'account ed entra')}</button><p class="msg" id="ierr" hidden></p></form>`;
    $('#iform').onsubmit=async e=>{e.preventDefault();try{await api('/api/invite',{t:tok,user:$('#iuser').value.trim(),password:$('#ipw').value});
      box.remove();location.hash='#/';await boot()}catch(err){$('#ierr').hidden=false;$('#ierr').textContent=err.message}}})}
const INV=location.hash.match(/^#\/invite\/([\w-]+)/);
(L.lang?Promise.resolve():pickLang()).then(()=>INV?showInvite(INV[1]):boot()).catch(()=>showLogin());

/* Pagine aggiunte nella versione 15: Bedrock, ottimizzazione, punti di ripristino, mondi, ricerca nei log,
   votazioni, ponte Discord, rete Velocity, registro, inventari, hardware, speedtest, modpack, editor avanzato. */

const srvBase=sid=>`/api/servers/${enc(sid)}`;
const jobsBox=(kinds)=>every(()=>api('/api/jobs').then(r=>{const j=$('#jobs');j&&(j.innerHTML=jobsCard(r.jobs.filter(x=>kinds.includes(x.kind)&&(!A.srv||!x.server||x.server===A.srv.id))))}).catch(()=>{}),2000);

/* ---------- Bedrock (Geyser + Floodgate) ---------- */
function bedrockView(v,sid){
  const load=()=>api(srvBase(sid)+'/bedrock').then(b=>{
    if(!b.supported){v.innerHTML=`<div class="card empty">${T('Bedrock non è supportato da questo tipo di server.')}</div>`;return}
    if(b.native){
      v.innerHTML=`<div class="card"><h2>${T('Giocatori Bedrock')}</h2><p class="meta">${T('Soulshale include Bedrock nativamente: non servono Geyser o Floodgate. L’accesso richiede un account Microsoft/Xbox.')}</p>
        <div class="list-row"><span class="chk ${b.ready?'ok':''}">${b.ready?'✓':'1'}</span><span class="grow"><b>${T('Bedrock nativo')}</b><span class="sub">${b.ready?T('Attivo'):T('Spento')} · ${T('porta {0} UDP e TCP',b.port)}</span></span></div>
        <div class="list-row"><span class="chk">2</span><span class="grow"><b>${T('Apri la porta sul router')}</b><span class="sub">${T('Inoltra la porta {0} sia UDP sia TCP alla PS4.',b.port)}</span></span></div>
        <button class="btn pri wide" id="bc" style="margin-top:12px">${I.gear}${T(b.ready?'Riapplica configurazione':'Attiva Bedrock')}</button>
        ${b.ready&&b.running?`<div class="note">${T('Riavvia Soulshale per applicare la modifica.')}</div>`:''}</div>
        <div class="card"><h2>${T('Come entrano gli amici')}</h2><div class="meta">${T('Su telefono, tablet e Windows Bedrock: aggiungi un server con indirizzo e porta {0}.',b.port)}<br>${T('Su Xbox, Switch e PlayStation serve LAN Games sulla stessa rete; l’inoltro Internet non basta.')}</div></div>`;
      $('#bc').onclick=()=>act(srvBase(sid)+'/bedrock',{action:'configure'},T('Bedrock nativo attivato')).then(load);
      return;
    }
    const step=(n,ok,t,d)=>`<div class="list-row"><span class="chk ${ok?'ok':''}">${ok?'✓':n}</span><span class="grow"><b>${T(t)}</b><span class="sub">${d}</span></span></div>`;
    v.innerHTML=`<div id="jobs"></div><div class="card"><h2>${T('Giocatori Bedrock')}</h2>
      <p class="meta" style="margin-top:0">${T('Con Geyser e Floodgate entrano anche gli amici con Minecraft Bedrock: telefono, tablet, Xbox, Switch e PlayStation, senza account Java.')}</p>
      ${step(1,b.geyser&&b.floodgate,'Installa Geyser e Floodgate',b.geyser&&b.floodgate?esc(b.geyser+' · '+b.floodgate):T('Li scarico da Modrinth'))}
      ${step(2,b.ready,'Configura Geyser',b.config?T('Porta Bedrock {0} (UDP), accesso con Floodgate',b.port):T('Il file di Geyser compare dopo il primo avvio con il plugin'))}
      ${step(3,false,'Apri la porta sul router',T('Sul router: porta {0}, protocollo UDP, verso questa macchina',b.port))}
      <div class="grid2" style="margin-top:12px">${!(b.geyser&&b.floodgate)?`<button class="btn pri" id="bi" style="grid-column:1/-1">${I.down}${T('Installa')}</button>`
        :b.config?`<button class="btn ${b.ready?'':'pri'}" id="bc" style="grid-column:1/-1">${I.gear}${T(b.ready?'Riapplica la configurazione':'Configura adesso')}</button>`:''}</div>
      ${b.geyser&&b.floodgate&&!b.config?`<div class="note">${T('Riavvia il server: al primo avvio Geyser crea la sua configurazione, poi torna qui.')}</div>`:''}
      ${b.ready&&b.running?`<div class="note">${T('Fatto. Riavvia il server per applicare le modifiche.')}</div>`:''}</div>
      <div class="card"><h2>${T('Come entrano gli amici')}</h2><div class="meta">${T('In Minecraft Bedrock: Gioca › Server › Aggiungi server. Indirizzo: lo stesso del server Java. Porta: {0}.',b.port)}<br>${T('I loro nomi in gioco iniziano con un punto, es. .Marco: usa quello per whitelist e op.')}<br>${T('Su Xbox, Switch e PlayStation i server esterni sono nascosti: servono app come BedrockTogether sul telefono.')}</div></div>`;
    const bi=$('#bi');bi&&(bi.onclick=()=>act(srvBase(sid)+'/bedrock',{action:'install'},T('Installazione avviata')).then(r=>waitJob(r.job,load)));
    const bc=$('#bc');bc&&(bc.onclick=()=>act(srvBase(sid)+'/bedrock',{action:'configure'},T('Geyser configurato')).then(load));
  }).catch(e=>v.innerHTML=`<div class="card empty">${esc(e.message)}</div>`);
  jobsBox(['update']);load();
}

/* ---------- Ottimizza per PS4 ---------- */
function optimizeView(v,sid){
  const paint=r=>{
    if(r.native){
      v.innerHTML=`<div class="card"><h2>${T('Ottimizza il server')}</h2><p class="meta">${T('Soulshale usa profili e impostazioni native. Puoi cambiare profilo qui o aprire la schermata completa per cercare e modificare ogni parametro.')}</p><a class="btn wide" href="#/s/${enc(sid)}/soul-settings">${I.gear}${T('Tutte le impostazioni Soulshale')}</a>
        ${r.done?`<div class="note">${I.check} ${esc(r.done.map(T).join(' · '))}</div>`:''}
        <label class="f"><span>${T('Profilo Soulshale')}</span><select id="oprof">${r.profiles.map(p=>`<option value="${esc(p.id)}" ${p.id===r.profile?'selected':''}>${esc(T(p.title))}</option>`).join('')}</select></label>
        <div class="meta">${T('Balanced è il profilo predefinito. Performance riduce altro carico; Spigot privilegia compatibilità; Crowd è pensato per molti giocatori vicini. Le differenze di gioco dipendono dal profilo.')}</div>
        <button class="btn pri wide" id="oa" style="margin-top:10px">${I.check}${T('Salva profilo')}</button>
        ${r.undo?`<button class="btn wide" id="ou" style="margin-top:10px">${I.restart}${T("Annulla l'ultima ottimizzazione")}</button>`:''}</div>`;
      $('#oa').onclick=()=>act(srvBase(sid)+'/optimize',{profile:$('#oprof').value},T('Profilo salvato: riavvia Soulshale')).then(paint);
      const u=$('#ou');u&&(u.onclick=()=>confirm2(T('Annullare?'),T('Rimetto il file soulshale.toml com’era prima.'),T('Annulla'),'pri',()=>act(srvBase(sid)+'/optimize',{action:'undo'}).then(paint)));
      return;
    }
    v.innerHTML=`<div class="card"><h2>${T('Ottimizza il server')}</h2><p class="meta" style="margin-top:0">${T('Le stesse ottimizzazioni che abbiamo fatto a mano sulla PS4: meno lag dei mob, redstone più leggera, Java senza scatti. Scegli cosa applicare: prima faccio una copia, e puoi annullare.')}</p>
      ${r.done?`<div class="note">${I.check} ${esc(r.done.map(T).join(' · '))}</div>`:''}
      ${!r.supported_yaml?`<div class="note">${T('Per questo tipo di server posso ottimizzare solo Java e memoria.')}</div>`:''}
      ${r.items.map(i=>`<label class="check opt ${i.done?'done':''}"><input type="checkbox" data-o="${esc(i.id)}" ${i.on&&!i.done?'checked':''} ${i.found?'':'disabled'}><span><b>${esc(T(i.title))}</b>${i.done?` <span class="tag">${T('già fatto')}</span>`:''}<small>${esc(T(i.why))}</small><small>${esc(i.file)}: ${i.found?esc(String(i.current))+' → '+esc(String(i.value)):T('impostazione non trovata (si crea al primo avvio)')}</small></span></label>`).join('')}
      <button class="btn pri wide" id="oa" style="margin-top:10px">${I.check}${T('Applica le scelte')}</button>
      ${r.undo?`<button class="btn wide" id="ou" style="margin-top:10px">${I.restart}${T("Annulla l'ultima ottimizzazione")}</button>`:''}
      <p class="meta">${T('Le modifiche valgono dal prossimo riavvio del server.')}</p></div>`;
    $('#oa').onclick=()=>{const ids=$$('[data-o]:checked',v).map(c=>c.dataset.o);if(!ids.length)return toast(T('Non hai scelto niente'));
      act(srvBase(sid)+'/optimize',{ids},T('Ottimizzato: riavvia il server')).then(paint)};
    const u=$('#ou');u&&(u.onclick=()=>confirm2(T('Annullare?'),T('Rimetto i file e le opzioni Java com\'erano prima dell\'ultima ottimizzazione.'),T('Annulla'),'pri',()=>act(srvBase(sid)+'/optimize',{action:'undo'}).then(paint)));
  };
  api(srvBase(sid)+'/optimize').then(paint).catch(e=>v.innerHTML=`<div class="card empty">${esc(e.message)}</div>`);
}

/* ---------- punti di ripristino ---------- */
function snapshotsView(v,sid){
  const load=()=>api(srvBase(sid)+'/snapshots').then(r=>{
    v.innerHTML=`<div id="jobs"></div><div class="card"><h2>${T('Punti di ripristino')}</h2><p class="meta" style="margin-top:0">${T('Prima di ogni aggiornamento di Paper o dei plugin salvo plugin, configurazioni e jar del server (non il mondo). Se dopo un aggiornamento il server non parte, torni indietro qui.')}</p>
      ${r.snapshots.length?r.snapshots.map(s=>`<button class="list-row" data-sn="${esc(s.name)}">${I.restart}<span class="grow"><b>${fmtT(s.t)}</b><span class="sub">${esc(T(s.reason||''))}</span><span class="sub">${esc(s.version||'')}${s.build?' · build '+esc(String(s.build)):''} · ${T('{0} plugin',s.files)} · ${fmtB(s.size)}</span></span></button>`).join(''):`<div class="empty">${T('Ancora nessuno: si crea da solo al prossimo aggiornamento')}</div>`}
      <button class="btn wide" id="snn" style="margin-top:10px">${I.plus}${T('Crea un punto adesso')}</button></div>`;
    $('#snn').onclick=()=>act(srvBase(sid)+'/snapshots',{action:'create'},T('Punto di ripristino creato')).then(load);
    $$('[data-sn]',v).forEach(b=>b.onclick=()=>{const s=r.snapshots.find(x=>x.name===b.dataset.sn);
      confirm2(T('Tornare a questo punto?'),T('Rimetto plugin, configurazioni e versione del server come erano il {0}. I plugin aggiunti dopo li sposto da parte, il mondo non cambia. Il server deve essere spento.',fmtT(s.t)),T('Torna indietro'),'pri',
        ()=>act(srvBase(sid)+'/snapshots',{name:s.name}).then(x=>waitJob(x.job,load)))});
  });
  jobsBox(['restore']);load();
}

/* ---------- mondi ---------- */
function worldsView(v,sid){
  const B=srvBase(sid)+'/worlds';
  const soul=A.srv.type==='soulshale';
  const load=()=>api(B).then(r=>{
    v.innerHTML=`<div id="jobs"></div><div class="card"><h2>${T('Mondi')}</h2>${soul?`<p class="meta">${T('Soulshale carica i mondi extra insieme al principale: si configurano in soulshale.toml e non sostituiscono il mondo attivo.')}</p>`:''}${r.worlds.map(w=>`<button class="list-row" data-w="${esc(w.name)}">${I.map}<span class="grow"><b>${esc(w.name)}</b><span class="sub">${w.extra?T('Mondo extra · {0} · generatore {1}',w.environment,w.generator):w.missing?T('si crea al prossimo avvio'):fmtB(w.size)+(w.dims.length?' · '+T('con Nether e End'):'')}</span></span>${w.current?`<span class="tag">${T('attivo')}</span>`:''}</button>`).join('')}
      <div class="grid2" style="margin-top:12px"><button class="btn" id="wnew">${I.plus}${T(soul?'Mondo extra':'Mondo nuovo')}</button><label class="btn">${I.up}${T('Carica uno zip')}<input type="file" id="wup" accept=".zip" hidden></label></div>
      <div id="wupl"></div><p class="meta">${T(soul?'Il nuovo mondo extra viene caricato al prossimo riavvio.':'Il cambio di mondo vale dal prossimo riavvio. Il mondo vecchio resta salvato: puoi tornarci quando vuoi.')}</p></div>`;
    $('#wnew').onclick=()=>sheet(`<h3>${T('Mondo nuovo')}</h3><form id="wnf"><label class="f"><span>${T('Nome della cartella')}</span><input type="text" id="wnn" placeholder="mondo_nuovo" autocapitalize="off" required></label>
      <label class="f"><span>${T('Seed (facoltativo)')}</span><input type="text" id="wns" autocapitalize="off"></label>${soul?`<div class="grid2"><label class="f"><span>${T('Ambiente')}</span><select id="we"><option value="normal">${T('Normale')}</option><option value="nether">Nether</option><option value="the_end">End</option></select></label><label class="f"><span>${T('Generatore')}</span><select id="wg"><option>normal</option><option>flat</option><option>void</option><option>amplified</option><option>large_biomes</option></select></label></div><label class="check"><input type="checkbox" id="ws" checked><span>${T('Genera strutture')}</span></label>`:''}<div class="grid2"><button type="button" class="btn" data-close>${T('Annulla')}</button><button class="btn pri">${T('Crea')}</button></div></form>`,el=>{
      el.querySelector('#wnf').onsubmit=e=>{e.preventDefault();const body={action:soul?'extra-new':'new',name:el.querySelector('#wnn').value.trim(),seed:el.querySelector('#wns').value.trim()};if(soul){body.environment=el.querySelector('#we').value;body.generator=el.querySelector('#wg').value;body.structures=el.querySelector('#ws').checked}act(B,body,T('Fatto: riavvia il server per generarlo')).then(()=>{closeSheet();load()})}});
    $('#wup').onchange=e=>{const f=e.target.files[0];if(!f)return;const box=$('#wupl'),name=f.name.replace(/\.zip$/i,'').replace(/[^\w-]/g,'_').slice(0,40)||'mondo';
      const x=new XMLHttpRequest();x.open('POST',`${srvBase(sid)}/files/upload?path=&name=${enc('.astral-'+f.name.replace(/[^\w.-]/g,'_'))}`);x.setRequestHeader('X-Astral','1');
      x.upload.onprogress=ev=>{if(ev.total)box.innerHTML=meter(T('Carico {0}',f.name),100*ev.loaded/ev.total,Math.round(100*ev.loaded/ev.total)+'%')};
      x.onload=()=>{box.innerHTML='';if(x.status!==200)return toast(T('Caricamento non riuscito'));
        act(B,{action:'import',zip:'.astral-'+f.name.replace(/[^\w.-]/g,'_'),name}).then(r=>waitJob(r.job,load))};
      x.onerror=()=>{box.innerHTML='';toast(T('Caricamento interrotto'))};x.send(f)};
    $$('[data-w]',v).forEach(b=>b.onclick=()=>{const w=r.worlds.find(x=>x.name===b.dataset.w);if(w.extra){sheet(`<h3>${esc(w.name)}</h3><p>${T('Mondo extra Soulshale: {0}, generatore {1}. È caricato insieme al mondo principale.',w.environment,w.generator)}</p><div class="grid2"><button class="btn" id="wex">${I.down}${T('Scarica come zip')}</button><button class="btn bad" id="wdel">${T('Rimuovi mondo extra')}</button></div><button class="btn wide" data-close style="margin-top:10px">${T('Chiudi')}</button>`,el=>{el.querySelector('#wex').onclick=()=>{closeSheet();act(B,{action:'export',name:w.name}).then(x=>waitJob(x.job,j=>{location.href=`${B}/download?f=${enc(j.result)}`}))};el.querySelector('#wdel').onclick=()=>confirm2(T('Rimuovere il mondo {0}?',w.name),T('Elimino i dati del mondo extra e la sua sezione da soulshale.toml. Soulshale deve essere spento.'),T('Rimuovi'),'bad',()=>act(B,{action:'delete',name:w.name},T('Mondo rimosso')).then(()=>{closeSheet();load()}))});return}
      sheet(`<h3>${esc(w.name)}</h3><p>${w.current?T('È il mondo attivo.'):T('Salvato, non attivo.')}</p><div style="display:grid;gap:10px">
        ${w.current?'':`<button class="btn pri" id="wsw">${T('Usa questo mondo')}</button>`}
        ${w.missing?'':`<button class="btn" id="wex">${I.down}${T('Scarica come zip')}</button>`}
        ${w.current?'':`<button class="btn bad" id="wdel">${T('Elimina')}</button>`}<button class="btn" data-close>${T('Chiudi')}</button></div>`,el=>{
        const q=id=>el.querySelector(id);
        q('#wsw')&&(q('#wsw').onclick=()=>act(B,{action:'switch',name:w.name},T('Fatto: vale dal prossimo riavvio')).then(()=>{closeSheet();load()}));
        q('#wex')&&(q('#wex').onclick=()=>{closeSheet();act(B,{action:'export',name:w.name}).then(r=>waitJob(r.job,j=>{location.href=`${B}/download?f=${enc(j.result)}`}))});
        q('#wdel')&&(q('#wdel').onclick=()=>confirm2(T('Eliminare {0}?',w.name),T('Il mondo sparisce per sempre (anche Nether ed End). Se ti serve, scaricalo prima.'),T('Elimina'),'bad',()=>act(B,{action:'delete',name:w.name},T('Eliminato')).then(load)))})});
  });
  jobsBox(['world']);load();
}

/* ---------- ricerca nei log ---------- */
function logsView(v,sid){
  v.innerHTML=`<div class="card"><h2>${T('Cerca nei log')}</h2><form id="lf"><label class="f"><span>${T('Parola o frase')}</span><input type="search" id="lq" placeholder="${T('es. diamanti')}"></label>
    <div class="grid2"><label class="f"><span>${T('Giocatore')}</span><input type="text" id="lp" maxlength="16" autocapitalize="off"></label><label class="f"><span>${T('Tipo')}</span><select id="lk"><option value="">${T('Tutto')}</option><option value="chat">${T('Chat')}</option><option value="join">${T('Entrate e uscite')}</option><option value="error">${T('Errori e avvisi')}</option></select></label></div>
    <div class="grid2"><label class="f"><span>${T('Dal giorno')}</span><input type="date" id="lfrom"></label><label class="f"><span>${T('Al giorno')}</span><input type="date" id="lto"></label></div>
    <button class="btn pri wide">${T('Cerca')}</button></form><p class="meta" id="linfo"></p></div><div class="card" id="lres" hidden></div>`;
  api(srvBase(sid)+'/logs').then(d=>{$('#linfo').textContent=d.files?T('{0} file di log, dal {1} al {2}',d.files,d.first,d.last):T('Ancora nessun log')}).catch(()=>{});
  $('#lf').onsubmit=e=>{e.preventDefault();const q={q:$('#lq').value.trim(),player:$('#lp').value.trim(),kind:$('#lk').value,from:$('#lfrom').value,to:$('#lto').value};
    if(!q.q&&!q.player&&!q.kind)return toast(T('Scrivi cosa cercare'));
    const box=$('#lres');box.hidden=false;box.innerHTML=`<div class="empty"><span class="spin"></span></div>`;
    api(srvBase(sid)+'/logs?'+new URLSearchParams(q)).then(r=>{
      box.innerHTML=`<h2>${T('{0} risultati',r.hits.length)}${r.more?' <small>'+T('(mostro i primi)')+'</small>':''}</h2>`+(r.hits.length?r.hits.map(h=>`<div class="logline"><span class="tag">${esc(h.day)}</span> <code>${esc(h.line)}</code></div>`).join(''):`<div class="empty">${T('Niente trovato')}</div>`)})
      .catch(er=>box.innerHTML=`<div class="empty">${esc(er.message)}</div>`)};
}

/* ---------- votazioni ---------- */
function pollsView(v,sid){
  v.innerHTML=playerTabs(sid,'polls')+`<div id="pnow"></div><form class="card" id="pf"><h2>${T('Nuova votazione')}</h2>
    <label class="f"><span>${T('Domanda')}</span><input type="text" id="pq" maxlength="120" placeholder="${T('es. Giorno o notte?')}" required></label>
    <div id="popts">${[1,2].map(i=>`<label class="f"><span>${T('Risposta {0}',i)}</span><input type="text" class="popt" maxlength="40"></label>`).join('')}</div>
    <button type="button" class="btn sm" id="padd">${I.plus}${T('Altra risposta')}</button>
    <label class="f" style="margin-top:10px"><span>${T('Durata')}</span><select id="pmin">${[[1,'1 minuto'],[2,'2 minuti'],[5,'5 minuti'],[15,'15 minuti'],[60,'1 ora'],[1440,'1 giorno']].map(([m,l])=>`<option value="${m}" ${m===5?'selected':''}>${T(l)}</option>`).join('')}</select></label>
    <button class="btn pri wide">${T('Avvia la votazione')}</button><p class="meta">${T('Compare in chat: i giocatori votano toccando la risposta o scrivendo !vota 1, !vota 2…')}</p></form><div class="card" id="pold"></div>`;
  $('#padd').onclick=()=>{const n=$$('.popt',v).length;if(n>=6)return;$('#popts').insertAdjacentHTML('beforeend',`<label class="f"><span>${T('Risposta {0}',n+1)}</span><input type="text" class="popt" maxlength="40"></label>`)};
  const bar=(p)=>{const c=p.counts,tot=c.reduce((a,b)=>a+b,0)||1;return p.options.map((o,i)=>meter(o,100*c[i]/tot,T('{0} voti',c[i]))).join('')};
  const load=()=>api(srvBase(sid)+'/polls').then(r=>{const open=r.polls.find(p=>p.open);
    $('#pnow').innerHTML=open?`<div class="card"><h2>${esc(open.q)} <small>${T('chiude {0}',fmtT(open.ends))}</small></h2>${bar(open)}<p class="meta">${open.voters.length?T('Hanno votato: {0}',esc(open.voters.join(', '))):T('Ancora nessun voto')}</p><button class="btn wide" id="pcl">${T('Chiudi adesso')}</button></div>`:'';
    $('#pf').hidden=!!open;
    const old=r.polls.filter(p=>!p.open);
    $('#pold').innerHTML=`<h2>${T('Votazioni passate')}</h2>`+(old.length?old.map(p=>`<div class="pollold"><b>${esc(p.q)}</b> <span class="meta">${fmtT(p.ends)} · ${esc(p.by)}</span>${bar(p)}</div>`).join(''):`<div class="empty">${T('Ancora nessuna')}</div>`);
    const c=$('#pcl');c&&(c.onclick=()=>act(srvBase(sid)+'/polls',{action:'close'},T('Votazione chiusa')).then(load));
    if(!r.running&&!open)$('#pf').querySelector('.meta').textContent=T('Il server è spento: accendilo per fare una votazione.')});
  $('#pf').onsubmit=e=>{e.preventDefault();act(srvBase(sid)+'/polls',{q:$('#pq').value,options:$$('.popt',v).map(i=>i.value.trim()).filter(Boolean),minutes:+$('#pmin').value},T('Votazione avviata')).then(()=>{$('#pq').value='';$$('.popt',v).forEach(i=>i.value='');load()})};
  every(load,4000);
}

/* ---------- ponte Discord ---------- */
function bridgeView(v,sid){
  const B=srvBase(sid)+'/bridge';
  api(B).then(b=>{
    v.innerHTML=`<form class="card" id="bf"><h2>${T('Chat collegata a Discord')}</h2><p class="meta" style="margin-top:0">${T('Quello che scrivete in gioco compare in un canale Discord, e quello che scrivete nel canale compare in gioco.')}</p>
      <label class="check"><input type="checkbox" id="ben" ${b.enabled?'checked':''}><span>${T('Collegamento attivo')}</span></label>
      <label class="f"><span>${T('Token del bot')}</span><input type="password" id="btok" autocomplete="off" placeholder="${b.token?T('salvato: lascia vuoto per non cambiarlo'):T('incolla qui il token')}"></label>
      <label class="f"><span>${T('ID del canale')}</span><input type="text" id="bch" inputmode="numeric" value="${esc(b.channel)}" placeholder="123456789012345678"></label>
      <div class="grid2"><button type="button" class="btn" id="btest">${T('Prova')}</button><button class="btn pri">${T('Salva')}</button></div>
      ${b.token?`<button type="button" class="btn wide bad" id="bfg" style="margin-top:10px">${T('Dimentica il token')}</button>`:''}</form>
      <div class="card"><h2>${T('Come si fa (una volta sola)')}</h2><ol class="meta steps">
        <li>${T('Vai su discord.com/developers/applications › New Application, dagli un nome.')}</li>
        <li>${T('Nella sezione Bot: Reset Token e copia il token. Più sotto attiva «Message Content Intent».')}</li>
        <li>${T('In OAuth2 › URL Generator spunta «bot», poi i permessi View Channels, Send Messages e Read Message History. Apri il link e aggiungi il bot al tuo server Discord.')}</li>
        <li>${T('In Discord: Impostazioni › Avanzate › Modalità sviluppatore. Poi tasto destro sul canale › Copia ID.')}</li>
        <li>${T('Incolla token e ID qui sopra, premi Prova e poi Salva.')}</li></ol><p class="meta">${T('Il token resta solo sul server: nessuno lo può rileggere dal pannello.')}</p></div>`;
    const body=()=>({enabled:$('#ben').checked,token:$('#btok').value.trim(),channel:$('#bch').value.trim()});
    $('#btest').onclick=()=>act(B,{...body(),action:'test'}).then(r=>toast(T('Funziona: il bot {0} ha scritto nel canale',r.bot)));
    $('#bf').onsubmit=e=>{e.preventDefault();act(B,body(),T('Salvato')).then(()=>bridgeView(v,sid))};
    const f=$('#bfg');f&&(f.onclick=()=>act(B,{...body(),enabled:false,forget:true},T('Token dimenticato')).then(()=>bridgeView(v,sid)));
  }).catch(e=>v.innerHTML=`<div class="card empty">${esc(e.message)}</div>`);
}

/* ---------- rete Velocity ---------- */
function networkView(v,sid){
  const B=srvBase(sid)+'/network';
  api(B).then(r=>{let order=[...r.order];
    const paint=()=>{const rows=[...order.map(id=>r.backends.find(b=>b.id===id)).filter(Boolean),...r.backends.filter(b=>!order.includes(b.id))];
      v.innerHTML=`<div class="card"><h2>${T('Rete di server')}</h2><p class="meta" style="margin-top:0">${T('Gli amici entrano da questo proxy (porta {0}) e con /server passano da un mondo all\'altro. Il primo della lista è quello dove arrivano.',r.port)}</p>
        ${rows.map(b=>`<div class="list-row">${I.box}<span class="grow"><b>${esc(b.name)}</b><span class="sub">/server ${esc(b.short)} · ${esc(typeName(b.type))} · ${T('porta {0}',b.port)}${b.same_port?' · '+T('stessa porta del proxy!'):''}${b.supported?'':' · '+T('serve Paper, Purpur o Soulshale')}</span></span>
          ${order.includes(b.id)&&order.indexOf(b.id)>0?`<button class="btn sm" data-up="${esc(b.id)}" aria-label="${T('Su')}">▲</button>`:''}
          <label class="switch"><input type="checkbox" data-bk="${esc(b.id)}" ${order.includes(b.id)?'checked':''} ${b.supported?'':'disabled'}><i></i></label></div>`).join('')||`<div class="empty">${T('Crea prima almeno un server Paper')}</div>`}
        <label class="check" style="margin-top:10px"><input type="checkbox" id="non" ${r.online?'checked':''}><span>${T('Solo account originali (online mode)')}<small>${T('Lascialo spento se ci sono amici con account non originali')}</small></span></label>
        <button class="btn pri wide" id="nap">${T('Applica')}</button>
        <p class="meta">${T('Applicando: imposto il proxy, attivo il collegamento sicuro (modern forwarding) sui server scelti e li metto in offline mode, così si entra solo passando dal proxy. Poi riavvia proxy e server. Dai al proxy la porta 25565 e agli altri porte diverse (25566, 25567…) che NON vanno aperte sul router.')}</p></div>`;
      $$('[data-bk]',v).forEach(c=>c.onchange=()=>{order=c.checked?[...order,c.dataset.bk]:order.filter(x=>x!==c.dataset.bk);paint()});
      $$('[data-up]',v).forEach(b=>b.onclick=()=>{const i=order.indexOf(b.dataset.up);[order[i-1],order[i]]=[order[i],order[i-1]];paint()});
      $('#nap').onclick=()=>act(B,{order,online:$('#non').checked}).then(x=>{r=x;order=[...x.order];paint();
        toast(x.result.missing.length?T('Fatto. Per {0} manca config/paper-global.yml: accendili una volta e premi di nuovo Applica.',x.result.missing.join(', ')):T('Fatto: riavvia il proxy e i server'))})};
    paint()}).catch(e=>v.innerHTML=`<div class="card empty">${esc(e.message)}</div>`);
}

/* ---------- registro attività ---------- */
const AUDIT_LABELS={'login':'Accesso','login:fail':'Password sbagliata','power:start':'Avvio','power:stop':'Spegnimento','power:restart':'Riavvio','power:kill':'Arresto forzato',
  'console':'Comando in console','files:write':'File modificato','files:delete':'File eliminato','files:upload':'File caricato','files:rename':'File rinominato',
  'settings':'Impostazioni cambiate','backup':'Backup','backup:restore':'Ripristino backup','plugin:install':'Plugin installato','plugins:update':'Plugin aggiornati',
  'server:create':'Server creato','server:delete':'Server eliminato','user':'Utente modificato','speedtest':'Speedtest','optimize:apply':'Ottimizzazione','optimize:undo':'Ottimizzazione annullata',
  'snapshot:restore':'Torna al punto di ripristino','bedrock:install':'Installazione Bedrock','world:switch':'Cambio mondo','world:new':'Mondo nuovo','world:delete':'Mondo eliminato','world:import':'Mondo caricato',
  'network':'Rete di server','bridge':'Ponte Discord','poll:create':'Votazione','poll:close':'Votazione chiusa','inventory:clear':'Inventario svuotato','inventory:restore':'Inventario ripristinato','players':'Giocatori','logo':'Logo del pannello'};
const auditLabel=a=>T(AUDIT_LABELS[a]||AUDIT_LABELS[String(a).split(':')[0]]||a);
function auditList(entries,servers){return entries.length?entries.map(e=>`<div class="list-row">${avatar(e.user||'?')}<span class="grow"><b>${esc(e.user)}</b> · ${esc(auditLabel(e.action))}${e.server?` <span class="tag">${esc((servers.find(s=>s.id===e.server)||{name:e.server}).name)}</span>`:''}<span class="sub">${fmtT(e.t)}${e.ip?' · '+esc(e.ip):''}</span>${e.detail?`<span class="sub"><code>${esc(String(e.detail).slice(0,200))}</code></span>`:''}</span></div>`).join(''):`<div class="empty">${T('Niente trovato')}</div>`}
function auditAdmin(v,top){
  let F={user:'',server:'',q:'',kind:''},last=[],before=0,S=[];
  const load=(more)=>api('/api/audit?'+new URLSearchParams({...F,before:more?before:0})).then(r=>{S=r.servers;
    if(!$('#af')){v.innerHTML=top+`<div class="card"><h2>${T('Registro attività')}</h2><form id="af" class="grid2"><select id="au"><option value="">${T('Tutti gli utenti')}</option>${r.users.map(u=>`<option>${esc(u)}</option>`).join('')}</select>
      <select id="as"><option value="">${T('Tutti i server')}</option>${r.servers.map(s=>`<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('')}</select>
      <select id="ak"><option value="">${T('Tutte le azioni')}</option>${[['power','Accensioni e spegnimenti'],['console','Comandi'],['files','File'],['settings','Impostazioni'],['plugin','Plugin'],['backup','Backup'],['login','Accessi'],['user','Utenti']].map(([k,l])=>`<option value="${k}">${T(l)}</option>`).join('')}</select>
      <input type="search" id="aq" placeholder="${T('Cerca')}"></form><div id="al"></div><button class="btn wide" id="amore" style="margin-top:10px">${T('Più vecchie')}</button></div>`;
      const ch=()=>{F={user:$('#au').value,server:$('#as').value,kind:$('#ak').value,q:$('#aq').value.trim()};load()};
      ['#au','#as','#ak'].forEach(i=>$(i).onchange=ch);let tm;$('#aq').oninput=()=>{clearTimeout(tm);tm=setTimeout(ch,350)};$('#amore').onclick=()=>load(true)}
    last=more?last.concat(r.entries):r.entries;before=last.length?last[last.length-1].t:0;
    $('#al').innerHTML=auditList(last,S);$('#amore').hidden=r.entries.length<150});
  return load();
}
function activityView(v,sid){
  api(srvBase(sid)+'/audit').then(r=>{v.innerHTML=`<div class="card"><h2>${T('Chi ha fatto cosa')}</h2>${auditList(r.entries,[{id:sid,name:A.srv.name}])}</div>`})
    .catch(e=>v.innerHTML=`<div class="card empty">${esc(e.message)}</div>`);
}

/* ---------- inventari ---------- */
const MC_ICON=id=>{const c=[...id].reduce((a,ch)=>(a*31+ch.charCodeAt(0))%360,7);return `hsl(${c} 55% 55%)`};
function itemCell(it){if(!it)return '<div class="slot"></div>';
  const nm=it.name||it.id.replace(/_/g,' '),e=Object.entries(it.ench||{});
  return `<div class="slot full" title="${esc(nm+(e.length?' ('+e.map(([k,l])=>k.replace(/_/g,' ')+' '+l).join(', ')+')':''))}"><i style="background:${MC_ICON(it.id)}"></i><span>${esc(nm.slice(0,14))}</span>${it.count>1?`<b>${it.count}</b>`:''}${e.length?'<em>✦</em>':''}</div>`}
function showInventory(sid,uuid,name){
  const B=srvBase(sid)+'/inventory';
  sheet(`<h3>${esc(name)}</h3><div id="invb"><div class="empty"><span class="spin"></span></div></div>`,null,true);
  const load=()=>api(B+'?uuid='+enc(uuid)).then(p=>{const S=p.slots||{},g=i=>S[i];
    const armor=[103,102,101,100].map(i=>itemCell(g(i))).join('')+itemCell(g(-106));
    const ender=Array.from({length:27},(_,i)=>itemCell((p.ender||{})[i])).join('');
    $('#invb').innerHTML=`<div class="statgrid"><div><b>${p.health}/20</b><span>${T('Salute')}</span></div><div><b>${p.food}/20</b><span>${T('Fame')}</span></div><div><b>${p.xp}</b><span>${T('Livello')}</span></div><div><b>${esc(T(p.mode))}</b><span>${T('Modalità')}</span></div></div>
      <p class="meta">${T('Posizione: {0} nel {1}',p.pos.map(Math.round).join(' '),esc(p.dim))} · ${p.online?T('online: dati di adesso'):T('salvato {0}',fmtT(p.saved))} <button class="btn sm" id="itp">${I.copy}TP</button></p>
      <div class="section-title">${T('Armatura e seconda mano')}</div><div class="inv armor">${armor}</div>
      <div class="section-title">${T('Inventario')}</div><div class="inv">${Array.from({length:27},(_,i)=>itemCell(g(i+9))).join('')}</div>
      <div class="inv hotbar">${Array.from({length:9},(_,i)=>itemCell(g(i))).join('')}</div>
      <div class="section-title">${T('Ender chest')}</div><div class="inv">${ender}</div>
      ${can('players')?`<div class="grid2" style="margin-top:14px"><button class="btn bad" data-cl="inventory">${T("Svuota l'inventario")}</button><button class="btn bad" data-cl="ender">${T("Svuota l'ender chest")}</button></div>
      ${can('backups')?`<button class="btn wide" id="irs" style="margin-top:10px">${I.restart}${T('Ripristina da un backup')}</button>`:''}`:''}
      <button class="btn wide" style="margin-top:10px" data-close>${T('Chiudi')}</button>`;
    $('#itp').onclick=()=>copyText(`/tp @s ${p.pos.join(' ')}`).then(()=>toast(T('Comando copiato')));
    $$('[data-cl]').forEach(b=>b.onclick=()=>confirm2(T('Svuotare?'),T('Gli oggetti di {0} spariscono. Puoi recuperarli solo da un backup.',name),T('Svuota'),'bad',()=>act(B,{uuid,action:'clear',what:b.dataset.cl},T('Svuotato')).then(()=>showInventory(sid,uuid,name))));
    const rs=$('#irs');rs&&(rs.onclick=()=>api(srvBase(sid)+'/backups').then(r=>sheet(`<h3>${T('Ripristina {0}',esc(name))}</h3><p>${T('Rimetto inventario, ender chest e posizione com\'erano nel backup. Il giocatore deve essere offline.')}</p>
      ${r.backups.slice(0,20).map(b=>`<button class="list-row" data-bk="${esc(b.name)}">${I.box}<span class="grow"><b>${fmtT(b.time)}</b><span class="sub">${fmtB(b.size)}</span></span></button>`).join('')||`<div class="empty">${T('Nessun backup')}</div>`}<button class="btn wide" data-close>${T('Annulla')}</button>`,el=>
      $$('[data-bk]',el).forEach(x=>x.onclick=()=>act(B,{uuid,action:'restore',backup:x.dataset.bk},T('Inventario ripristinato')).then(()=>showInventory(sid,uuid,name))),true)));
  }).catch(e=>$('#invb').innerHTML=`<div class="empty">${esc(e.message)}</div><button class="btn wide" data-close>${T('Chiudi')}</button>`);
  load();
}

/* ---------- hardware e speedtest (amministrazione) ---------- */
function hwAdmin(v,top){
  v.innerHTML=top+`<div id="jobs"></div><div class="card"><h2>${T('Macchina')}</h2><div id="hwm"><span class="spin"></span></div></div>
    <div class="card"><h2>${T('Andamento')}</h2><div class="chips"><button class="chip" data-m="0" aria-pressed="true">${T('Temperatura')}</button><button class="chip" data-m="1" aria-pressed="false">CPU</button><button class="chip" data-m="2" aria-pressed="false">${T('Disco')}</button><span style="flex:1"></span><button class="chip" data-r="6" aria-pressed="true">${T('6 ore')}</button><button class="chip" data-r="24" aria-pressed="false">${T('24 ore')}</button></div><svg class="chart" id="chart"></svg><div class="meta" id="chartnote"></div></div>
    <div class="card"><h2>${T('Velocità di Internet')}</h2><p class="meta" style="margin-top:0">${T('Misura dalla macchina del server (non dal tuo telefono), verso Cloudflare. Usa circa 300 MB di traffico.')}</p><div id="spl"></div><button class="btn pri wide" id="spgo">${T('Fai uno speedtest')}</button></div>`;
  let hist=[];const go=bindChart(v,()=>hist,[{idx:1,unit:'°',min:40,fmt:x=>x.toFixed(0)+' °C'},{idx:2,unit:'%',min:10,fmt:x=>x.toFixed(0)+'%'},{idx:3,unit:'',min:1,fmt:x=>x.toFixed(1)+' MB/s'}]);
  const sp=()=>api('/api/speedtest').then(r=>{const h=r.history.slice().reverse();
    $('#spl').innerHTML=h.length?`<div class="statgrid"><div><b>${h[0].down}</b><span>Mbps ↓</span></div><div><b>${h[0].up}</b><span>Mbps ↑</span></div><div><b>${h[0].ping}</b><span>ms ping</span></div><div><b>${h[0].jitter}</b><span>ms jitter</span></div></div>
      <p class="meta">${T('Ultimo: {0}',fmtT(h[0].t))}</p>${h.length>1?`<details><summary>${T('Storico ({0})',h.length)}</summary>${h.map(x=>`<div class="list-row"><span class="grow">${fmtT(x.t)}</span><span class="meta">↓ ${x.down} · ↑ ${x.up} · ${x.ping} ms</span></div>`).join('')}</details>`:''}`:`<div class="empty">${T('Ancora nessuna misura')}</div>`});
  $('#spgo').onclick=()=>act('/api/speedtest',{},T('Speedtest avviato: ci vuole circa un minuto')).then(r=>waitJob(r.job,sp));
  every(()=>api('/api/hw').then(h=>{hist=h.hist;go();const avg=h.cores.length?h.cores.reduce((a,b)=>a+b,0)/h.cores.length:0;
    $('#hwm').innerHTML=`${h.temp!=null?meter(T('Temperatura'),h.temp/(h.hot+10)*100,h.temp.toFixed(0)+' °C'+(h.temp>=h.hot?' · '+T('troppo calda!'):'')):`<p class="meta">${T('Temperatura non disponibile su questa macchina')}</p>`}
      ${h.fan!=null?`<p class="meta">${T('Ventola: {0}',h.fan)}</p>`:''}
      ${meter(T('CPU (media {0} core)',h.cores.length),avg,avg.toFixed(0)+'%')}
      <div class="cores">${h.cores.map((c,i)=>`<div title="Core ${i}"><b style="height:${Math.max(2,c).toFixed(0)}%"></b></div>`).join('')}</div>
      <p class="meta">${T('Disco: lettura {0}/s · scrittura {1}/s',h.disk_r.toFixed(1)+' MB',h.disk_w.toFixed(1)+' MB')}</p>
      ${h.temps&&h.temps.length>1?`<p class="meta">${h.temps.map(x=>esc(x.name)+' '+x.c.toFixed(0)+' °C').join(' · ')}</p>`:''}
      <p class="meta">${T('Se supera {0} °C ti avviso (anche su Discord e sul telefono).',h.hot)}</p>`}).catch(()=>{}),5000);
  jobsBox(['speedtest']);sp();
}

/* ---------- logo e tema ---------- */
function logoCard(){return `<div class="card"><h2>${T('Logo del pannello')}</h2><p class="meta" style="margin-top:0">${T('Compare al posto del blocco nella pagina di login e in alto. Un\'immagine quadrata, la riduco io.')}</p>
  ${A.me.logo?`<img class="logoprev" alt="" src="/logo.png?v=${A.me.logo}">`:''}<div class="grid2"><label class="btn">${I.up}${T('Scegli immagine')}<input type="file" id="lgf" accept="image/*" hidden></label>${A.me.logo?`<button class="btn bad" id="lgx">${T('Togli')}</button>`:''}</div></div>`}
function bindLogo(v){const f=$('#lgf',v);f&&(f.onchange=async e=>{const file=e.target.files[0];if(!file)return;
    try{const img=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(new Error(T('Immagine non leggibile')));i.src=URL.createObjectURL(file)});
      const c=document.createElement('canvas');c.width=c.height=256;const s=Math.min(img.width,img.height),x=c.getContext('2d');
      x.drawImage(img,(img.width-s)/2,(img.height-s)/2,s,s,0,0,256,256);
      await act('/api/logo',{png:c.toDataURL('image/png')},T('Logo salvato'));A.me.logo=Date.now();paintLogo();render()}catch(er){toast(er.message)}});
  const x=$('#lgx',v);x&&(x.onclick=()=>act('/api/logo',{remove:true},T('Logo tolto')).then(()=>{A.me.logo=0;location.reload()}))}
function paintLogo(){const on=A.me?A.me.logo:null;
  const set=src=>$$('svg.block, img.logo').forEach(el=>{if(el.closest('.srv,.hero'))return;const im=document.createElement('img');im.className='block logo';im.alt='';im.src=src;el.replaceWith(im)});
  if(on)return set('/logo.png?v='+on);
  if(on===null){const t=new Image();t.onload=()=>set('/logo.png');t.src='/logo.png?probe='+Date.now()}}
function themeCard(){const th=L.theme;return `<div class="section-title">${T('Tema')}</div><div class="chips">${[['auto','Automatico'],['light','Chiaro'],['dark','Scuro']].map(([k,l])=>`<button class="chip" data-theme-set="${k}" aria-pressed="${k===th}">${T(l)}</button>`).join('')}</div>
  <div class="section-title">${T('Colore personalizzato')}</div><input type="range" id="huer" min="0" max="359" value="${L.hue}" class="huer" aria-label="${T('Colore personalizzato')}">`}
function bindTheme(v){$$('[data-theme-set]',v).forEach(b=>b.onclick=()=>{L.setTheme(b.dataset.themeSet);$$('[data-theme-set]',v).forEach(x=>x.setAttribute('aria-pressed',x===b))});
  const r=$('#huer',v);r&&(r.oninput=()=>{L.setHue(+r.value);$$('[data-acc]',v).forEach(x=>x.setAttribute('aria-pressed','false'))})}

/* ---------- modpack (creazione) ---------- */
function modpackPicker(box){
  box.innerHTML=`<label class="f"><span>${T('Cerca un modpack su Modrinth')}</span><input type="search" id="mpq" placeholder="${T('es. Cobblemon, Better MC, All of Fabric')}"></label><div id="mpl"></div><div id="mpv"></div>
    <p class="meta">${T('I modpack di CurseForge non si possono scaricare in automatico (serve una chiave di CurseForge): cerca la versione Modrinth dello stesso modpack.')}</p>`;
  let tm;const find=()=>api('/api/modpacks?q='+enc($('#mpq').value.trim())).then(r=>{$('#mpl').innerHTML=r.hits.map(h=>`<button type="button" class="list-row" data-mp="${esc(h.slug)}" data-t="${esc(h.title)}">${h.icon?`<img class="mpicon" alt="" src="${esc(h.icon)}">`:I.box}<span class="grow"><b>${esc(h.title)}</b><span class="sub">${esc(h.desc.slice(0,110))}</span><span class="sub">${esc(h.loaders.join(', '))} · ${esc(h.versions.join(', '))} · ${T('{0} download',h.downloads.toLocaleString(L.locale()))}</span></span></button>`).join('')||`<div class="empty">${T('Niente trovato')}</div>`;
    $$('[data-mp]',box).forEach(b=>b.onclick=()=>pick(b.dataset.mp,b.dataset.t))}).catch(e=>$('#mpl').innerHTML=`<div class="empty">${esc(e.message)}</div>`);
  const pick=(slug,title)=>{box.dataset.project=slug;box.dataset.title=title;$('#mpl').innerHTML=`<div class="list-row">${I.check}<span class="grow"><b>${esc(title)}</b></span><button type="button" class="btn sm" id="mpch">${T('Cambia')}</button></div>`;
    $('#mpch').onclick=()=>{delete box.dataset.project;$('#mpv').innerHTML='';find()};
    $('#mpv').innerHTML=`<label class="f"><span>${T('Versione del modpack')}</span><select id="mpver"><option>${T('Carico…')}</option></select></label>`;
    api('/api/modpacks?project='+enc(slug)).then(r=>{$('#mpver').innerHTML=r.versions.map(x=>`<option value="${esc(x.id)}">${esc(x.name)} · MC ${esc(x.mc.join(', '))} · ${esc(x.loaders.join(', '))}</option>`).join('')||`<option value="">${T('Nessuna versione per server')}</option>`})};
  $('#mpq').oninput=()=>{clearTimeout(tm);tm=setTimeout(find,400)};find();
}

/* ---------- editor avanzato ---------- */
const ED_RULES={
  yaml:[[/(#.*)$/gm,'cm'],[/^(\s*-?\s*)([\w.\-"' ]+?)(:)(?=\s|$)/gm,'key'],[/\b(true|false|null|yes|no|on|off)\b/gi,'kw'],[/(-?\b\d+(\.\d+)?\b)/g,'num'],[/("[^"\n]*"|'[^'\n]*')/g,'str']],
  json:[[/("(?:[^"\\\n]|\\.)*")(\s*:)/g,'key'],[/("(?:[^"\\\n]|\\.)*")/g,'str'],[/\b(true|false|null)\b/g,'kw'],[/(-?\b\d+(\.\d+)?([eE][+-]?\d+)?\b)/g,'num']],
  properties:[[/^(\s*[#!].*)$/gm,'cm'],[/^(\s*[^=:#!\s][^=:]*?)(\s*[=:])/gm,'key'],[/\b(true|false)\b/g,'kw'],[/(-?\b\d+\b)/g,'num']],
  toml:[[/(#.*)$/gm,'cm'],[/^(\s*\[[^\]\n]+\])/gm,'kw'],[/^(\s*[\w.\-"]+)(\s*=)/gm,'key'],[/("[^"\n]*"|'[^'\n]*')/g,'str'],[/\b(true|false)\b/g,'kw'],[/(-?\b\d+(\.\d+)?\b)/g,'num']]};
const edLang=n=>/\.ya?ml$/i.test(n)?'yaml':/\.(json|mcmeta)$/i.test(n)?'json':/\.(properties|cfg|conf|ini|lang)$/i.test(n)?'properties':/\.toml$/i.test(n)?'toml':'';
function highlight(text,lang){
  const lines=text.split('\n');if(text.length>400000||!ED_RULES[lang])return esc(text)+'\n';
  return lines.map(l=>{const marks=[];
    for(const [re,cls] of ED_RULES[lang]){re.lastIndex=0;let m;while((m=re.exec(l))){if(!m[0]){re.lastIndex++;continue}
      const grp=m[1]!==undefined?m[1]:m[0],start=m.index+m[0].indexOf(grp),end=start+grp.length;
      if(!marks.some(k=>start<k[1]&&end>k[0]))marks.push([start,end,cls])}}
    marks.sort((a,b)=>a[0]-b[0]);let out='',p=0;for(const [s,e,c] of marks){out+=esc(l.slice(p,s))+`<span class="h-${c}">${esc(l.slice(s,e))}</span>`;p=e}
    return out+esc(l.slice(p))}).join('\n')+'\n'}
function validate(text,lang){
  if(lang==='json'){try{JSON.parse(text);return null}catch(e){const m=/position (\d+)/.exec(e.message);const line=m?text.slice(0,+m[1]).split('\n').length:0;return {line,msg:T('JSON non valido')+': '+e.message}}}
  if(lang==='yaml'){const L2=text.split('\n');let block=-1,flow=0;
    for(let i=0;i<L2.length;i++){const l=L2[i];if(!l.trim()||/^\s*#/.test(l))continue;
      if(/^\s*\t/.test(l))return {line:i+1,msg:T('YAML: usa gli spazi, non il tasto Tab')};
      const ind=l.match(/^ */)[0].length;
      if(block>=0&&ind>block)continue;block=-1;
      if(flow){flow+=(l.match(/[[{]/g)||[]).length-(l.match(/[\]}]/g)||[]).length;continue}
      const t=l.trim().replace(/^-\s*/,'');
      if(t&&!/^[^#]*?:(\s|$)/.test(t)&&!/^["'[{]/.test(t)&&!/^-/.test(l.trim())&&!/^---|^\.\.\./.test(t))return {line:i+1,msg:T('YAML: a questa riga manca «chiave: valore»')};
      const v=t.replace(/^[^:]*:\s*/,'');
      if(/^["']/.test(v)&&!new RegExp('^'+v[0]+'.*'+v[0]+'\\s*(#.*)?$').test(v))return {line:i+1,msg:T('YAML: virgolette non chiuse')};
      if(/[|>][+-]?\s*$/.test(t))block=ind;
      if(/^[[{]/.test(v))flow=(v.match(/[[{]/g)||[]).length-(v.match(/[\]}]/g)||[]).length}
    return null}
  if(lang==='properties'){const L2=text.split('\n');for(let i=0;i<L2.length;i++){const l=L2[i].trim();if(l&&!/^[#!]/.test(l)&&!/[=:]/.test(l))return {line:i+1,msg:T('Manca «=» in questa riga')}}return null}
  if(lang==='toml'){const L2=text.split('\n');for(let i=0;i<L2.length;i++){const l=L2[i].trim();if(!l||l[0]==='#')continue;
    if(l[0]==='['){if(!/^\[\[?[^\]]+\]\]?\s*(#.*)?$/.test(l))return {line:i+1,msg:T('TOML: sezione scritta male')};continue}
    if(!/=/.test(l)&&!/^["'\]},]/.test(l))return {line:i+1,msg:T('Manca «=» in questa riga')}}return null}
  return null}
function codeEditor(el,text,name){
  const lang=edLang(name);
  el.innerHTML=`<div class="ed"><pre class="ed-num" aria-hidden="true"></pre><div class="ed-wrap"><pre class="ed-hl" aria-hidden="true"></pre><textarea class="ed-ta" spellcheck="false" autocapitalize="off" autocomplete="off" wrap="off"></textarea></div></div><div class="ed-bar"><span class="tag">${lang||T('testo')}</span><span id="ederr" class="ed-err"></span></div>`;
  const ta=el.querySelector('.ed-ta'),hl=el.querySelector('.ed-hl'),num=el.querySelector('.ed-num'),err=el.querySelector('#ederr');ta.value=text;
  let tm;const paint=()=>{hl.innerHTML=highlight(ta.value,lang);num.textContent=Array.from({length:ta.value.split('\n').length},(_,i)=>i+1).join('\n');
    clearTimeout(tm);tm=setTimeout(()=>{const e=validate(ta.value,lang);err.textContent=e?(e.line?T('Riga {0}: ',e.line):'')+e.msg:lang?'✓ '+T('Nessun errore'):'';err.className='ed-err'+(e?' bad':'')},300)};
  ta.oninput=paint;ta.onscroll=()=>{hl.scrollTop=ta.scrollTop;hl.scrollLeft=ta.scrollLeft;num.scrollTop=ta.scrollTop};
  ta.onkeydown=e=>{if(e.key==='Tab'&&!e.ctrlKey){e.preventDefault();const s=ta.selectionStart;ta.setRangeText('  ',s,ta.selectionEnd,'end');paint()}};
  paint();return {get value(){return ta.value},check:()=>validate(ta.value,lang),focus:()=>ta.focus()}}
}
