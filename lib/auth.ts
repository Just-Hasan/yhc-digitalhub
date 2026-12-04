import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { admin } from "better-auth/plugins";
import { nextCookies } from "better-auth/next-js";
import { prisma } from "./prisma";

export const auth = betterAuth({
    database: prismaAdapter(prisma, {
        provider: "mysql",
    }),
    emailAndPassword: {
        enabled: true,
        // Pendaftaran mandiri tidak dibuka untuk publik; user dibuat/diimpor oleh admin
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
        },
    },
    plugins: [
        admin({
            defaultRole: "user",
        }),
        nextCookies(),
    ],
});

export type Session = typeof auth.$Infer.Session;
export type AuthUser = typeof auth.$Infer.Session.user;