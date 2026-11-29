import * as joi from 'joi';

const PLACEHOLDER_SECRETS = [
  'change_me',
  'changeme',
  'secret',
  '123456',
  'password',
  'placeholder',
];

const secretRule = (label: string): joi.StringSchema =>
  joi
    .string()
    .min(32)
    .required()
    .custom((value: string, helpers) => {
      const ancestors = helpers.state.ancestors as Array<{
        NODE_ENV?: string;
      }>;
      const root = ancestors[0];
      if (root?.NODE_ENV !== 'production') return value;
      const lowered = value.toLowerCase();
      if (PLACEHOLDER_SECRETS.some((p) => lowered.includes(p))) {
        return helpers.error('any.invalid');
      }
      return value;
    })
    .messages({
      'string.min': `"${label}" must be at least 32 characters`,
      'any.invalid': `"${label}" must not contain a placeholder value in production`,
    });

const optionalSecretRule = (label: string): joi.StringSchema =>
  joi
    .string()
    .min(16)
    .allow('')
    .optional()
    .custom((value: string, helpers) => {
      if (!value) return value;
      const ancestors = helpers.state.ancestors as Array<{
        NODE_ENV?: string;
      }>;
      const root = ancestors[0];
      if (root?.NODE_ENV !== 'production') return value;
      const lowered = value.toLowerCase();
      if (PLACEHOLDER_SECRETS.some((p) => lowered.includes(p))) {
        return helpers.error('any.invalid');
      }
      return value;
    })
    .messages({
      'string.min': `"${label}" must be at least 16 characters when set`,
      'any.invalid': `"${label}" must not contain a placeholder value in production`,
    });

const otpTtlSeconds = joi.number().integer().min(30).max(86400);

