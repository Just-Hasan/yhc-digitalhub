import fs from "node:fs";
import path from "node:path";
import nodemailer from "nodemailer";

export interface KirimOtpResetParams {
  to: string;
  nama: string;
  otp: string;
}

function getSmtpConfig() {
  const host = process.env.SMTP_HOST?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.replace(/\s+/g, "").trim();
  const port = Number(process.env.SMTP_PORT || "587");
  const secure = process.env.SMTP_SECURE === "true" || port === 465;
  const from =
    process.env.SMTP_FROM?.trim() ||
    "YHC Digitalhub <no-reply@hasnurcentre.org>";

  if (!host || !user || !pass) {
    return null;
  }

  return { host, port, secure, user, pass, from };
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Mengirim kode OTP 6 digit untuk reset password.
 * Pada mode lokal tanpa SMTP, kode otomatis dicetak di terminal server agar mudah diuji.
 */
export async function kirimEmailOtpResetPassword({
  to,
  nama,
  otp,
}: KirimOtpResetParams): Promise<void> {
  const smtp = getSmtpConfig();

  if (!smtp) {
    console.log("\n==========================================");
    console.log("  [DEV MODE] OTP RESET PASSWORD DIGITALHUB");
    console.log(`  Penerima : ${nama} <${to}>`);
    console.log(`  Kode OTP : ${otp} (berlaku 5 menit)`);
    console.log("==========================================\n");
    return;
  }

  const transporter = nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.secure,
    auth: {
      user: smtp.user,
      pass: smtp.pass,
    },
  });

  // Lampirkan logo versi terang sebagai CID inline di atas header putih agar tampil tajam di Gmail/Outlook
  const publicLogoDir = path.join(process.cwd(), "public", "logo");
  const hasnurLogoPath = path.join(publicLogoDir, "logo.png");
  const digitalhubLogoPath = path.join(publicLogoDir, "digitalhub-logo.png");

  const attachments: Array<{
    filename: string;
    path: string;
    cid: string;
    contentDisposition: "inline";
  }> = [];

  const hasHasnurLogo = fs.existsSync(hasnurLogoPath);
  const hasDigitalhubLogo = fs.existsSync(digitalhubLogoPath);

  if (hasHasnurLogo) {
    attachments.push({
      filename: "hasnur-centre-logo.png",
      path: hasnurLogoPath,
      cid: "logo-hasnur-centre",
      contentDisposition: "inline",
    });
  }
  if (hasDigitalhubLogo) {
    attachments.push({
      filename: "digitalhub-logo.png",
      path: digitalhubLogoPath,
      cid: "logo-digitalhub",
      contentDisposition: "inline",
    });
  }

  const headerBrandHtml =
    hasHasnurLogo || hasDigitalhubLogo
      ? `
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse: collapse;">
          <tr>
            ${
              hasHasnurLogo
                ? `<td style="vertical-align: middle; padding-right: 14px;">
                     <img src="cid:logo-hasnur-centre" alt="Yayasan Hasnur Centre" height="34" style="display: block; height: 34px; width: auto; border: 0;" />
                   </td>`
                : ""
            }
            ${
              hasHasnurLogo && hasDigitalhubLogo
                ? `<td style="vertical-align: middle; width: 1px; background-color: #cbd5e1; font-size: 0; line-height: 0;">&nbsp;</td>`
                : ""
            }
            ${
              hasDigitalhubLogo
                ? `<td style="vertical-align: middle; padding-left: ${hasHasnurLogo ? "14px" : "0"};">
                     <img src="cid:logo-digitalhub" alt="DigitalHub" height="28" style="display: block; height: 28px; width: auto; border: 0;" />
                   </td>`
                : ""
            }
          </tr>
        </table>
      `
      : `
        <h2 style="margin: 0; color: #11284b; font-size: 18px;">YHC Digitalhub</h2>
        <p style="margin: 4px 0 0; color: #64748b; font-size: 12px;">Yayasan Hasnur Centre</p>
      `;

  const namaAman = escapeHtml(nama);
  const otpAman = escapeHtml(otp);

  const html = `
    <div style="font-family: Arial, Helvetica, sans-serif; max-width: 540px; margin: 0 auto; color: #1e293b;">
      <div style="background: #ffffff; border: 1px solid #e2e8f0; border-bottom: none; padding: 20px 24px; border-radius: 10px 10px 0 0;">
        ${headerBrandHtml}
      </div>
      <div style="height: 3px; background: linear-gradient(90deg, #11284b, #2563eb, #facc15);"></div>
      <div style="background: #ffffff; border: 1px solid #e2e8f0; border-top: none; padding: 26px 24px; border-radius: 0 0 10px 10px;">
        <p style="margin-top: 0; font-size: 14px;">Halo <strong>${namaAman}</strong>,</p>
        <p style="line-height: 1.6; font-size: 14px; color: #334155;">
          Kami menerima permintaan untuk mengatur ulang password akun <strong>YHC Digitalhub</strong> Anda.
          Masukkan kode verifikasi OTP berikut pada halaman Lupa Password:
        </p>
        <div style="margin: 24px 0; text-align: center;">
          <span style="display: inline-block; letter-spacing: 8px; font-family: 'Courier New', Courier, monospace; font-size: 28px; font-weight: bold; color: #11284b; background: #f1f5f9; border: 1px solid #cbd5e1; padding: 12px 24px; border-radius: 8px;">
            ${otpAman}
          </span>
        </div>
        <p style="font-size: 13px; color: #475569; line-height: 1.6; margin-bottom: 0;">
          Kode ini hanya berlaku selama <strong>5 menit</strong> dan jangan bagikan kepada siapa pun.
          Jika Anda tidak meminta pengaturan ulang password, abaikan email ini.
        </p>
      </div>
    </div>
  `;

  await transporter.sendMail({
    from: smtp.from,
    to,
    subject: `[YHC Digitalhub] Kode OTP Reset Password: ${otp}`,
    text: `Halo ${nama},\n\nKode OTP reset password YHC Digitalhub Anda adalah: ${otp}\nKode berlaku selama 5 menit. Jangan bagikan kode ini kepada siapa pun.`,
    html,
    attachments,
  });
}
