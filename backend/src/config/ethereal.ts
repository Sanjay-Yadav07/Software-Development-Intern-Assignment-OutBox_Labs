import nodemailer, { Transporter } from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

let transporter: Transporter | null = null;
let isRealSMTP = false;

export async function getEtherealTransporter(): Promise<Transporter> {
  if (transporter) return transporter;

  const realHost = process.env.SMTP_HOST;
  const realPort = Number(process.env.SMTP_PORT) || 587;
  const realUser = process.env.SMTP_USER;
  const realPass = process.env.SMTP_PASS;

  const envEtherealUser = process.env.ETHEREAL_USER;
  const envEtherealPass = process.env.ETHEREAL_PASS;

  if (realHost && realUser && realPass) {
    // 1. User provided Real SMTP Credentials (e.g. Gmail App Password)
    transporter = nodemailer.createTransport({
      host: realHost,
      port: realPort,
      secure: realPort === 465,
      auth: {
        user: realUser,
        pass: realPass,
      },
    });
    isRealSMTP = true;
    console.log(`[SMTP] Configured REAL SMTP with host: ${realHost}, user: ${realUser}`);
  } else if (envEtherealUser && envEtherealPass) {
    // 2. Custom Ethereal Credentials
    transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {
        user: envEtherealUser,
        pass: envEtherealPass,
      },
    });
    console.log(`[SMTP] Configured Ethereal SMTP with user: ${envEtherealUser}`);
  } else {
    // 3. Fallback: Auto-generate Ethereal Test Account
    console.log('[SMTP] Creating fresh Ethereal Email test account...');
    try {
      const testAccount = await nodemailer.createTestAccount();
      transporter = nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass,
        },
      });
      console.log(`[SMTP] Ethereal test account created: ${testAccount.user}`);
    } catch (err: any) {
      console.warn('[SMTP] Could not create Ethereal account offline, using direct transport fallback.');
      transporter = nodemailer.createTransport({
        jsonTransport: true,
      });
    }
  }

  return transporter;
}

export interface SendEmailOptions {
  from?: string;
  to: string;
  subject: string;
  body: string;
}

export interface SendEmailResult {
  messageId: string;
  previewUrl: string | false;
}

export async function sendEmailViaEthereal(options: SendEmailOptions): Promise<SendEmailResult> {
  const mailer = await getEtherealTransporter();
  
  const fromAddress = options.from || process.env.SMTP_USER || '"ReachInbox Dispatcher" <dispatch@reachinbox.ethereal.email>';

  const info = await mailer.sendMail({
    from: fromAddress,
    to: options.to,
    subject: options.subject,
    text: options.body,
    html: `
      <div style="font-family: Arial, sans-serif; padding: 20px; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; rounded: 12px;">
        <h2 style="color: #00A86B;">${options.subject}</h2>
        <div style="white-space: pre-wrap; line-height: 1.6; margin-top: 15px; font-size: 14px;">${options.body}</div>
        <hr style="margin-top: 30px; border: 0; border-top: 1px solid #eee;" />
        <p style="font-size: 12px; color: #888;">Sent via ReachInbox Email Job Scheduler Service</p>
      </div>
    `,
  });

  let previewUrl: string | false = false;

  if (!isRealSMTP) {
    previewUrl = nodemailer.getTestMessageUrl(info);
  }

  console.log(`[SMTP] Email sent to ${options.to}. MessageId: ${info.messageId || 'sent'}`);
  if (previewUrl) {
    console.log(`[SMTP] Ethereal Preview URL: ${previewUrl}`);
  }

  return {
    messageId: info.messageId || `msg_${Date.now()}`,
    previewUrl: previewUrl || '',
  };
}
