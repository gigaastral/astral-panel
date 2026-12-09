'use strict';
{
/* ---------- utilità ---------- */
const $=s=>document.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const enc=encodeURIComponent;
const ROWS=["PPPPPPPPPPPPPPPP","PpPPPPpPPPPPpPPP","PPPPPPPPPpPPPPPP","PPPpPPPPPPPPPPpP","PPPPPPPPPPPPPPPP","PDPPPDPPPPPDPPPP","DDPDDDDPDDDDDPDD","DDDDdDDDDDlDDDDD","DlDDDDDDdDDDDDdD","DDDDDlDDDDDDlDDD","DdDDDDDDDlDDDDDD","DDDDdDDDDDDDdDlD","DDlDDDDdDDDDDDDD","DDDDDDDDDDlDDdDD","DdDDDlDDDDDDDDDD","DDDDDDDDdDDDDDlD"];
const COL={P:'#ff5fa2',p:'#ffa0c8',D:'#964669',d:'#763252',l:'#be6c91'};
const BLOCK=ROWS.map((r,y)=>[...r].map((c,x)=>`<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${COL[c]}"/>`).join('')).join('');
const block=(cls='block')=>`<svg class="${cls}" viewBox="0 0 16 16" aria-hidden="true">${BLOCK}</svg>`;
$$('#login .block').forEach(e=>e.innerHTML=BLOCK);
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
  plus:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z"/></svg>',
  box:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 3h18v5H3zm1 7h16v11H4zm5 3v2h6v-2z"/></svg>',
  clock:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 2h8v2h2v2h2v4h2v4h-2v4h-2v2h-2v2H8v-2H6v-2H4v-4H2v-4h2V6h2V4h2zm3 4v7h5v-2h-3V6z"/></svg>',
  gear:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M10 2h4v3h2V3h2v4h3v4h-3v2h3v4h-3v4h-2v-2h-2v3h-4v-3H8v2H6v-4H3v-4h3v-2H3V7h3V3h2v2h2zm-1 7v6h6V9z"/></svg>',
  up:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M11 3h2v2h2v2h2v2h-4v8h-2V9H7V7h2V5h2zM4 19h16v2H4z"/></svg>',
  down:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M11 3h2v8h4v2h-2v2h-2v2h-2v-2H9v-2H7v-2h4zM4 19h16v2H4z"/></svg>',
};
const STATES={online:'Acceso',offline:'Spento',starting:'Si sta avviando',stopping:'Si sta fermando',crashed:'Arrestato per errore'};
const TYPES={paper:'Paper',vanilla:'Vanilla',fabric:'Fabric',purpur:'Purpur',custom:'Importato'};
const fmtB=b=>!b?'0 B':b>=1073741824?(b/1073741824).toFixed(1)+' GB':b>=1048576?(b/1048576).toFixed(0)+' MB':b>=1024?(b/1024).toFixed(0)+' KB':b+' B';
const fmtUp=s=>{const d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60);return d?`${d} g ${h} h`:h?`${h} h ${m} min`:`${m} min`};
const fmtT=t=>new Date(t*1000).toLocaleString('it-IT',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
const memB=m=>{const n=parseInt(m);return /G$/.test(m)?n*1073741824:n*1048576};
const store={get(k,d){try{return JSON.parse(localStorage.getItem('pinky.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('pinky.'+k,JSON.stringify(v))}catch{}}};

const A={me:null,timers:[],srv:null,sid:null,ov:null};
function every(fn,ms){fn();A.timers.push(setInterval(()=>{if(!document.hidden)fn()},ms))}
function clearTimers(){A.timers.forEach(clearInterval);A.timers=[]}

function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('show');clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove('show'),2800)}
async function api(path,body){
  const o=body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json','X-Pinky':'1'},body:JSON.stringify(body)};
  let r;try{r=await fetch(path,{credentials:'same-origin',...o})}catch{throw new Error('Pannello non raggiungibile')}
  if(r.status===401&&path!=='/api/login'){showLogin();throw new Error('Serve il login')}
  const j=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(j.error||('Errore '+r.status));
  return j;
}
const act=(p,b,ok)=>api(p,b).then(r=>{ok&&toast(ok);return r}).catch(e=>{toast(e.message);throw e});

/* ---------- finestre ---------- */
function sheet(html,bind,full){const i=$('#sheetin');i.className='in'+(full?' full':'');i.innerHTML=html;$('#sheet').classList.add('open');bind&&bind(i);const f=i.querySelector('[autofocus],input,select,textarea,button');f&&f.focus()}
function closeSheet(){$('#sheet').classList.remove('open')}
$('#sheet').addEventListener('click',e=>{if(e.target.id==='sheet'||e.target.closest('[data-close]'))closeSheet()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSheet()});
function confirm2(title,text,label,cls,fn){
  sheet(`<h3>${esc(title)}</h3><p>${esc(text)}</p><div class="grid2"><button class="btn" data-close>Annulla</button><button class="btn ${cls}" id="okb">${esc(label)}</button></div>`,
    el=>el.querySelector('#okb').onclick=()=>{closeSheet();fn()});
}
function ask(title,label,value,fn,hint=''){
  sheet(`<h3>${esc(title)}</h3>${hint?`<p>${esc(hint)}</p>`:''}<form id="af" style="display:grid;gap:12px"><input type="text" id="av" value="${esc(value)}" autocapitalize="off" required><div class="grid2"><button class="btn" type="button" data-close>Annulla</button><button class="btn pri">${esc(label)}</button></div></form>`,
    el=>{const i=el.querySelector('#av');i.select();el.querySelector('#af').onsubmit=e=>{e.preventDefault();closeSheet();fn(i.value.trim())}});
}

/* ---------- login ---------- */
function showLogin(){clearTimers();$('#login').hidden=false;$('#main').hidden=true;$('#nav').hidden=true;setTimeout(()=>$('#luser').focus(),50)}
$('#lform').addEventListener('submit',async e=>{
  e.preventDefault();$('#lerr').textContent='';
  try{await api('/api/login',{user:$('#luser').value.trim(),password:$('#lpw').value});$('#lpw').value='';await boot()}
  catch(err){$('#lerr').textContent=err.message}
});
async function boot(){
  A.me=await api('/api/me');
  document.title=A.me.title;$('#ltitle').textContent=A.me.title;
  $('#login').hidden=true;$('#main').hidden=false;$('#adminb').hidden=!A.me.admin;
  render();
}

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
  if(!A.me)return;clearTimers();window.scrollTo(0,0);const r=parse(),v=$('#view');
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
const pill=st=>`<span class="pill ${st}"><i></i>${esc(STATES[st]||st)}</span>`;
function meter(label,pct,detail){pct=Math.max(0,Math.min(100,pct||0));
  return `<div class="meter"><div>${esc(label)}<span>${esc(detail)}</span></div><div class="bar"><b style="width:${pct.toFixed(1)}%"></b></div></div>`}
function jobsCard(list){const run=list.filter(j=>j.status==='running'||Date.now()/1000-j.ended<120);if(!run.length)return'';
  return `<div class="card"><h2>Attività in corso</h2>${run.map(j=>`<div class="job"><div class="meter"><div>${esc(j.label)}<span>${j.status==='error'?'Errore':j.status==='done'?'Fatto':j.progress+'%'}</span></div><div class="bar"><b style="width:${j.status==='error'?100:j.progress}%;${j.status==='error'?'background:var(--bad)':''}"></b></div></div><div class="meta">${esc(j.msg)}</div></div>`).join('')}</div>`}
function waitJob(id,onDone){const t=setInterval(async()=>{try{const j=(await api('/api/jobs')).jobs.find(x=>x.id===id);if(!j||j.status==='running')return;clearInterval(t);
  if(j.status==='error')toast('Errore: '+j.msg);else{toast(j.msg);onDone&&onDone(j)}}catch{clearInterval(t)}},1500);A.timers.push(t)}

function chart(svg,hist,o){
  const draw=()=>{const W=svg.clientWidth,H=svg.clientHeight;if(!W)return;
    const now=Date.now()/1000,from=now-o.range*3600,pts=hist.filter(h=>h[0]>=from),idx=o.idx;
    if(pts.length<2){svg.innerHTML=`<text x="${W/2}" y="${H/2}" text-anchor="middle">Il grafico si riempie un punto al minuto</text>`;o.note&&(o.note.textContent='');return}
    const vals=pts.map(p=>p[idx]),mx=Math.max(o.min||1,...vals)*1.15,L=40,B=22,T=8;
    const X=t=>L+(t-from)/(now-from)*(W-L-6),Y=v=>T+(1-v/mx)*(H-T-B);
    let d='';pts.forEach((p,i)=>{const x=X(p[0]).toFixed(1),y=Y(p[idx]).toFixed(1);d+=i?(o.step?`H${x}V${y}`:`L${x},${y}`):`M${x},${y}`});
    let g='';const step=o.range<=6?1:4;
    for(let h=0;h<=o.range;h+=step){if(W<360&&h%(step*2))continue;const t=now-h*3600;g+=`<text x="${X(t)}" y="${H-4}" text-anchor="${h?'middle':'end'}">${h?new Date(t*1000).toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'}):'ora'}</text>`}
    const top=o.step?Math.ceil(mx/1.15):Math.round(mx/1.15);
    g+=`<line x1="${L}" x2="${W-6}" y1="${Y(top)}" y2="${Y(top)}" stroke="var(--line)" stroke-dasharray="3 4"/><text x="${L-6}" y="${Y(top)+4}" text-anchor="end">${top}${o.unit}</text><line x1="${L}" x2="${W-6}" y1="${Y(0)}" y2="${Y(0)}" stroke="var(--line)" stroke-width="2"/><text x="${L-6}" y="${Y(0)+4}" text-anchor="end">0</text>`;
    svg.innerHTML=`<defs><linearGradient id="gr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff4f9a" stop-opacity=".45"/><stop offset="1" stop-color="#ff4f9a" stop-opacity="0"/></linearGradient></defs>${g}<path d="${d}V${Y(0)}H${X(pts[0][0]).toFixed(1)}Z" fill="url(#gr)"/><path d="${d}" fill="none" stroke="#ff4f9a" stroke-width="2.5" stroke-linejoin="round"/>`;
    const peak=Math.max(...vals),avg=vals.reduce((a,b)=>a+b,0)/vals.length;
    o.note&&(o.note.textContent=`Picco ${o.fmt(peak)} · media ${o.fmt(avg)}`)};
  if(svg._ro)svg._ro.disconnect();svg._ro=new ResizeObserver(draw);svg._ro.observe(svg);draw();
}
function chartCard(modes){return `<div class="card"><h2>Andamento</h2><div class="chips">${modes.map((m,i)=>`<button class="chip" data-m="${i}" aria-pressed="${!i}">${m}</button>`).join('')}<span style="flex:1"></span><button class="chip" data-r="6" aria-pressed="true">6 ore</button><button class="chip" data-r="24" aria-pressed="false">24 ore</button></div><div class="fig"><svg id="chart"></svg></div><div class="meta" id="chartnote"></div></div>`}
function bindChart(v,getHist,defs){let m=0,range=6;const go=()=>chart($('#chart'),getHist(),{...defs[m],range,note:$('#chartnote')});
  $$('[data-m]',v).forEach(b=>b.onclick=()=>{m=+b.dataset.m;$$('[data-m]',v).forEach(x=>x.setAttribute('aria-pressed',x===b));go()});
  $$('[data-r]',v).forEach(b=>b.onclick=()=>{range=+b.dataset.r;$$('[data-r]',v).forEach(x=>x.setAttribute('aria-pressed',x===b));go()});
  return go}

/* ---------- home: elenco server ---------- */
function home(v){
  head(A.me.title,null);setNav(null);
  let mhist=[],go=null;
  const paint=o=>{A.ov=o;
    const m=o.machine;
    const list=o.servers.map(s=>{const on=s.state==='online';return `<div class="card srv ${on?'on':s.state==='offline'||s.state==='crashed'?'off':''}" data-go="#/s/${enc(s.id)}" role="link" tabindex="0">
      ${block()}<div><h3>${esc(s.name)}</h3>${pill(s.state)}<div class="stats"><span><b>${s.ping?s.ping.players+'/'+s.ping.max:'–'}</b> giocatori</span><span>CPU <b>${s.cpu.toFixed(0)}%</b></span><span>RAM <b>${fmtB(s.mem)}</b></span><span>porta <b>${s.port}</b></span></div></div>
      </div>`}).join('');
    v.innerHTML=jobsCard(o.jobs)+(list||`<div class="card empty">${A.me.admin?'Ancora nessun server: creane uno!':'Non hai ancora accesso a nessun server. Chiedi a un amministratore.'}</div>`)
      +(A.me.admin?`<a class="btn pri wide" href="#/new" style="margin-bottom:14px">${I.plus}Nuovo server</a>`:'')
      +(m?`<div class="split"><div class="card"><h2>La macchina</h2>${meter('CPU',m.cpu,`${m.cpu.toFixed(0)}% · ${m.cores} core`)}${meter('Memoria',100*m.mem_used/(m.mem_total||1),m.mem_total?`${fmtB(m.mem_used)} di ${fmtB(m.mem_total)}`:'n/d')}${meter('Disco',100*m.disk_used/(m.disk_total||1),`${fmtB(m.disk_used)} di ${fmtB(m.disk_total)}`)}${m.uptime?`<div class="meta">Accesa da ${fmtUp(m.uptime)}</div>`:''}</div>${chartCard(['CPU'])}</div>`:'');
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
  const navTab=['backups','tasks','settings'].includes(tab)?'more':tab;
  setNav(TABS.filter(t=>!t[3]||can(t[3])).map(t=>({href:`#/s/${enc(sid)}/${t[0]}`,label:t[1],icon:t[2],on:t[0]===navTab})));
  ({overview,console:consoleView,players,files:filesView,more,backups:backupsView,tasks:tasksView,settings:settingsView}[tab]||overview)(v,sid);
}

function overview(v,sid){
  const pc=can('power'),cc=can('console');
  v.innerHTML=`<div id="jobs"></div><div class="card" id="hero"><div class="hero">${block()}<div><span id="pill"></span><div class="big" id="pcount">–</div><div class="meta" id="pmeta"></div></div></div><div class="motd" id="motd" hidden></div><div class="msg" id="amsg" hidden></div></div>
  ${pc?`<div class="row3 big-btns"><button class="btn pri" id="b-start">${I.play}Avvia</button><button class="btn" id="b-restart">${I.restart}Riavvia</button><button class="btn bad" id="b-stop">${I.stop}Ferma</button></div><div style="text-align:center;margin-top:10px" id="killrow" hidden><button class="btn sm" id="b-kill">Forza l'arresto</button></div>`:''}
  ${cc?`<div class="quick"><button class="btn q" data-cmd="save-all">${I.save}Salva</button><button class="btn q" data-cmd="time set day">${I.sun}Giorno</button><button class="btn q" data-cmd="weather clear">${I.cloud}Sereno</button><button class="btn" id="b-say">${I.chat}Messaggio</button></div>`:''}
  <div style="height:14px"></div><div class="split"><div class="card"><h2>Risorse</h2><div id="meters"></div></div>${chartCard(['Giocatori','CPU','RAM'])}</div>`;
  let hist=[];
  const go=bindChart(v,()=>hist,[{idx:3,unit:'',min:4,step:true,fmt:x=>x.toFixed(x%1?1:0)},{idx:1,unit:'%',min:10,fmt:x=>x.toFixed(0)+'%'},{idx:2,unit:'',min:512,fmt:x=>fmtB(x*1048576)}]);
  const paint=s=>{const st=s.state,p=s.ping;
    $('#hero').className='card '+(st==='online'?'on':st==='offline'||st==='crashed'?'off':'');
    $('#pill').innerHTML=pill(st);
    $('#pcount').innerHTML=p?`${p.players}<small> / ${p.max}</small>`:'–';
    $('#pmeta').textContent=p?`giocatori online · ${p.version} · ${p.latency} ms`:st==='starting'?'aspetto che il mondo si carichi…':st==='crashed'?'guarda la console per capire cosa è successo':'il server è spento';
    $('#motd').hidden=!(p&&p.motd);$('#motd').textContent=p?p.motd:'';
    $('#amsg').hidden=!s.msg;$('#amsg').textContent=s.msg||'';
    if(pc){$('#b-start').disabled=!['offline','crashed'].includes(st);$('#b-stop').disabled=st!=='online';$('#b-restart').disabled=st!=='online';$('#killrow').hidden=!['stopping','starting'].includes(st)}
    $$('.quick .btn',v).forEach(b=>b.disabled=st!=='online');
    $('#meters').innerHTML=meter('CPU',s.cpu,`${s.cpu.toFixed(0)}% della macchina`)+meter('Memoria',100*s.mem/memB(s.settings.mem),`${fmtB(s.mem)} di ${s.settings.mem}`)
      +`<div class="meta">${s.uptime?`Acceso da ${fmtUp(s.uptime)} · `:''}${TYPES[s.type]||s.type} ${esc(s.version)} · porta ${s.port}</div>`;
    $('#jobs').innerHTML=jobsCard(s.jobs);
  };
  paint(A.srv);
  every(()=>loadSrv(sid).then(paint).catch(()=>{}),4000);
  every(()=>api(`/api/servers/${enc(sid)}/history`).then(r=>{hist=r.hist;go()}).catch(()=>{}),60000);
  const power=(a,warn)=>act(`/api/servers/${enc(sid)}/power`,{action:a,warn},{start:'Avvio in corso…',stop:'Spegnimento in corso…',restart:'Riavvio in corso…',kill:'Arresto forzato'}[a]).then(()=>setTimeout(()=>loadSrv(sid).then(paint),800));
  const warnBox=`<label class="check" style="margin-bottom:12px"><input type="checkbox" id="warn" checked><span>Avvisa i giocatori un minuto prima<small>Scrive un messaggio in chat e aspetta 60 secondi</small></span></label>`;
  if(pc){
    $('#b-start').onclick=()=>power('start');
    const ps=a=>{const on=A.srv.ping&&A.srv.ping.players;sheet(`<h3>${a==='stop'?'Fermare':'Riavviare'} ${esc(A.srv.name)}?</h3><p>${a==='stop'?'Il mondo viene salvato prima di spegnersi.':'Ci vuole circa un minuto.'}</p>${on?warnBox:''}<div class="grid2"><button class="btn" data-close>Annulla</button><button class="btn ${a==='stop'?'bad':'pri'}" id="okb">${a==='stop'?'Ferma':'Riavvia'}</button></div>`,el=>el.querySelector('#okb').onclick=()=>{const w=el.querySelector('#warn');closeSheet();power(a,w&&w.checked)})};
    $('#b-stop').onclick=()=>ps('stop');$('#b-restart').onclick=()=>ps('restart');
    $('#b-kill').onclick=()=>confirm2('Forzare l\'arresto?','Il server viene chiuso subito, senza salvare. Usalo solo se è bloccato.','Forza','bad',()=>power('kill'));
  }
  if(cc){
    $$('.q',v).forEach(b=>b.onclick=()=>act(`/api/servers/${enc(sid)}/command`,{command:b.dataset.cmd},'Fatto: '+b.dataset.cmd));
    $('#b-say').onclick=()=>ask('Messaggio a tutti','Invia','',t=>t&&act(`/api/servers/${enc(sid)}/command`,{command:'say '+t},'Messaggio inviato'),'Compare nella chat di gioco.');
  }
}

/* console dal vivo */
const CHAT=/<[^>]+>|joined the game|left the game|issued server command|advancement|was slain|died|fell|drowned|blew up|\[Server\]/;
function lineHtml(l){
  const cls=/^> /.test(l)?'c':/\[Pinky Panel\]/.test(l)?'p':/ERROR|Exception|SEVERE/.test(l)?'e':/WARN/.test(l)?'w':CHAT.test(l)?'ch':'';
  const m=l.match(/^(\[[^\]]*\])(.*)$/);return `<div class="${cls}">${m?`<span class="ts">${esc(m[1])}</span>${esc(m[2])}`:esc(l)}</div>`}
function consoleView(v,sid){
  v.innerHTML=`<div class="note" id="offnote" hidden>Il server è spento: i comandi funzionano quando è acceso.</div>
  <div class="chips scroll"><button class="chip" id="cchat" aria-pressed="false">Solo chat e accessi</button><input type="search" id="cfind" placeholder="Cerca" style="min-height:36px;width:150px;padding:4px 12px;border-radius:99px"></div>
  <div class="term" id="term" aria-live="off"></div>
  <div class="chips scroll" style="margin:10px 0 8px" id="cchips"></div>
  <form class="field" id="cform"><input type="text" id="cin" placeholder="Comando, es. give Steve diamond 5" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="btn pri" type="submit" aria-label="Invia" style="min-width:56px">${I.play}</button></form>`;
  const term=$('#term');let lines=[],off=-1,chat=false,q='',busy=false;
  const paint=(append)=>{const atEnd=term.scrollHeight-term.scrollTop-term.clientHeight<60;
    const show=lines.filter(l=>(!chat||CHAT.test(l))&&(!q||l.toLowerCase().includes(q)));
    if(append&&!chat&&!q)term.insertAdjacentHTML('beforeend',append.map(lineHtml).join(''));else term.innerHTML=show.slice(-1500).map(lineHtml).join('')||'<div class="ts">Nessuna riga ancora.</div>';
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
  const pal=['#ff5fa2','#ffa0c8','#c2286d','#ffd0e3','#7a2a55'],bg=pal[h%5],fg=pal[(h%5+2)%5];let r='';
  for(let y=0;y<8;y++)for(let x=0;x<4;x++){h=(h*1103515245+12345)>>>0;if((h>>16)&1)r+=`<rect x="${x}" y="${y}" width="1" height="1" fill="${fg}"/><rect x="${7-x}" y="${y}" width="1" height="1" fill="${fg}"/>`}
  return `<svg viewBox="0 0 8 8" aria-hidden="true"><rect width="8" height="8" fill="${bg}"/>${r}<rect x="2" y="3" width="1" height="1" fill="#2a0718"/><rect x="5" y="3" width="1" height="1" fill="#2a0718"/></svg>`}
function players(v,sid){
  v.innerHTML=`<div class="card"><h2 id="plh">Online</h2><div id="plist"><div class="empty"><span class="spin"></span></div></div></div>
  <div class="card"><h2>Whitelist e ban</h2><form class="field" id="wlform"><input type="text" id="wlname" placeholder="Nome giocatore" autocomplete="off" autocapitalize="off" maxlength="16"><button class="btn pri" type="submit">Aggiungi</button></form>
  <div id="lists"></div></div>`;
  let P=null;
  const pa=(n,a,label)=>act(`/api/servers/${enc(sid)}/players`,{name:n,action:a}).then(r=>{toast(r.out.slice(0,140));setTimeout(load,700)});
  const paint=()=>{
    $('#plh').textContent=`Online (${P.online.length})`;
    $('#plist').innerHTML=P.online.length?P.online.map(n=>`<button class="list-row" data-p="${esc(n)}">${avatar(n)}<b class="grow">${esc(n)}</b>${P.ops.includes(n)?'<span class="tag">OP</span>':''}</button>`).join('')
      :`<div class="empty">${P.running?'Nessuno sta giocando in questo momento':'Il server è spento'}</div>`;
    const lst=(t,arr,a)=>`<details ${t==='Whitelist'?'open':''} style="margin-top:12px"><summary style="font-weight:800;min-height:36px;cursor:pointer">${t} (${arr.length})</summary><div class="chips" style="margin-top:6px">${arr.length?arr.map(n=>`<button class="chip" data-p="${esc(n)}" data-a="${a}">${esc(n)} ✕</button>`).join(''):'<span class="meta">Vuota</span>'}</div></details>`;
    $('#lists').innerHTML=lst('Whitelist',P.whitelist,'wl_remove')+lst('Bannati',P.banned,'pardon')+lst('Operatori',P.ops,'deop');
  };
  const load=()=>api(`/api/servers/${enc(sid)}/players`).then(r=>{P=r;paint()}).catch(e=>$('#plist').innerHTML=`<div class="empty">${esc(e.message)}</div>`);
  every(load,6000);
  const PA={wl_remove:'Togliere dalla whitelist',pardon:'Togliere il ban',deop:'Togliere i poteri da operatore'};
  v.onclick=e=>{const b=e.target.closest('[data-p]');if(!b||!P)return;const n=b.dataset.p;
    if(b.dataset.a)return confirm2(n,PA[b.dataset.a]+'?','Conferma','pri',()=>pa(n,b.dataset.a));
    const op=P.ops.includes(n);
    sheet(`<div class="list-row" style="margin-bottom:10px">${avatar(n)}<h3 style="margin:0">${esc(n)}</h3></div><div class="grid2">
      <button class="btn" data-x="survival">Sopravvivenza</button><button class="btn" data-x="creative">Creativa</button>
      <button class="btn" data-x="adventure">Avventura</button><button class="btn" data-x="spectator">Spettatore</button>
      <button class="btn" data-x="${op?'deop':'op'}">${op?'Togli OP':'Rendi OP'}</button><button class="btn" data-x="kick">Espelli</button>
      <button class="btn bad" data-x="ban" style="grid-column:1/-1">Banna</button></div><button class="btn wide" style="margin-top:10px" data-close>Chiudi</button>`,
      el=>$$('[data-x]',el).forEach(x=>x.onclick=()=>{const a=x.dataset.x;closeSheet();
        if(a==='ban')return confirm2('Bannare '+n+'?','Non potrà più entrare finché non togli il ban.','Banna','bad',()=>pa(n,a));pa(n,a)}))};
  $('#wlform').onsubmit=e=>{e.preventDefault();const n=$('#wlname').value.trim();
    if(!/^[A-Za-z0-9_]{1,16}$/.test(n))return toast('Nome non valido: solo lettere, numeri e _');pa(n,'wl_add');$('#wlname').value=''};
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
      <div class="toolbar"><label class="btn sm pri">${I.up}Carica<input type="file" id="fup" multiple hidden></label><button class="btn sm" id="fnewd">${I.folder}Cartella</button><button class="btn sm" id="fnewf">${I.file}File</button></div>
      <div id="upl"></div>
      ${r.entries.length?r.entries.map(e=>`<button class="list-row" data-n="${esc(e.name)}" data-d="${e.dir?1:0}" data-s="${e.size}">${e.dir?I.folder:I.file}<span class="grow">${esc(e.name)}<span class="sub">${e.dir?'cartella':fmtB(e.size)+' · '+fmtT(e.mtime)}</span></span></button>`).join(''):'<div class="empty">Cartella vuota</div>'}</div>`;
    $$('[data-cd]',v).forEach(a=>a.onclick=e=>{e.preventDefault();path=a.dataset.cd;load()});
    $('#fup').onchange=e=>uploadAll([...e.target.files]);
    $('#fnewd').onclick=()=>ask('Nuova cartella','Crea','',n=>n&&act(base+'/mkdir',{path:join(n)}).then(load));
    $('#fnewf').onclick=()=>ask('Nuovo file','Crea','nuovo.txt',n=>n&&act(base+'/write',{path:join(n),content:''}).then(()=>{load();edit(join(n))}));
    $$('.list-row',v).forEach(b=>b.onclick=()=>{const n=b.dataset.n;if(b.dataset.d==='1'){path=join(n);return load()}fileSheet(n,+b.dataset.s)});
  };
  const join=n=>(path?path+'/':'')+n;
  const fileSheet=(n,size)=>{const p=join(n),text=TEXT_EXT.test(n)&&size<2e6,zip=/\.zip$/i.test(n);
    sheet(`<h3>${esc(n)}</h3><p>${fmtB(size)}</p><div style="display:grid;gap:10px">
      ${text?'<button class="btn pri" id="fo">Apri e modifica</button>':''}
      <a class="btn" href="${base}/download?path=${enc(p)}" download="${esc(n)}" data-close>${I.down}Scarica</a>
      ${zip?'<button class="btn" id="fz">Estrai qui</button>':''}
      <div class="grid2"><button class="btn" id="fr">Rinomina</button><button class="btn bad" id="fd">Elimina</button></div>
      <button class="btn" data-close>Chiudi</button></div>`,el=>{
      text&&(el.querySelector('#fo').onclick=()=>edit(p));
      zip&&(el.querySelector('#fz').onclick=()=>{closeSheet();act(base+'/unzip',{path:p},'Archivio estratto').then(load)});
      el.querySelector('#fr').onclick=()=>ask('Rinomina','Rinomina',n,nn=>nn&&nn!==n&&act(base+'/rename',{from:p,to:join(nn)},'Rinominato').then(load));
      el.querySelector('#fd').onclick=()=>confirm2('Eliminare '+n+'?','Non si può annullare. Se ti serve, fai prima un backup.','Elimina','bad',()=>act(base+'/delete',{paths:[p]},'Eliminato').then(load));
    })};
  const edit=async p=>{let c;try{c=(await api(`${base}/read?path=${enc(p)}`)).content}catch(e){return toast(e.message)}
    sheet(`<h3>${esc(p.split('/').pop())}</h3><textarea id="ed" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea><div class="grid2" style="margin-top:10px"><button class="btn" data-close>Chiudi</button><button class="btn pri" id="eds">${I.save}Salva</button></div>`,el=>{
      const t=el.querySelector('#ed');t.value=c;
      el.querySelector('#eds').onclick=()=>act(base+'/write',{path:p,content:t.value},'Salvato').then(()=>{closeSheet();load()});
    },true)};
  const uploadAll=async fs=>{const box=$('#upl');
    for(const f of fs){box.innerHTML=meter('Carico '+f.name,0,'0%');
      try{await new Promise((res,rej)=>{const x=new XMLHttpRequest();x.open('POST',`${base}/upload?path=${enc(path)}&name=${enc(f.name)}`);x.setRequestHeader('X-Pinky','1');
        x.upload.onprogress=e=>{if(e.total)box.innerHTML=meter('Carico '+f.name,100*e.loaded/e.total,Math.round(100*e.loaded/e.total)+'%')};
        x.onload=()=>{if(x.status===200)res();else{let m='Errore '+x.status;try{m=JSON.parse(x.responseText).error}catch{}rej(new Error(m))}};
        x.onerror=()=>rej(new Error('Caricamento interrotto'));x.send(f)})}catch(e){toast(f.name+': '+e.message)}}
    box.innerHTML='';toast('Caricamento finito');load()};
  load();
}

/* altro */
function more(v,sid){const s=A.srv,lk=(h,ic,t,sub)=>`<a class="list-row" href="#/s/${enc(sid)}/${h}">${ic}<span class="grow"><b>${t}</b><span class="sub">${sub}</span></span></a>`;
  v.innerHTML=`<div class="card">${[can('backups')&&lk('backups',I.box,'Backup','Copie di sicurezza del mondo e dei file'),can('schedules')&&lk('tasks',I.clock,'Pianificazioni','Riavvii, backup e comandi automatici'),can('settings')&&lk('settings',I.gear,'Impostazioni','Gioco, memoria, Java, avvio automatico')].filter(Boolean).join('')||'<div class="empty">Nessuna altra sezione per il tuo account</div>'}</div>
  <div class="card"><h2>Informazioni</h2><div class="meta">Tipo: ${TYPES[s.type]||esc(s.type)} ${esc(s.version)}<br>Porta: ${s.port}<br>Cartella: <code>${esc(s.dir)}</code><br>Utente di sistema: ${esc(s.user)}<br>Codice: ${esc(s.id)}</div></div>`}

function backupsView(v,sid){
  const base=`/api/servers/${enc(sid)}/backups`;
  const load=()=>api(base).then(r=>{
    v.innerHTML=`<div id="jobs"></div><div class="card"><h2>Backup <small>tiene gli ultimi ${r.keep}</small></h2><button class="btn pri wide" id="bnew" style="margin-bottom:12px">${I.box}Crea un backup adesso</button>
    ${r.backups.length?r.backups.map(b=>`<button class="list-row" data-b="${esc(b.name)}">${I.box}<span class="grow"><b>${fmtT(b.time)}</b><span class="sub">${fmtB(b.size)} · ${/_auto/.test(b.name)?'automatico':'manuale'}</span></span></button>`).join(''):'<div class="empty">Nessun backup ancora</div>'}</div>
    <div class="meta" style="padding:0 6px">Il backup si fa anche col server acceso: il salvataggio del mondo viene messo in pausa per qualche istante.</div>`;
    $('#bnew').onclick=()=>act(base,{},'Backup avviato').then(r=>{showJobs();waitJob(r.job,load)});
    $$('[data-b]',v).forEach(b=>b.onclick=()=>{const n=b.dataset.b;
      sheet(`<h3>Backup del ${esc(b.querySelector('b').textContent)}</h3><p>${esc(n)}</p><div style="display:grid;gap:10px">
        <a class="btn" href="${base}/download?name=${enc(n)}" download="${esc(n)}" data-close>${I.down}Scarica</a>
        <button class="btn pri" id="brs">Ripristina questo backup</button><button class="btn bad" id="bdl">Elimina</button><button class="btn" data-close>Chiudi</button></div>`,el=>{
        el.querySelector('#brs').onclick=()=>confirm2('Ripristinare?','Il server viene fermato e TUTTI i file attuali vengono sostituiti da quelli del backup. Quello che è successo dopo il backup si perde.','Ripristina','bad',
          ()=>act(base+'/restore',{name:n},'Ripristino avviato').then(r=>{showJobs();waitJob(r.job,load)}));
        el.querySelector('#bdl').onclick=()=>confirm2('Eliminare il backup?','Non si può annullare.','Elimina','bad',()=>act(base+'/delete',{name:n},'Backup eliminato').then(load));
      })});
    showJobs();
  }).catch(e=>v.innerHTML=`<div class="card empty">${esc(e.message)}</div>`);
  const showJobs=()=>loadSrv(sid).then(s=>{const j=$('#jobs');j&&(j.innerHTML=jobsCard(s.jobs))}).catch(()=>{});
  load();every(showJobs,2000);
}

const DAYS=['Lun','Mar','Mer','Gio','Ven','Sab','Dom'];
function taskText(t,acts){const w=t.every==='hours'?`Ogni ${t.hours} ${t.hours==1?'ora':'ore'}`:(t.days.length===7?'Ogni giorno':t.days.map(d=>DAYS[d]).join(', '))+` alle ${t.time}`;
  return {title:acts[t.action]+(t.action==='command'?`: ${t.command}`:''),when:w}}
function tasksView(v,sid){
  const base=`/api/servers/${enc(sid)}/tasks`;
  const paint=r=>{v.innerHTML=`<div class="card"><h2>Pianificazioni</h2>
    ${r.tasks.length?r.tasks.map(t=>{const x=taskText(t,r.actions);return `<div class="list-row">${I.clock}<span class="grow"><b>${esc(x.title)}</b><span class="sub">${esc(x.when)}${t.last?' · ultima '+fmtT(t.last):''}${t.enabled?'':' · in pausa'}</span></span><button class="btn sm" data-e="${t.id}">Modifica</button></div>`}).join(''):'<div class="empty">Niente di pianificato. Un buon inizio: un backup ogni notte.</div>'}
    <button class="btn pri wide" id="tnew" style="margin-top:12px">${I.plus}Nuova pianificazione</button></div>
    <div class="meta" style="padding:0 6px">Gli orari seguono l'ora della macchina server.</div>`;
    $('#tnew').onclick=()=>editTask({action:'backup',every:'day',time:'04:00',days:[0,1,2,3,4,5,6],hours:6,warn:true,enabled:true},r);
    $$('[data-e]',v).forEach(b=>b.onclick=()=>editTask(r.tasks.find(t=>t.id===b.dataset.e),r));
  };
  const load=()=>api(base).then(paint);
  const editTask=(t,r)=>{const isNew=!t.id;
    sheet(`<h3>${isNew?'Nuova pianificazione':'Modifica pianificazione'}</h3><form id="tf">
      <label class="f"><span>Cosa fare</span><select id="ta">${Object.entries(r.actions).map(([k,l])=>`<option value="${k}" ${k===t.action?'selected':''}>${l}</option>`).join('')}</select></label>
      <label class="f" id="tcw"><span>Comando</span><input type="text" id="tc" value="${esc(t.command||'')}" placeholder="say Ricordatevi di votare!" autocapitalize="off"></label>
      <div class="chips"><button type="button" class="chip" data-ev="day">A un orario</button><button type="button" class="chip" data-ev="hours">Ogni tot ore</button></div>
      <div id="tday"><label class="f"><span>Orario</span><input type="time" id="tt" value="${esc(t.time)}"></label><div class="days" style="margin-bottom:12px">${DAYS.map((d,i)=>`<button type="button" class="chip" data-d="${i}" aria-pressed="${t.days.includes(i)}">${d}</button>`).join('')}</div></div>
      <label class="f" id="thr"><span>Ogni quante ore</span><input type="number" id="th" min="1" max="168" value="${t.hours}"></label>
      <label class="check" id="twr"><input type="checkbox" id="tw" ${t.warn?'checked':''}><span>Avvisa i giocatori un minuto prima</span></label>
      <label class="check"><input type="checkbox" id="ten" ${t.enabled?'checked':''}><span>Attiva</span></label>
      <div class="grid2" style="margin-top:12px">${isNew?'<button type="button" class="btn" data-close>Annulla</button>':'<button type="button" class="btn bad" id="tdel">Elimina</button>'}<button class="btn pri">Salva</button></div>
      ${isNew?'':'<button type="button" class="btn wide" id="trun" style="margin-top:10px">Esegui adesso</button>'}</form>`,el=>{
      let every_=t.every;const sync=()=>{const a=el.querySelector('#ta').value;el.querySelector('#tcw').hidden=a!=='command';el.querySelector('#twr').hidden=!['restart','stop'].includes(a);
        el.querySelector('#tday').hidden=every_!=='day';el.querySelector('#thr').hidden=every_!=='hours';$$('[data-ev]',el).forEach(b=>b.setAttribute('aria-pressed',b.dataset.ev===every_))};
      sync();el.querySelector('#ta').onchange=sync;$$('[data-ev]',el).forEach(b=>b.onclick=()=>{every_=b.dataset.ev;sync()});
      $$('[data-d]',el).forEach(b=>b.onclick=()=>b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true'));
      el.querySelector('#tf').onsubmit=e=>{e.preventDefault();
        act(base,{id:t.id,last:t.last,action:el.querySelector('#ta').value,command:el.querySelector('#tc').value,every:every_,time:el.querySelector('#tt').value,
          days:$$('[data-d][aria-pressed=true]',el).map(b=>+b.dataset.d),hours:+el.querySelector('#th').value,warn:el.querySelector('#tw').checked,enabled:el.querySelector('#ten').checked},'Pianificazione salvata').then(r=>{closeSheet();paint(r)})};
      if(!isNew){el.querySelector('#tdel').onclick=()=>act(base+'/delete',{id:t.id},'Eliminata').then(r=>{closeSheet();paint(r)});
        el.querySelector('#trun').onclick=()=>act(base+'/run',{id:t.id},'Eseguita').then(()=>closeSheet())}
    })};
  load().catch(e=>v.innerHTML=`<div class="card empty">${esc(e.message)}</div>`);
}

async function settingsView(v,sid){
  const s=A.srv,st=s.settings,p=s.props;
  let javas=null;if(A.me.admin){try{javas=(await api('/api/java')).javas}catch{}}
  const yes=v=>v==='true';
  const sel=(id,opts,val)=>`<select id="${id}">${opts.map(([k,l])=>`<option value="${k}" ${String(k)===String(val)?'selected':''}>${l}</option>`).join('')}</select>`;
  const chk=(id,on,label,hint='')=>`<label class="check"><input type="checkbox" id="${id}" ${on?'checked':''}><span>${label}${hint?`<small>${hint}</small>`:''}</span></label>`;
  const txt=(id,label,val,hint='',type='text')=>`<label class="f"><span>${label}</span><input type="${type}" id="${id}" value="${esc(val)}" autocapitalize="off">${hint?`<small>${hint}</small>`:''}</label>`;
  v.innerHTML=`<form id="sf"><div class="card"><h2>Il gioco</h2>
    ${txt('s-name','Nome nel pannello',st.name)}${txt('p-motd','Messaggio nella lista server (MOTD)',p.motd)}
    <div class="grid2">${txt('p-max-players','Giocatori massimi',p['max-players'],'','number')}${txt('s-port','Porta',st.port,'','number')}</div>
    <div class="grid2"><label class="f"><span>Difficoltà</span>${sel('p-difficulty',[['peaceful','Pacifica'],['easy','Facile'],['normal','Normale'],['hard','Difficile']],p.difficulty)}</label>
    <label class="f"><span>Modalità</span>${sel('p-gamemode',[['survival','Sopravvivenza'],['creative','Creativa'],['adventure','Avventura'],['spectator','Spettatore']],p.gamemode)}</label></div>
    <div class="grid2">${txt('p-view-distance','Distanza visiva',p['view-distance'],'chunk, 2-32','number')}${txt('p-simulation-distance','Distanza simulazione',p['simulation-distance'],'chunk, 3-32','number')}</div>
    ${chk('p-white-list',yes(p['white-list']),'Whitelist attiva','Entra solo chi è nella whitelist')}${chk('p-pvp',yes(p.pvp),'PvP','I giocatori possono colpirsi')}
    ${chk('p-online-mode',yes(p['online-mode']),'Solo account originali','Disattivalo solo se sai cosa fai')}${chk('p-allow-flight',yes(p['allow-flight']),'Permetti il volo','Utile con certe mod e plugin')}
    ${chk('p-hardcore',yes(p.hardcore),'Hardcore')}${chk('p-enable-command-block',yes(p['enable-command-block']),'Blocchi comandi')}
    <div class="grid2">${txt('p-spawn-protection','Protezione spawn',p['spawn-protection'],'blocchi','number')}${txt('p-level-seed','Seme del mondo',p['level-seed'],'vale per i mondi nuovi')}</div>
    ${txt('p-level-name','Cartella del mondo',p['level-name'])}</div>
    <div class="card"><h2>Avvio</h2>
    <div class="grid2">${txt('s-mem','Memoria massima',st.mem,'es. 4G o 3584M')}${txt('s-min_mem','Memoria iniziale',st.min_mem)}</div>
    <label class="f"><span>Java</span>${javas?sel('s-java',[...javas.map(j=>[j.path,'Java '+j.major+' · '+j.path]),...(javas.some(j=>j.path===st.java)?[]:[[st.java,st.java]])],st.java):`<input type="text" id="s-java" value="${esc(st.java)}" readonly>`}${A.me.admin?'<small>Ti manca una versione? Installala da Pannello › Java</small>':''}</label>
    <label class="f"><span>Come si avvia</span>${sel('s-launch',[['jar','Con un file .jar'],['script','Con uno script (es. Forge, NeoForge)']],st.launch)}</label>
    <div class="grid2">${txt('s-jar','File .jar',st.jar)}${txt('s-script','Script',st.script)}</div>
    ${txt('s-jvm_args','Argomenti Java extra',st.jvm_args,'Facoltativi, es. -XX:+UseG1GC')}</div>
    <div class="card"><h2>Automatismi</h2>${chk('s-autostart',st.autostart,'Accendi quando parte la macchina')}${chk('s-restart_on_crash',st.restart_on_crash,'Riaccendi se si blocca o va in crash')}
    ${txt('s-backups_keep','Backup da tenere',st.backups_keep,'I più vecchi vengono cancellati','number')}</div>
    <button class="btn pri wide" style="margin-bottom:14px">${I.save}Salva le impostazioni</button><div class="meta" style="padding:0 6px 14px">Le modifiche valgono dal prossimo riavvio del server.</div></form>
    ${A.me.admin?`<div class="card"><h2>Zona pericolosa</h2><button class="btn bad wide" id="sdel">Elimina questo server</button></div>`:''}`;
  const syncL=()=>{const sc=$('#s-launch').value==='script';$('#s-jar').closest('label').hidden=sc;$('#s-script').closest('label').hidden=!sc};syncL();$('#s-launch').onchange=syncL;
  $('#sf').onsubmit=e=>{e.preventDefault();const body={props:{}};
    $$('[id^="s-"]',v).forEach(i=>{if(i.id==='sdel')return;const k=i.id.slice(2);body[k]=i.type==='checkbox'?i.checked:i.type==='number'?+i.value:i.value});
    $$('[id^="p-"]',v).forEach(i=>{body.props[i.id.slice(2)]=i.type==='checkbox'?String(i.checked):i.value});
    act(`/api/servers/${enc(sid)}`+'/settings',body,'Impostazioni salvate').then(r=>{A.srv=r;head(r.name,`#/s/${enc(sid)}/more`)})};
  if(A.me.admin)$('#sdel').onclick=()=>sheet(`<h3>Eliminare ${esc(s.name)}?</h3><p>Il server sparisce dal pannello. Spegnilo prima.</p>
    ${chk('dfiles',false,'Cancella anche tutti i file','Mondo, plugin e configurazioni. I backup restano.')}
    <label class="f"><span>Scrivi il nome del server per confermare</span><input type="text" id="dname" autocomplete="off"></label>
    <div class="grid2"><button class="btn" data-close>Annulla</button><button class="btn bad" id="dok">Elimina</button></div>`,el=>{
    el.querySelector('#dok').onclick=()=>{if(el.querySelector('#dname').value.trim()!==s.name)return toast('Il nome non corrisponde');
      act(`/api/servers/${enc(sid)}/delete`,{delete_files:el.querySelector('#dfiles').checked},'Server eliminato').then(()=>{closeSheet();location.hash='#/'})}});
}

/* ---------- nuovo server ---------- */
function create(v){
  head('Nuovo server','#/');setNav(null);
  if(!A.me.admin){v.innerHTML='<div class="card empty">Solo gli amministratori possono creare server.</div>';return}
  const types=[['paper','Paper','Veloce, con i plugin'],['vanilla','Vanilla','Quello ufficiale'],['fabric','Fabric','Per le mod'],['purpur','Purpur','Paper con extra'],['import','Importa','Una cartella che hai già']];
  v.innerHTML=`<form id="cf" class="card"><h2>Che server vuoi?</h2><div class="types">${types.map(([k,t,d],i)=>`<label><input type="radio" name="ty" value="${k}" ${i?'':'checked'}><b>${t}</b>${d}</label>`).join('')}</div>
    <label class="f"><span>Nome</span><input type="text" id="cname" placeholder="Survival con gli amici" maxlength="40" required></label>
    <div id="cnew"><label class="f"><span>Versione di Minecraft</span><select id="cver"><option>Carico…</option></select></label>
    <div class="grid2"><label class="f"><span>Memoria</span><select id="cmem">${['1G','2G','3G','4G','6G','8G','12G','16G'].map(m=>`<option ${m==='2G'?'selected':''}>${m}</option>`).join('')}</select></label>
    <label class="f"><span>Porta</span><input type="number" id="cport" placeholder="automatica"></label></div>
    <div class="grid2"><label class="f"><span>Giocatori massimi</span><input type="number" id="cmax" value="10"></label><label class="f"><span>MOTD</span><input type="text" id="cmotd" placeholder="come il nome"></label></div>
    <label class="check"><input type="checkbox" id="ceula"><span>Accetto l'<a href="https://aka.ms/MinecraftEULA" target="_blank" rel="noopener">EULA di Minecraft</a><small>È obbligatoria per qualsiasi server</small></span></label>
    <label class="check"><input type="checkbox" id="cstart" checked><span>Accendilo appena è pronto</span></label></div>
    <div id="cimp" hidden><label class="f"><span>Cartella sul server</span><input type="text" id="cdir" placeholder="/opt/minecraft" autocapitalize="off"><small>Quella che contiene server.properties</small></label>
    <label class="f"><span>Memoria</span><input type="text" id="cimem" value="2G"></label></div>
    <button class="btn pri wide" style="margin-top:8px">${I.plus}Crea il server</button><div id="cjob" style="margin-top:14px"></div></form>`;
  const loadV=async t=>{const s=$('#cver');s.innerHTML='<option>Carico…</option>';try{const r=await api('/api/versions?type='+t);s.innerHTML=r.versions.map(x=>`<option>${esc(x)}</option>`).join('')}catch(e){s.innerHTML='<option value="">'+esc(e.message)+'</option>'}};
  const ty=()=>$('input[name=ty]:checked').value;
  $$('input[name=ty]').forEach(r=>r.onchange=()=>{const imp=ty()==='import';$('#cnew').hidden=imp;$('#cimp').hidden=!imp;if(!imp)loadV(ty())});
  loadV('paper');
  $('#cf').onsubmit=async e=>{e.preventDefault();const name=$('#cname').value.trim();
    if(ty()==='import')return act('/api/servers',{import:true,dir:$('#cdir').value,name,mem:$('#cimem').value},'Server importato').then(r=>location.hash='#/s/'+enc(r.id));
    if(!$('#ceula').checked)return toast('Per creare un server bisogna accettare l\'EULA');
    const r=await act('/api/servers',{name,type:ty(),version:$('#cver').value,mem:$('#cmem').value,port:+$('#cport').value||0,max_players:+$('#cmax').value||10,motd:$('#cmotd').value,eula:true,start:$('#cstart').checked});
    $('#cf button.pri').disabled=true;
    every(async()=>{const j=(await api('/api/jobs')).jobs.find(x=>x.id===r.job);if(!j)return;$('#cjob').innerHTML=jobsCard([j]).replace('Attività in corso','Creazione');
      if(j.status==='done'&&j.result)location.hash='#/s/'+enc(j.result);if(j.status==='error')$('#cf button.pri').disabled=false},1200)};
}

/* ---------- amministrazione ---------- */
function admin(v,tab){
  head('Pannello','#/');setNav(null);
  if(!A.me.admin){v.innerHTML='<div class="card empty">Solo per amministratori.</div>';return}
  const tabs=[['users','Utenti'],['java','Java'],['audit','Registro'],['panel','Pannello']];
  const top=`<div class="chips">${tabs.map(([k,l])=>`<a class="chip" href="#/admin/${k}" aria-pressed="${k===tab}" style="text-decoration:none;display:inline-flex;align-items:center;color:inherit">${l}</a>`).join('')}</div>`;
  if(tab==='users'){const load=()=>api('/api/users').then(r=>{
      v.innerHTML=top+`<div class="card"><h2>Utenti</h2>${r.users.map(u=>`<button class="list-row" data-u="${esc(u.name)}">${avatar(u.name)}<span class="grow"><b>${esc(u.name)}</b><span class="sub">${u.admin?'Amministratore: può fare tutto':Object.keys(u.servers).length?Object.keys(u.servers).map(id=>esc((r.servers.find(s=>s.id===id)||{name:id}).name)).join(', '):'Nessun server'}</span></span>${u.admin?'<span class="tag">ADMIN</span>':''}</button>`).join('')}
        <button class="btn pri wide" id="unew" style="margin-top:12px">${I.plus}Nuovo utente</button></div>`;
      $('#unew').onclick=()=>editUser(null,r,load);$$('[data-u]',v).forEach(b=>b.onclick=()=>editUser(r.users.find(u=>u.name===b.dataset.u),r,load))});
    return load()}
  if(tab==='java'){const load=()=>api('/api/java').then(r=>{
      v.innerHTML=top+`<div id="jobs"></div><div class="card"><h2>Java installati</h2>${r.javas.length?r.javas.map(j=>`<div class="list-row">${I.box}<span class="grow"><b>Java ${j.major}</b><span class="sub">${esc(j.path)}</span></span></div>`).join(''):'<div class="empty">Nessuno trovato</div>'}</div>
        <div class="card"><h2>Installa</h2><p class="meta" style="margin-top:0">Minecraft 26.x vuole Java 25, dalla 1.20.5 alla 1.21.x Java 21, dalla 1.18 alla 1.20.4 Java 17.</p><div class="row3">${[17,21,25].map(m=>`<button class="btn" data-j="${m}">Java ${m}</button>`).join('')}</div></div>`;
      $$('[data-j]',v).forEach(b=>b.onclick=()=>act('/api/java',{major:+b.dataset.j},'Installazione avviata').then(r=>waitJob(r.job,load)))});
    every(()=>api('/api/jobs').then(r=>{const j=$('#jobs');j&&(j.innerHTML=jobsCard(r.jobs.filter(x=>x.kind==='java')))}),2000);return load()}
  if(tab==='audit')return api('/api/audit').then(r=>{
    v.innerHTML=top+`<div class="card audit"><h2>Registro attività</h2>${r.entries.length?r.entries.map(e=>`<div class="list-row"><span class="grow"><b>${esc(e.user)}</b> · ${esc(e.action)}${e.server?` · <span class="tag">${esc(e.server)}</span>`:''}<span class="sub">${fmtT(e.t)}${e.detail?' · '+esc(e.detail):''}</span></span></div>`).join(''):'<div class="empty">Ancora niente</div>'}</div>`});
  return api('/api/panel').then(r=>{
    v.innerHTML=top+`<form class="card" id="pf"><h2>Pannello</h2><label class="f"><span>Nome del pannello</span><input type="text" id="ptitle" value="${esc(r.title)}" maxlength="40"></label><button class="btn pri wide">Salva</button></form>
      <div class="card"><h2>Informazioni</h2><div class="meta">Pinky Panel ${esc(r.version)}<br>Dati in <code>${esc(r.data)}</code><br><a href="https://github.com/gigaastral/pinky-panel" target="_blank" rel="noopener">Progetto su GitHub</a></div></div>`;
    $('#pf').onsubmit=e=>{e.preventDefault();act('/api/panel',{title:$('#ptitle').value},'Salvato').then(r=>{A.me.title=r.title;document.title=r.title})}});
}
function editUser(u,r,done){const isNew=!u;u=u||{name:'',admin:false,servers:{}};
  sheet(`<h3>${isNew?'Nuovo utente':esc(u.name)}</h3><form id="uf">
    ${isNew?'<label class="f"><span>Nome utente</span><input type="text" id="un" autocapitalize="off" autocomplete="off" required></label>':''}
    <label class="f"><span>${isNew?'Password':'Nuova password'}</span><input type="password" id="up" autocomplete="new-password" ${isNew?'required':''} placeholder="${isNew?'almeno 8 caratteri':'lascia vuoto per non cambiarla'}"></label>
    <label class="check"><input type="checkbox" id="ua" ${u.admin?'checked':''}><span>Amministratore<small>Può fare tutto, anche creare server e gestire utenti</small></span></label>
    <div id="uperm">${r.servers.map(s=>`<div class="section-title">${esc(s.name)}</div><div class="perm-grid">${Object.entries(r.perms).map(([k,l])=>`<label class="check"><input type="checkbox" data-s="${esc(s.id)}" data-p="${k}" ${(u.servers[s.id]||[]).includes(k)?'checked':''}><span>${l}</span></label>`).join('')}</div>`).join('')||'<p>Non ci sono ancora server.</p>'}
    <p class="meta">Chi vede un server ne vede sempre lo stato. Con «File» o «Impostazioni» può far girare codice sul server: dallo solo a persone fidate.</p></div>
    <div class="grid2" style="margin-top:12px">${isNew||u.name===A.me.user?'<button type="button" class="btn" data-close>Annulla</button>':'<button type="button" class="btn bad" id="udel">Elimina</button>'}<button class="btn pri">Salva</button></div></form>`,el=>{
    const sync=()=>el.querySelector('#uperm').hidden=el.querySelector('#ua').checked;sync();el.querySelector('#ua').onchange=sync;
    el.querySelector('#uf').onsubmit=e=>{e.preventDefault();const servers={};
      $$('[data-s]',el).forEach(c=>{if(c.checked)(servers[c.dataset.s]=servers[c.dataset.s]||[]).push(c.dataset.p)});
      act('/api/users',{name:isNew?el.querySelector('#un').value.trim():u.name,password:el.querySelector('#up').value||null,admin:el.querySelector('#ua').checked,servers},'Utente salvato').then(()=>{closeSheet();done()})};
    const d=el.querySelector('#udel');d&&(d.onclick=()=>confirm2('Eliminare '+u.name+'?','Non potrà più entrare.','Elimina','bad',()=>act('/api/users',{name:u.name,delete:true},'Utente eliminato').then(done)));
  })}

/* ---------- account ---------- */
function account(v){
  head('Il mio account','#/');setNav(null);
  v.innerHTML=`<div class="card"><div class="list-row">${avatar(A.me.user)}<span class="grow"><b>${esc(A.me.user)}</b><span class="sub">${A.me.admin?'Amministratore':'Utente'}</span></span></div></div>
  <form class="card" id="pwf"><h2>Cambia password</h2><label class="f"><span>Password attuale</span><input type="password" id="op" autocomplete="current-password" required></label>
  <label class="f"><span>Nuova password</span><input type="password" id="np" autocomplete="new-password" minlength="8" required></label><button class="btn pri wide">Cambia password</button></form>
  <div class="card"><h2>App sul telefono</h2>${window.PinkyApp?`<p class="meta" style="margin-top:0">Stai usando l'app Android.</p><button class="btn wide" id="chg">Collega un altro pannello</button>`:`<p class="meta" style="margin-top:0">Su Android puoi usare l'app Pinky Panel, oppure dal browser: menu ⋮ › «Installa app». Su iPhone: Condividi › «Aggiungi alla schermata Home».</p>`}</div>
  <div class="grid2"><button class="btn" id="lo">Esci</button><button class="btn bad" id="loa">Esci ovunque</button></div>`;
  $('#pwf').onsubmit=e=>{e.preventDefault();act('/api/me',{old_password:$('#op').value,new_password:$('#np').value},'Password cambiata').then(()=>{$('#op').value=$('#np').value=''})};
  if(window.PinkyApp)$('#chg').onclick=()=>window.PinkyApp.openSetup();
  $('#lo').onclick=()=>api('/api/logout',{}).finally(()=>{A.me=null;showLogin()});
  $('#loa').onclick=()=>confirm2('Uscire ovunque?','Dovrai rifare il login su ogni dispositivo, compreso questo.','Esci ovunque','bad',()=>api('/api/me',{logout_all:true}).finally(()=>{A.me=null;showLogin()}));
}

document.addEventListener('visibilitychange',()=>{if(!document.hidden&&A.me&&!$('#main').hidden)A.timers.length||render()});
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
boot().catch(()=>showLogin());
}
