import { z } from 'zod';
import 'dotenv/config';
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';

const envSchema = z
  .object({
    // Required
    DATABASE_URL: z.string().url(),
    JWT_SECRET: z.string().min(1),
    JWT_EXPIRES_IN: z.string().min(1),
    FRONTEND_URL: z.string().url(),
    CENTRALIZADO_API_URL: z.string().url(),

    // Optional with defaults
    PORT: z.coerce.number().default(3000),
    NODE_ENV: z.enum(['development', 'production']).default('development'),
    DB_SCHEMA: z.string().default('inplanner'),
    SOCKET_INACTIVITY_TIMEOUT: z.coerce.number().default(28800000),
    JWT_PUBLIC_KEY_PATH: z.string().default('./keys/jwt-public.key'),
    ATTACHMENT_SIG_SECRET: z.string().min(32),

    // MCP (opcional): token de servicio para autenticar el endpoint /mcp.
    // Si no está definido, el servidor MCP rechaza todas las peticiones.
    MCP_AUTH_TOKEN: z.string().min(1).optional(),

    // MCP OAuth (opcional): contraseña para aprobar el consentimiento OAuth.
    MCP_OAUTH_ADMIN_PASSWORD: z.string().min(1).optional(),
    // MCP OAuth (opcional): URL pública para forzar el issuer detrás de proxies.
    MCP_PUBLIC_URL: z.string().url().optional(),

    // AWS S3
    AWS_REGION: z.string().min(1),
    AWS_ACCESS_KEY_ID: z.string().min(1),
    AWS_SECRET_ACCESS_KEY: z.string().min(1),
    S3_BUCKET_NAME: z.string().min(1),

    // Future ML
    ML_API_URL: z.string().default('http://localhost:8000'),
    REDIS_HOST: z.string().default('localhost'),
    REDIS_PORT: z.coerce.number().default(6379),
    PREDICTION_CACHE_TTL_SECONDS: z.coerce.number().default(600),
  })
  .passthrough();

export function validateEnv(config: Record<string, unknown>) {
  const result = envSchema.safeParse(config);
  if (!result.success) {
    console.error('Variables de entorno inválidas o faltantes:');
    for (const issue of result.error.issues) {
      const path = issue.path.join('.');
      console.error(`  - ${path}: ${issue.message}`);
    }
    process.exit(1);
  }
  return result.data;
}

export type Env = z.infer<typeof envSchema>;

export const envs = {
  centralizadoApiUrl: process.env.CENTRALIZADO_API_URL || '',
  jwtPublicKeyPath: process.env.JWT_PUBLIC_KEY_PATH || './keys/jwt-public.key',
};

const keyPath = join(__dirname, '../../keys/jwt-public.key');
export const jwtPublicKey: string = readFileSync(keyPath, 'utf8');

/**
 * Rotación de la clave del Centralizado sin cortes. Si existe
 * `keys/jwt-public-next.key` (la pública NUEVA), los tokens se aceptan
 * firmados con cualquiera de las dos. Así InPlanner se despliega antes de que
 * el Centralizado cambie de clave, sin coordinar al segundo con Render.
 * Terminada la rotación: la nueva pasa a `jwt-public.key` y se borra la `-next`.
 */
const nextKeyPath = join(__dirname, '../../keys/jwt-public-next.key');
const jwtPublicKeyNext: string | null = existsSync(nextKeyPath)
  ? readFileSync(nextKeyPath, 'utf8')
  : null;

export const jwtPublicKeys: readonly string[] = jwtPublicKeyNext
  ? [jwtPublicKey, jwtPublicKeyNext]
  : [jwtPublicKey];
