// E-Mail-Versand über SMTP (nodemailer).
// SMTP_URL=smtps://benutzer:passwort@smtp.example.ch:465  → echter Versand
// SMTP_URL=log                                         → Mails nur ins Server-Log schreiben (Entwicklung)
// ohne SMTP_URL                                        → Versand deaktiviert (Vorschau funktioniert trotzdem)
import nodemailer from 'nodemailer';

export function createMailer({ url = process.env.SMTP_URL, from = process.env.MAIL_FROM, transport } = {}) {
  let t = transport || null;
  if (!t && url === 'log') t = nodemailer.createTransport({ jsonTransport: true });
  else if (!t && url) t = nodemailer.createTransport(url);
  const sender = from || 'Fitness Coach <no-reply@localhost>';
  const sent = []; // für Tests und das Log-Transport

  return {
    available: () => !!t,
    sent,
    async send({ to, subject, html, text, headers }) {
      if (!t) throw new Error('E-Mail-Versand ist auf dem Server nicht eingerichtet (SMTP_URL).');
      const info = await t.sendMail({ from: sender, to, subject, html, text, headers });
      sent.push({ to, subject, html, text, headers });
      if (sent.length > 50) sent.shift();
      if (url === 'log') console.log(`[mail] an ${to}: ${subject}`);
      return info;
    },
  };
}
