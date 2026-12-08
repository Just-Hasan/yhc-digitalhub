import nodemailer from "nodemailer";

export interface KirimOtpResetParams {
  to: string;
  nama: string;
  otp: string;
}

function getSmtpConfig() {
  const host = process.env.SMTP_HOST?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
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

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #1e293b;">
      <div style="background: #11284b; padding: 20px 24px; border-radius: 8px 8px 0 0;">
        <h2 style="margin: 0; color: #ffffff; font-size: 18px;">YHC Digitalhub</h2>
        <p style="margin: 4px 0 0; color: #cbd5e1; font-size: 12px;">Yayasan Hasnur Centre</p>
      </div>
      <div style="border: 1px solid #e2e8f0; border-top: none; padding: 24px; border-radius: 0 0 8px 8px;">
        <p style="margin-top: 0;">Halo <strong>${nama}</strong>,</p>
        <p style="line-height: 1.6; font-size: 14px;">
          Kami menerima permintaan untuk mengatur ulang password akun YHC Digitalhub Anda.
          Masukkan kode verifikasi OTP berikut pada halaman Lupa Password:
        </p>
        <div style="margin: 24px 0; text-align: center;">
          <span style="display: inline-block; letter-spacing: 8px; font-family: monospace; font-size: 28px; font-weight: bold; color: #11284b; background: #f1f5f9; border: 1px solid #cbd5e1; padding: 12px 24px; border-radius: 8px;">
            ${otp}
          </span>
        </div>
        <p style="font-size: 13px; color: #475569; line-height: 1.5;">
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
  });
}