export const EnvSchema = joi.object({
  // APP
  NODE_ENV: joi.string().valid('development', 'production', 'test').required(),
  APP_NAME: joi.string().required(),
  APP_PORT: joi.number().required(),
  API_PREFIX: joi.string().required(),
  API_VERSION: joi.string().required(),
  BOOTSTRAP_SUPER_ADMIN_EMAIL: joi.string().email().optional(),
  BOOTSTRAP_SUPER_ADMIN_PASSWORD: joi.string().optional(),
  BOOTSTRAP_SUPER_ADMIN_NAME: joi.string().optional(),
  APP_ROOT_DOMAIN: joi.string().required(),
  // DB
  DB_NAME: joi.string().required(),
  DB_HOST: joi.string().required(),
  DB_PORT: joi.number().required(),
  DB_USERNAME: joi.string().required(),
  DB_PASSWORD: joi.string().required(),
  DB_SYNCHRONIZE: joi.boolean().valid(false).required(),
  DB_SYNCHRONIZE_TENANTS: joi.boolean().valid(false).default(false),
  DB_LOGGING: joi.boolean().required(),
  DB_SSL: joi.boolean().required(),
  TENANT_POOL_SIZE: joi.number().required(),
  TENANT_STORAGE_CAPACITY_BYTES: joi.number().integer().min(0).required(),
  TENANT_DB_CAPACITY_BYTES: joi.number().integer().min(0).required(),
  // Per-statement PostgreSQL timeout in milliseconds; 0 disables it.
  DB_STATEMENT_TIMEOUT_MS: joi.number().integer().min(0).default(30000),
  // R2 Object Storage
  R2_ACCOUNT_ID: joi.string().required(),
  R2_ACCESS_KEY_ID: joi.string().required(),
  R2_SECRET_ACCESS_KEY: secretRule('R2_SECRET_ACCESS_KEY'),
  R2_BUCKET: joi.string().required(),
  R2_PUBLIC_URL: joi.string().uri().required(),
  // Upload limits
  MAX_FILE_SIZE: joi.number().integer().min(1).required(),
  MAX_PRODUCT_IMAGES: joi.number().integer().min(1).required(),
  // JWT
  JWT_ACCESS_SECRET: secretRule('JWT_ACCESS_SECRET'),
  JWT_REFRESH_SECRET: secretRule('JWT_REFRESH_SECRET'),
  JWT_ACCESS_EXPIRES_IN: joi.string().required(),
  JWT_REFRESH_EXPIRES_IN: joi.string().required(),
  JWT_ISSUER: joi
    .string()
    .when('NODE_ENV', {
      is: 'production',
      then: joi.required(),
      otherwise: joi.optional(),
    })
    .messages({
      'any.required':
        '"JWT_ISSUER" must be set explicitly in production (no saas_store fallback)',
    }),
  JWT_AUDIENCE: joi
    .string()
    .when('NODE_ENV', {
      is: 'production',
      then: joi.required(),
      otherwise: joi.optional(),
    })
    .messages({
      'any.required':
        '"JWT_AUDIENCE" must be set explicitly in production (no saas_store fallback)',
    }),
  //  Password Hashing
  BCRYPT_ROUNDS: joi.number().required(),

  // Logging
  LOG_LEVEL: joi.string().required(),

  // Throttling
  THROTTLE_TTL: joi.number().required(),
  THROTTLE_LIMIT: joi.number().required(),

  // Response cache (Redis only)
  CACHE_ENABLED: joi.boolean().default(true),
  CACHE_MAX_ENTRY_BYTES: joi.number().integer().min(1).default(262144),
  CACHE_MAX_INFLIGHT: joi.number().integer().min(1).default(100),
  CACHE_OPERATION_TIMEOUT_MS: joi.number().integer().min(1).default(50),
  CACHE_PRODUCTS_TTL_SECONDS: joi.number().integer().min(1).default(30),
  CACHE_CATEGORIES_TTL_SECONDS: joi.number().integer().min(1).default(300),
  CACHE_PLANS_TTL_SECONDS: joi.number().integer().min(1).default(300),
  // Redis-backed cache. Required: Redis is the only cache store.
  REDIS_URL: joi
    .string()
    .uri({ scheme: ['redis', 'rediss'] })
    .required(),
  CACHE_REDIS_TLS: joi.boolean().default(false),
  CACHE_REDIS_CONNECT_TIMEOUT_MS: joi.number().integer().min(1).default(1000),
  CACHE_REDIS_COMMAND_TIMEOUT_MS: joi.number().integer().min(1).default(50),
  CACHE_REDIS_SAFETY_TTL_SECONDS: joi.number().integer().min(1).default(600),

  // CORS
  CORS_ORIGIN: joi.string().required(),
  CORS_CREDENTIALS: joi.boolean().required(),
  // Payments
  STRIPE_SECRET_KEY: secretRule('STRIPE_SECRET_KEY').required(),
  STRIPE_PUBLISHABLE_KEY: joi.string().required(),
  STRIPE_WEBHOOK_SECRET: secretRule('STRIPE_WEBHOOK_SECRET').required(),
  STRIPE_APPLICATION_FEE_BPS: joi
    .number()
    .integer()
    .min(0)
    .max(10000)
    .allow(null, '')
    .default(0),
  STRIPE_ONBOARDING_RETURN_URL: joi.string().uri().optional().allow(''),
  STRIPE_ONBOARDING_REFRESH_URL: joi.string().uri().optional().allow(''),
  // Seeding safety: production seeding additionally requires --force on the CLI.
  SEED_ALLOW_PRODUCTION: joi.boolean().default(false),
  // Email OTP
  OTP_LENGTH: joi.number().integer().min(4).max(10).default(6),
  OTP_EXPIRATION_SECONDS: otpTtlSeconds,
  // Nest copies Joi defaults into process.env before buildEnv reads either key.
  OTP_TTL_SECONDS: otpTtlSeconds.default(
    joi.ref('OTP_EXPIRATION_SECONDS', {
      adjust: (legacy?: number) => legacy ?? 300,
    }),
  ),
  OTP_MAX_ATTEMPTS: joi.number().integer().min(1).max(20).default(5),
  OTP_RESEND_COOLDOWN_SECONDS: joi
    .number()
    .integer()
    .min(0)
    .max(3600)
    .default(60),
  OTP_MAX_REQUESTS: joi.number().integer().min(1).max(50).default(5),
  OTP_REQUEST_WINDOW_SECONDS: joi
    .number()
    .integer()
    .min(60)
    .max(604800)
    .default(3600),
  OTP_HASH_SECRET: secretRule('OTP_HASH_SECRET'),
  OTP_REQUIRE_EMAIL_VERIFIED: joi.boolean().default(false),
  // Email delivery
  EMAIL_PROVIDER: joi.string().valid('smtp', 'log', 'memory').default('smtp'),
  EMAIL_FROM_ADDRESS: joi.string().email().required(),
  EMAIL_SERVICE: joi.string().default('gmail'),
  EMAIL_FROM_NAME: joi.string().optional().allow(''),
  SMTP_HOST: joi.string().when('EMAIL_PROVIDER', {
    is: 'smtp',
    then: joi.required(),
    otherwise: joi.optional().allow(''),
  }),
  SMTP_PORT: joi.number().integer().min(1).max(65535).when('EMAIL_PROVIDER', {
    is: 'smtp',
    then: joi.required(),
    otherwise: joi.optional(),
  }),
  SMTP_USER: joi.string().optional().allow(''),
  SMTP_PASSWORD: optionalSecretRule('SMTP_PASSWORD'),
  SMTP_SECURE: joi.boolean().default(true),
});
