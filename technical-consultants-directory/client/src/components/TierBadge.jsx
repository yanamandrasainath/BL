import React from 'react';
import { Award, CheckCircle2, Shield, Sparkles, UserCheck } from 'lucide-react';

const BADGE_STYLES = {
  1: {
    label: 'Standard Member',
    classes: 'bg-slate-100 text-slate-700 border-slate-300',
    Icon: UserCheck
  },
  2: {
    label: 'Verified Consultant',
    classes: 'bg-blue-100 text-blue-800 border-blue-300',
    Icon: CheckCircle2
  },
  3: {
    label: 'Premium Consultant',
    classes: 'bg-teal-100 text-teal-800 border-teal-300',
    Icon: Shield
  },
  4: {
    label: 'Exclusive Partner',
    classes: 'bg-amber-100 text-amber-900 border-amber-300',
    Icon: Award
  }
};

export function TierBadge({ tier = 1, size = 'sm' }) {
  const cfg = BADGE_STYLES[tier] || BADGE_STYLES[1];
  const Icon = cfg.Icon;
  const pad = size === 'md' ? 'px-3 py-1 text-xs' : 'px-2.5 py-0.5 text-xs';
  return (
    <span className={`inline-flex items-center gap-1.5 font-semibold rounded-md border ${cfg.classes} ${pad}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>Tier {tier}: {cfg.label}</span>
    </span>
  );
}

export function ShowcaseBadge({ label }) {
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-semibold rounded-md bg-slate-900 text-white border border-slate-900">
      <Sparkles className="w-3 h-3" />
      <span>{label}</span>
    </span>
  );
}
