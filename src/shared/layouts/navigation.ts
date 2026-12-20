import { Sparkles, FileText, Bell, MessageSquare, Bus, BookOpen, ToggleRight, type LucideIcon } from 'lucide-react';
import type { TenantFeatureKey } from '@/shared/types/auth';

export const TENANT_FEATURE_LABELS: Record<TenantFeatureKey, { label: string; description: string; icon: LucideIcon }> = {
  ai_smart_notes: {
    label: 'AI notes for students',
    description: 'Adaptive concept summaries and exam prep notes for students',
    icon: Sparkles,
  },
  ai_question_paper: {
    label: 'Question papers',
    description: 'Automated test generation and reusable teacher question banks',
    icon: FileText,
  },
  ivr_calls: {
    label: 'Automatic calls',
    description: 'Scheduled voice alerts for pending school fee balances',
    icon: Bell,
  },
  whatsapp_alerts: {
    label: 'WhatsApp messages',
    description: 'Instant parent notifications with payment links and updates',
    icon: MessageSquare,
  },
  bus_tracking: {
    label: 'Live bus tracking',
    description: 'Route monitoring, trip status updates, and pickup manifests',
    icon: Bus,
  },
  digital_library: {
    label: 'Digital library',
    description: 'Browse school books and track issued return dates',
    icon: BookOpen,
  },
  gamification: {
    label: 'Badges',
    description: 'Recognition badges for attendance and homework consistency',
    icon: ToggleRight,
  },
};
