import { Sparkles, FileText, Bell, MessageSquare, Bus, BookOpen, ToggleRight, type LucideIcon } from 'lucide-react';
import type { TenantFeatureKey } from '@/shared/types/auth';

export const TENANT_FEATURE_LABELS: Record<TenantFeatureKey, { label: string; description: string; icon: LucideIcon }> = {
  ai_smart_notes: {
    label: 'AI Smart Notes',
    description: 'Adaptive concept summaries and exam prep notes for students',
    icon: Sparkles,
  },
  ai_question_paper: {
    label: 'Question Paper Generator',
    description: 'Automated test generation and reusable teacher question banks',
    icon: FileText,
  },
  ivr_calls: {
    label: 'Automated Voice Reminders',
    description: 'Scheduled voice alerts for pending school fee balances',
    icon: Bell,
  },
  whatsapp_alerts: {
    label: 'WhatsApp Alerts',
    description: 'Instant parent notifications with payment links and updates',
    icon: MessageSquare,
  },
  bus_tracking: {
    label: 'Live Transport Tracking',
    description: 'Route monitoring, trip status updates, and pickup manifests',
    icon: Bus,
  },
  digital_library: {
    label: 'Digital Library Catalog',
    description: 'Browse school books and track issued return dates',
    icon: BookOpen,
  },
  gamification: {
    label: 'Student Achievement Badges',
    description: 'Recognition badges for attendance and homework consistency',
    icon: ToggleRight,
  },
};
