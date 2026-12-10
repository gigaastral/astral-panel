'use strict';
/* Pagina pubblica di stato: nessun login, solo quello che l'amministratore ha scelto di mostrare. */
{
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const en = !/^it/i.test(navigator.language || 'it');
const t = (it, eng) => en ? eng : it;
const STATE = {online: t('Acceso', 'Online'), offline: t('Spento', 'Offline'), starting: t('Si sta avviando', 'Starting'),
  stopping: t('Si sta fermando', 'Stopping'), crashed: t('Fermo', 'Down'), paused: t('In pausa: entra per svegliarlo', 'Sleeping: join to wake it up')};
const BOARD = {play: t('Ore di gioco', 'Hours played'), mined: t('Blocchi minati', 'Blocks mined'), kills: t('Mob uccisi', 'Mobs killed'),
  deaths: t('Morti', 'Deaths'), distance: t('Distanza percorsa', 'Distance travelled'), players: t('Giocatori uccisi', 'Players killed')};
const MEDAL = ['🥇', '🥈', '🥉', '4.', '5.'];

function card(s) {
  const boards = s.boards ? Object.entries(s.boards).filter(([, b]) => b.rows.length).map(([k, b]) =>
    `<div><b>${esc(BOARD[k] || b.title)}</b>${b.rows.map((r, i) => `${MEDAL[i]} ${esc(r.name)} · ${esc(r.value)}${b.unit ? ' ' + esc(b.unit) : ''}`).join('<br>')}</div>`).join('') : '';
  return `<div class="card ${s.state === 'online' ? 'on' : ''}">
    <div class="top">${s.icon ? `<img alt="" src="/api/public/icon/${encodeURIComponent(s.id)}">` : '<span class="ph"></span>'}
      <div><h2 style="margin:0">${esc(s.name)}</h2><span class="pill ${esc(s.state)}"><i></i>${esc(STATE[s.state] || s.state)}</span>
      <div class="meta">${esc(s.version)}${s.state === 'online' ? ' · ' + t(`${s.players} su ${s.max} online`, `${s.players} of ${s.max} online`) : ''}</div></div></div>
    ${s.motd ? `<div class="motd" style="margin-top:10px">${esc(s.motd)}</div>` : ''}
    ${s.address ? `<div class="addr"><code>${esc(s.address)}</code><button class="btn" data-copy="${esc(s.address)}">${t('Copia', 'Copy')}</button></div>` : ''}
    ${s.names.length ? `<div class="who">${s.names.map(n => `<span>${esc(n)}</span>`).join('')}</div>` : ''}
    ${s.map ? `<a class="btn wide" style="margin-top:12px" href="/map/${encodeURIComponent(s.id)}/" target="_blank" rel="noopener">${t('Apri la mappa del mondo', 'Open the world map')}</a>` : ''}
    ${boards ? `<div class="boards">${boards}</div>` : ''}
  </div>`;
}

async function load() {
  try {
    const r = await (await fetch('/api/public', {cache: 'no-store'})).json();
    document.title = $('#title').textContent = r.title;
    $('#list').innerHTML = r.servers.length ? r.servers.map(card).join('')
      : `<div class="card empty">${t('Nessun server pubblico.', 'No public servers.')}</div>`;
    $('#foot').textContent = t('Aggiornato alle ', 'Updated at ') + new Date().toLocaleTimeString();
  } catch {
    $('#foot').textContent = t('Non riesco a raggiungere il server', 'Cannot reach the server');
  }
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-copy]');
  if (b) navigator.clipboard.writeText(b.dataset.copy).then(() => { b.textContent = t('Copiato!', 'Copied!'); });
});
load();
setInterval(() => { if (!document.hidden) load(); }, 20000);
}
