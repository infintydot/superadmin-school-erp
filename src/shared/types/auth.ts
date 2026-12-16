export type TenantStatus = 'active' | 'provisioning' | 'suspended' | 'archived';

export type TenantFeatureKey =
  | 'ai_smart_notes'
  | 'ai_question_paper'
  | 'ivr_calls'
  | 'whatsapp_alerts'
  | 'bus_tracking'
  | 'digital_library'
  | 'gamification';

export type TenantFeatures = Record<TenantFeatureKey, boolean> & Record<string, boolean>;
