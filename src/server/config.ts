import "server-only";
import { z } from "zod";

/**
 * Server-side configuration, read from environment variables (see .env.example).
 * Validated lazily, on first use inside a request, so `next build` succeeds without secrets
 * and a missing key produces a clear error at request time instead of a crash.
 */

const intFromEnv = (fallback: number, min: number, max: number) =>
  z.coerce.number().int().min(min).max(max).default(fallback);

const optionalString = z
  .string()
  .trim()
  .transform((v) => (v === "" ? undefined : v))
  .optional();

const MISSING_KEY = "GROQ_API_KEY is missing. Copy .env.example to .env.local and set it.";

export const serverConfigSchema = z.object({
  GROQ_API_KEY: z.string({ error: MISSING_KEY }).trim().min(1, MISSING_KEY),
  GROQ_BASE_URL: z.url().default("https://api.groq.com/openai/v1"),

  STT_MODEL: z.string().trim().min(1).default("whisper-large-v3"),
  STT_LANGUAGE: optionalString,
  STT_MAX_BYTES: intFromEnv(4_000_000, 1_000, 25_000_000),
  STT_TIMEOUT_MS: intFromEnv(20_000, 1_000, 120_000),
  STT_MAX_RETRIES: intFromEnv(1, 0, 3),

  LLM_MODEL: z.string().trim().min(1).default("openai/gpt-oss-20b"),
  LLM_REASONING_EFFORT: z.enum(["low", "medium", "high"]).default("low"),
  LLM_TEMPERATURE: z.coerce.number().min(0).max(2).default(0.2),
  LLM_TIMEOUT_MS: intFromEnv(20_000, 1_000, 120_000),
  LLM_MAX_RETRIES: intFromEnv(2, 0, 5),
  LLM_MAX_COMPLETION_TOKENS: intFromEnv(1_500, 256, 32_768),
  LLM_STRICT_SCHEMA: z.enum(["true", "false"]).default("true").transform((v) => v === "true"),

  MAX_FOLLOW_UP_QUESTIONS: intFromEnv(5, 0, 5),
});

export type ServerConfig = z.infer<typeof serverConfigSchema>;

export class ConfigError extends Error {
  constructor(public readonly issues: string[]) {
    super(`v0uch server configuration is invalid:\n- ${issues.join("\n- ")}`);
    this.name = "ConfigError";
  }
}

/** Parse an env-like record. Pure and exported for tests. Empty strings are treated as unset. */
export function parseServerConfig(env: Record<string, string | undefined>): ServerConfig {
  const cleaned = Object.fromEntries(
    Object.entries(env).filter(([, v]) => v !== undefined && v.trim() !== ""),
  );
  const result = serverConfigSchema.safeParse(cleaned);
  if (!result.success) {
    throw new ConfigError(result.error.issues.map((i) => `${i.path.join(".") || "env"}: ${i.message}`));
  }
  return result.data;
}

let cached: ServerConfig | undefined;

/** Validated config for request handlers. Throws ConfigError with a readable message. */
export function getServerConfig(): ServerConfig {
  cached ??= parseServerConfig(process.env);
  return cached;
}
