// Login & Registrierung
import { api } from '../api.js';
import { html, mount, formData } from '../ui.js';

export function render(root, onAuth) {
  let mode = 'login';
  const draw = () => {
    mount(root, html`<div class="auth"><div class="auth-box">
      <div class="auth-hero">
        <div class="logo-dot">F</div>
        <h1>Fitness Coach</h1>
        <p class="muted">Dein persönlicher KI-Trainer für Training, Ernährung und Fortschritt.</p>
      </div>
      <div class="card">
        <div class="seg" style="margin-bottom:18px">
          <button type="button" data-mode="login" class="${mode === 'login' ? 'on' : ''}">Anmelden</button>
          <button type="button" data-mode="register" class="${mode === 'register' ? 'on' : ''}">Konto erstellen</button>
        </div>
        <form id="authForm" novalidate>
          ${mode === 'register' ? html`<label class="field"><span>Vorname</span><input name="name" autocomplete="given-name" required maxlength="60"></label>` : ''}
          <label class="field"><span>E-Mail</span><input name="email" type="email" autocomplete="email" required inputmode="email"></label>
          <label class="field"><span>Passwort</span><input name="password" type="password" autocomplete="${mode === 'login' ? 'current-password' : 'new-password'}" required minlength="8" placeholder="${mode === 'register' ? 'Mindestens 8 Zeichen' : ''}"></label>
          <div class="error-msg" id="err" role="alert"></div>
          <button class="btn primary block lg" type="submit">${mode === 'login' ? 'Anmelden' : 'Los geht’s'}</button>
        </form>
      </div>
      <p class="tiny muted center" style="margin-top:16px">Deine Daten werden verschlüsselt übertragen und sicher auf dem Server gespeichert. Synchronisiert auf allen deinen Geräten.</p>
    </div></div>`);
    root.querySelectorAll('[data-mode]').forEach((b) => (b.onclick = () => { mode = b.dataset.mode; draw(); }));
    const form = root.querySelector('#authForm');
    form.onsubmit = async (e) => {
      e.preventDefault();
      const btn = form.querySelector('button[type=submit]');
      btn.disabled = true;
      try {
        const res = await api.post(`/auth/${mode}`, formData(form));
        onAuth(res);
      } catch (err) {
        root.querySelector('#err').textContent = err.message;
        btn.disabled = false;
      }
    };
  };
  draw();
}
