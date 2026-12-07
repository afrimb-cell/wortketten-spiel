// KI-Hinweise (Darstellung & Aktionen)
import { api } from '../api.js';
import { html, raw, toast } from '../ui.js';

const ICON = { nutrition: '🥗', training: '🏋️', recovery: '😴', goal: '🏆' };
const ACTION = { swap_exercise: 'Übung ersetzen', regenerate_plan: 'Plan neu erstellen', open_nutrition: 'Ernährungsplan', open_tracker: 'Zum Tracker', open_training: 'Zum Plan' };
const LINKS = { open_nutrition: '#/nutrition', open_tracker: '#/nutrition/diary', open_training: '#/training' };

export function insightCard(i) {
  return html`<div class="insight ${i.severity}">
    <div class="ic">${ICON[i.type] || '💡'}</div>
    <div style="flex:1;min-width:0"><b>${i.title}</b><p class="small muted" style="margin:4px 0 8px">${i.message}</p>
      <div class="row wrap">
        ${i.action && LINKS[i.action] ? html`<a class="btn sm" href="${LINKS[i.action]}">${ACTION[i.action]}</a>` : ''}
        ${i.action && !LINKS[i.action] ? html`<button class="btn sm primary" data-insight-apply="${i.id}">${ACTION[i.action]}</button>` : ''}
        <button class="btn sm ghost" data-insight-dismiss="${i.id}">Ausblenden</button>
      </div></div></div>`;
}

export async function applyInsight(id, after) {
  try {
    const r = await api.post(`/insights/${id}/apply`);
    toast(r.message || 'Übernommen');
    after?.();
  } catch (e) { toast(e.message, 'err'); }
}
export { raw };
