// KI-Trainer: Chat + Analysen/Empfehlungen
import { api } from '../api.js';
import { html, mount, raw, ic, toast, loading, errorBox, on, esc, confirmDialog } from '../ui.js';
import { insightCard, applyInsight } from './insights.js';

const QUICK = [
  'Wie lief meine Woche bisher?',
  'Wie mache ich Kniebeugen richtig?',
  'Was soll ich heute essen, um mein Eiweissziel zu erreichen?',
  'Ich habe heute wenig Zeit – was soll ich trainieren?',
  'Wie lange sollte ich zwischen den Sätzen pausieren?',
  'Ich komme beim Bankdrücken nicht weiter. Was tun?',
  'Ich bin heute müde und hatte Muskelkater.',
];

// Minimales, sicheres Formatieren: erst escapen, dann **fett** und Aufzählungen
function format(text) {
  return esc(text)
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/^#{1,4}\s*(.+)$/gm, '<b>$1</b>')
    .replace(/^\s*[-*•]\s+/gm, '• ');
}

const msgHtml = (m) => `<div class="msg ${m.role === 'user' ? 'user' : 'assistant'}">${format(m.content)}</div>`;

export async function render(main, params, ctx) {
  loading(main, 3);
  let data, insights;
  try { [data, insights] = await Promise.all([api.get('/coach/messages'), api.get('/insights')]); } catch (e) { return errorBox(main, e, () => render(main, params, ctx)); }
  const name = ctx?.user?.name || '';
  mount(main, html`
    <div class="page-head"><div><div class="eyebrow">KI-Personal-Trainer</div><h1>Dein Coach</h1></div>
      ${data.messages.length ? html`<button class="icon-btn" data-clear title="Chat leeren" aria-label="Chatverlauf löschen">${ic('trash')}</button>` : ''}</div>
    <p class="tiny muted" style="margin-top:-6px">${data.ai ? '✨ KI-Modus aktiv – Antworten berücksichtigen dein Profil, deinen Plan und deine Fortschritte.' : 'Basis-Modus: regelbasierter Coach mit deinen Daten. Für frei formulierte KI-Antworten muss auf dem Server ein Anthropic-Zugang eingerichtet sein.'}</p>

    ${insights.length ? html`<details class="card" style="margin:12px 0" open><summary style="cursor:pointer"><b>${ic('sparkle')} Analysen & Empfehlungen (${insights.length})</b></summary>
      <div class="stack" id="insights" style="margin-top:12px">${insights.map((i) => insightCard(i))}</div></details>` : ''}

    <div class="chat" id="chat">
      ${raw(msgHtml({ role: 'assistant', content: `Hallo${name ? ' ' + name : ''}! 💪 Ich bin dein persönlicher Coach. Frag mich zu Training, Technik, Ernährung, Regeneration oder Motivation – ich kenne deinen Plan und deine Fortschritte.` }))}
      ${raw(data.messages.map(msgHtml).join(''))}
    </div>
    <div class="chips" id="quick" style="margin:10px 0">${QUICK.map((q) => html`<button class="chip" data-q="${q}">${q}</button>`)}</div>
    <form class="chat-input" id="form">
      <textarea id="msg" rows="1" placeholder="Frag deinen Coach …" maxlength="2000" aria-label="Nachricht" style="flex:1;resize:none;min-height:48px;max-height:140px"></textarea>
      <button class="btn primary" type="submit" aria-label="Senden" style="min-width:52px">${ic('send')}</button>
    </form>`);

  const chat = main.querySelector('#chat');
  const input = main.querySelector('#msg');
  const quick = main.querySelector('#quick');
  if (data.messages.length) quick.style.display = 'none';
  const scroll = () => chat.lastElementChild?.scrollIntoView({ block: 'end', behavior: 'smooth' });
  if (data.messages.length) setTimeout(scroll, 50);
  let busy = false;

  const send = async (text) => {
    text = text.trim();
    if (!text || busy) return;
    busy = true;
    quick.style.display = 'none';
    chat.insertAdjacentHTML('beforeend', msgHtml({ role: 'user', content: text }));
    chat.insertAdjacentHTML('beforeend', '<div class="msg assistant typing" id="typing">Coach schreibt<span class="dots">…</span></div>');
    input.value = ''; input.style.height = '';
    scroll();
    try {
      const r = await api.post('/coach/messages', { message: text });
      main.querySelector('#typing')?.remove();
      chat.insertAdjacentHTML('beforeend', msgHtml(r));
    } catch (e) {
      main.querySelector('#typing')?.remove();
      chat.insertAdjacentHTML('beforeend', msgHtml({ role: 'assistant', content: `⚠️ ${e.message}` }));
    }
    busy = false;
    scroll();
  };

  main.querySelector('#form').addEventListener('submit', (e) => { e.preventDefault(); send(input.value); });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(input.value); } });
  input.addEventListener('input', () => { input.style.height = ''; input.style.height = `${Math.min(140, input.scrollHeight)}px`; });
  on(main, 'click', '[data-q]', (e, b) => send(b.dataset.q));
  on(main, 'click', '[data-clear]', async () => {
    if (!(await confirmDialog('Chat leeren?', 'Der gesamte Gesprächsverlauf wird gelöscht.', 'Leeren', true))) return;
    await api.del('/coach/messages');
    toast('Chat geleert'); render(main, params, ctx);
  });
  on(main, 'click', '[data-insight-apply]', (e, b) => applyInsight(b.dataset.insightApply, () => render(main, params, ctx)));
  on(main, 'click', '[data-insight-dismiss]', async (e, b) => { await api.post(`/insights/${b.dataset.insightDismiss}/dismiss`); b.closest('.insight').remove(); });
}
