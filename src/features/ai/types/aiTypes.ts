export type UsageRange = '7d' | '30d' | '90d' | 'contract';

export interface UsageWindow {
  from: string;
  to: string;
  bucket: 'day' | 'month';
}

export interface UsageSums {
  requests: number;
  credits: number;
  costInr: number;
}

export interface TrendPoint extends UsageSums {
  date: string;
}

/** The first thing that stops AI from working for a school, or `live`. */
export type SchoolAiStatus =
  | 'live'
  | 'school_inactive'
  | 'platform_off'
  | 'school_off'
  | 'no_key'
  | 'no_rates'
  | 'no_plan'
  | 'not_started'
  | 'expired'
  | 'suspended'
  | 'exhausted';

export interface PlatformAiSettings {
  enabled: boolean;
  chatModel: string;
  embeddingModel: string;
  embeddingDimensions: number;
  apiKeyConfigured: boolean;
  apiKeyHint: string | null;
  encryptionKeyConfigured: boolean;
  updatedAt: string | null;
}

export interface UpdatePlatformAiInput {
  enabled?: boolean;
  chatModel?: string;
  embeddingModel?: string;
  embeddingDimensions?: number;
  /** A new key to save. `null` removes the saved key. */
  apiKey?: string | null;
}

export interface KeyCheck {
  ok: boolean;
  message: string;
  at: string;
}

export interface SchoolAiSettings {
  tenantId: string;
  enabled: boolean;
  keySource: 'school' | 'platform' | 'none';
  apiKeyConfigured: boolean;
  apiKeyHint: string | null;
  lastCheck: KeyCheck | null;
  updatedAt: string | null;
}

export interface UpdateSchoolAiInput {
  enabled?: boolean;
  apiKey?: string | null;
}

export interface SchoolAiPlan {
  creditAllowance: number;
  creditsUsed: number;
  creditsRemaining: number;
  percentUsed: number;
  contractStart: string;
  contractEnd: string;
  status: 'active' | 'suspended';
  expired: boolean;
  priceAmountInr: number;
  taxPercent: number;
  priceIncludesTax: boolean;
  netInr: number;
  taxInr: number;
  totalInr: number;
}

export interface SchoolAiRow {
  tenantId: string;
  slug: string;
  name: string;
  status: string;
  aiStatus: SchoolAiStatus;
  settings: SchoolAiSettings;
  plan: SchoolAiPlan | null;
  /** Usage in the selected range. */
  period: UsageSums;
  /** Usage since the contract started. */
  contract: UsageSums;
  marginToDateInr: number | null;
}

export interface ModelRate {
  model: string;
  kind: 'chat' | 'embedding';
  creditsPerThousandInput: number;
  creditsPerThousandOutput: number;
  pricePerMillionInputInr: number;
  pricePerMillionOutputInr: number;
}

export interface AiOverview {
  window: UsageWindow;
  platform: PlatformAiSettings;
  /** Models in use that have no price yet. AI stays blocked until they do. */
  missingRates: string[];
  rates: ModelRate[];
  totals: UsageSums & { schools: number; live: number };
  trend: TrendPoint[];
  schools: SchoolAiRow[];
}

export interface AllowanceForecast {
  averagePerDay: number;
  /** Null when the allowance lasts until the contract ends. */
  runsOutOn: string | null;
}

export interface SchoolAiAnalytics {
  window: UsageWindow;
  school: SchoolAiRow;
  platform: PlatformAiSettings;
  missingRates: string[];
  forecast: AllowanceForecast | null;
  trend: TrendPoint[];
  byFeature: Array<UsageSums & { feature: string }>;
  byModel: Array<UsageSums & { model: string; inputTokens: number; outputTokens: number }>;
}

export interface ModelOption {
  id: string;
  displayName: string;
}

export interface ModelList {
  source: 'live' | 'fallback';
  chat: ModelOption[];
  embedding: ModelOption[];
}

export interface ConnectionTest {
  ok: true;
  chatModel: string;
  embeddingModel: string;
  dimensions: number;
}
