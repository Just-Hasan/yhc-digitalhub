import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../generated/prisma/client";

const useSsl = process.env.DATABASE_SSL?.trim().toLowerCase() === "true";
const rejectUnauthorized =
  process.env.DATABASE_SSL_REJECT_UNAUTHORIZED?.trim().toLowerCase() !==
  "false";

const adapter = new PrismaMariaDb({
  host: process.env.DATABASE_HOST,
  port: Number(process.env.DATABASE_PORT || 3306),
  user: process.env.DATABASE_USER,
  password: process.env.DATABASE_PASSWORD,
  database: process.env.DATABASE_NAME,
  connectionLimit: Number(process.env.DATABASE_CONNECTION_LIMIT || 5),
  allowPublicKeyRetrieval: true,
  ...(useSsl ? { ssl: { rejectUnauthorized } } : {}),
});

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;