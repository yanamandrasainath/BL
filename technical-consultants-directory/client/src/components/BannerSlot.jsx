import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Megaphone } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';

export function BannerSlot({ slotKey, compact = false }) {
  const { banners } = useAuth();
  const banner = banners.find((b) => b.slot_key === slotKey);
  if (!banner) return null;

  const trackClick = () => {
    apiFetch(`/api/banners/${slotKey}/click`, { method: 'POST' }).catch(() => {});
  };

  if (compact) {
    return (
      <div className="bg-slate-900 text-white border border-slate-800 rounded-xl p-5 h-full flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider bg-blue-700 text-white px-2 py-0.5 rounded">
              <Megaphone className="w-3 h-3" />
              {banner.badge_label}
            </span>
            <span className="text-[11px] text-slate-400">{banner.sponsor_name}</span>
          </div>
          <h3 className="text-base font-bold leading-snug mb-2">{banner.title}</h3>
          <p className="text-xs text-slate-300 leading-relaxed mb-4">{banner.subtitle}</p>
        </div>
        <Link
          to={banner.cta_url}
          onClick={trackClick}
          className="inline-flex items-center justify-center gap-1.5 w-full bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold px-3 py-2 rounded-md transition-colors"
        >
          <span>{banner.cta_text}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-slate-900 text-white border border-slate-800 rounded-lg p-5 sm:p-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-3xl">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide bg-blue-700 text-white px-2.5 py-0.5 rounded">
              <Megaphone className="w-3.5 h-3.5" />
              {banner.badge_label}
            </span>
            <span className="text-xs text-slate-400">Partner Space · {banner.sponsor_name}</span>
          </div>
          <h3 className="text-lg font-bold text-white">{banner.title}</h3>
          <p className="text-sm text-slate-300">{banner.subtitle}</p>
        </div>
        <Link
          to={banner.cta_url}
          onClick={trackClick}
          className="inline-flex items-center justify-center gap-2 shrink-0 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold px-5 py-2.5 rounded-md transition-colors"
        >
          <span>{banner.cta_text}</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
