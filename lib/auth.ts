import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { prisma } from "./prisma";
import { admin, emailOTP } from "better-auth/plugins";
import { kirimEmailOtpResetPassword } from "@/lib/mailer";

function resolveTrustedOrigins(): string[] {
  const candidates = [
    process.env.BETTER_AUTH_URL,
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : undefined,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
    process.env.VERCEL_BRANCH_URL
      ? `https://${process.env.VERCEL_BRANCH_URL}`
      : undefined,
  ];

  const origins = new Set<string>();
  for (const raw of candidates) {
    const trimmed = raw?.trim();
    if (!trimmed) continue;
    try {
      origins.add(new URL(trimmed).origin);
    } catch {
      // Abaikan URL tidak valid
    }
  }
  return Array.from(origins);
}

const resolvedBaseUrl =
  process.env.BETTER_AUTH_URL?.trim() ||
  process.env.NEXT_PUBLIC_APP_URL?.trim() ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : undefined) ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined);

export const auth = betterAuth({
  ...(resolvedBaseUrl ? { baseURL: resolvedBaseUrl } : {}),
  trustedOrigins: resolveTrustedOrigins(),
  database: prismaAdapter(prisma, {
    provider: "mysql",
  }),
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
  },
  user: {
    additionalFields: {
      nrp: {
        type: "string",
        required: false,
        input: true,
      },
      unitKerjaId: {
        type: "number",
        required: false,
        input: true,
      },
      jenjangJabatan: {
        type: "string",
        required: false,
        defaultValue: "STAF",
        input: true,
      },
      namaJabatan: {
        type: "string",
        required: false,
        input: true,
      },
      statusAktif: {
        type: "boolean",
        required: false,
        defaultValue: true,
        input: false,
      },
      isTimPartnership: {
        type: "boolean",
        required: false,
        defaultValue: false,
        input: false,
      },
      isHumanCapital: {
        type: "boolean",
        required: false,
        defaultValue: false,
        input: false,
      },
      isAdminUnit: {
        type: "boolean",
        required: false,
        defaultValue: false,
        input: false,
      },
    },
  },
  socialProviders: {
    google: {
      clientId:
        process.env.GOOGLE_AUTH_CLIENT_ID?.trim() ||
        process.env.GOOGLE_DRIVE_CLIENT_ID?.trim() ||
        "",
      clientSecret:
        process.env.GOOGLE_AUTH_CLIENT_SECRET?.trim() ||
        process.env.GOOGLE_DRIVE_CLIENT_SECRET?.trim() ||
        "",
      // KUNCI UTAMA: melarang pembuatan user baru via Google OAuth
      disableSignUp: true,
    },
  },
  account: {
    accountLinking: {
      enabled: true,
      trustedProviders: ["google"],
    },
  },
  plugins: [
    admin({
      defaultRole: "user",
    }),
    emailOTP({
      otpLength: 6,
      expiresIn: 300,
      allowedAttempts: 5,
      async sendVerificationOTP({ email, otp, type }) {
        if (type !== "forget-password") return;

        const targetUser = await prisma.user.findUnique({
          where: { email: email.toLowerCase() },
          select: { id: true, name: true, banned: true },
        });
        if (!targetUser || targetUser.banned) return;

        await kirimEmailOtpResetPassword({
          to: email.toLowerCase(),
          nama: targetUser.name,
          otp,
        });
      },
    }),
    nextCookies(),
  ],
});

export type Session = typeof auth.$Infer.Session;
export type AuthUser = typeof auth.$Infer.Session.user;
