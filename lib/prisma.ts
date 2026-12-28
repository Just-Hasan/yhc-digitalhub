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

const envHost = cleanEnv(process.env.DATABASE_HOST);
const usingUrlFallback = !envHost && Boolean(fromUrl?.host);

const host = envHost || fromUrl?.host;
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
  (envSsl !== "false" &&
    ((usingUrlFallback && Boolean(fromUrl?.wantsSsl)) || isCloudHost));

const rejectUnauthorized =
  cleanEnv(process.env.DATABASE_SSL_REJECT_UNAUTHORIZED)?.toLowerCase() !==
  "false";

// TiDB Cloud Serverless sering macet (pool timeout active=N idle=0) bila memakai
// binary prepared-statement protocol (COM_STMT_PREPARE/CLOSE) & COM_RESET_CONNECTION
// dari driver mariadb di lingkungan serverless. Gunakan text protocol untuk cloud DB.
const envTextProtocol = cleanEnv(
  process.env.DATABASE_USE_TEXT_PROTOCOL,
)?.toLowerCase();
const useTextProtocol =
  envTextProtocol === "true" ||
  envTextProtocol === "1" ||
  (envTextProtocol !== "false" && (isCloudHost || useSsl));

const defaultConnectionLimit = process.env.VERCEL === "1" ? 15 : 10;

const adapter = new PrismaMariaDb(
  {
    host,
    port,
    user,
    password,
    database,
    connectionLimit: Number(
      cleanEnv(process.env.DATABASE_CONNECTION_LIMIT) || defaultConnectionLimit,
    ),
    minimumIdle: 0,
    // Tutup koneksi idle dalam 30 detik agar tidak menumpuk di TiDB Cloud Serverless
    idleTimeout: 30,
    connectTimeout: 10_000,
    acquireTimeout: 20_000,
    // JANGAN menyetel socketTimeout singkat di Vercel Fluid Compute: saat container
    // sempat freeze >15 detik lalu thaw, timer socketTimeout langsung memutus query
    // aktif (Code 45026: socket timeout). Validasi koneksi dilakukan lewat ping sebelum pakai.
    minDelayValidation: 500,
    pingTimeout: 3_000,
    keepAliveDelay: 10_000,
    // Hindari COM_RESET_CONNECTION per-query yang lambat & rawan macet di TiDB Serverless
    resetAfterUse: false,
    allowPublicKeyRetrieval: true,
    ...(useSsl
      ? {
          ssl: {
            minVersion: "TLSv1.2",
            rejectUnauthorized,
          },
        }
      : {}),
  },
  {
    useTextProtocol,
  },
);

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;