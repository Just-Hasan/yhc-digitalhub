import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../generated/prisma/client";

function cleanEnv(value?: string): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function parseDatabaseUrlFallback() {
  const rawUrl = cleanEnv(process.env.DATABASE_URL);
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl);
    const database = parsed.pathname.replace(/^\/+/, "");
    const sslParam =
      parsed.searchParams.get("sslaccept") ||
      parsed.searchParams.get("ssl") ||
      parsed.searchParams.get("sslmode");
    return {
      host: parsed.hostname || undefined,
      port: parsed.port ? Number(parsed.port) : undefined,
      user: parsed.username ? decodeURIComponent(parsed.username) : undefined,
      password: parsed.password
        ? decodeURIComponent(parsed.password)
        : undefined,
      database: database || undefined,
      wantsSsl: Boolean(
        sslParam && sslParam.toLowerCase() !== "false" && sslParam !== "0",
      ),
    };
  } catch {
    return null;
  }
}

const fromUrl = parseDatabaseUrlFallback();

const host = cleanEnv(process.env.DATABASE_HOST) || fromUrl?.host;
const port = Number(cleanEnv(process.env.DATABASE_PORT) || fromUrl?.port || 3306);
const user = cleanEnv(process.env.DATABASE_USER) || fromUrl?.user;
const password = cleanEnv(process.env.DATABASE_PASSWORD) ?? fromUrl?.password;
const database = cleanEnv(process.env.DATABASE_NAME) || fromUrl?.database;

const envSsl = cleanEnv(process.env.DATABASE_SSL)?.toLowerCase();
const isCloudHost = Boolean(
  host &&
    (host.endsWith(".tidbcloud.com") ||
      host.endsWith(".aivencloud.com") ||
      host.endsWith(".psdb.cloud")),
);
const useSsl =
  envSsl === "true" ||
  envSsl === "1" ||
  (envSsl !== "false" && (Boolean(fromUrl?.wantsSsl) || isCloudHost));

const rejectUnauthorized =
  cleanEnv(process.env.DATABASE_SSL_REJECT_UNAUTHORIZED)?.toLowerCase() !==
  "false";

const adapter = new PrismaMariaDb({
  host,
  port,
  user,
  password,
  database,
  connectionLimit: Number(cleanEnv(process.env.DATABASE_CONNECTION_LIMIT) || 5),
  // Driver mariadb default connectTimeout hanya 1000ms — terlalu singkat untuk
  // TLS handshake + cold-start TiDB Cloud Serverless dari Vercel Functions.
  connectTimeout: 10_000,
  acquireTimeout: 15_000,
  idleTimeout: 60,
  allowPublicKeyRetrieval: true,
  ...(useSsl
    ? {
        ssl: {
          minVersion: "TLSv1.2",
          rejectUnauthorized,
        },
      }
    : {}),
});

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;