import { createHash, randomBytes } from 'node:crypto';

/** Token al azar para el enlace (va en el mail) y su hash (va a la base). */
export function createResetToken() {
  const token = randomBytes(32).toString('hex');
  return { token, tokenHash: hashResetToken(token) };
}

export function hashResetToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

export function buildResetLink(frontendUrl: string, token: string) {
  return `${frontendUrl.replace(/\/+$/, '')}/restablecer-contrasena?token=${encodeURIComponent(token)}`;
}

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

export function buildResetEmail(name: string, link: string, minutes: number) {
  const subject = 'Cambiar tu contraseña de Azahares del Tafí';
  const text = [
    `Hola, ${name}:`,
    '',
    'Pediste cambiar tu contraseña. Entrá a este enlace para elegir una nueva:',
    link,
    '',
    `El enlace vence en ${minutes} minutos y sirve una sola vez.`,
    'Si no lo pediste, ignorá este mail: tu contraseña sigue igual.',
  ].join('\n');
  const html = `<p>Hola, ${escapeHtml(name)}:</p>
<p>Pediste cambiar tu contraseña. Entrá a este enlace para elegir una nueva:</p>
<p><a href="${escapeHtml(link)}">Cambiar mi contraseña</a></p>
<p>El enlace vence en ${minutes} minutos y sirve una sola vez.<br>
Si no lo pediste, ignorá este mail: tu contraseña sigue igual.</p>`;
  return { subject, text, html };
}
