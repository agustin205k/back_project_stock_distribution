import nodemailer, { type Transporter } from 'nodemailer';

export interface Mail {
  to: string;
  subject: string;
  text: string;
  html: string;
}

let transporter: Transporter | null = null;

/**
 * Envío de mails por SMTP (Gmail con contraseña de aplicación, Brevo, etc.).
 * Variables: SMTP_HOST, SMTP_PORT (587 o 465), SMTP_USER, SMTP_PASS y MAIL_FROM.
 */
export const mailer = {
  isConfigured: () =>
    Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS),

  async send(mail: Mail) {
    const port = Number(process.env.SMTP_PORT ?? 587);
    transporter ??= nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
    await transporter.sendMail({ from: process.env.MAIL_FROM ?? process.env.SMTP_USER, ...mail });
  },
};
