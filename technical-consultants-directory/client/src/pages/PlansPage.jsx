import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Lock, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSeo } from '../lib/api';
import { TierBadge } from '../components/TierBadge';
import { CheckoutModal } from '../components/CheckoutModal';

export function PlansPage() {
  useSeo({
    title: '4x2 Tiered Membership Plans & Pricing',
    description:
      'Compare all 8 consultant membership plans across 4 project-unlocked tiers and optional $50/mo Homepage Featured placement.'
  });

  const { user, meta } = useAuth();
  const [variant, setVariant] = useState('standard'); // standard | featured | all
  const [checkoutPlan, setCheckoutPlan] = useState(null);
  const [notice, setNotice] = useState('');

  const plans = meta?.plans || [];
  const tiers = meta?.tiers || {};
  const c = user?.consultant;

  const filteredPlans = plans.filter((p) => variant === 'all' || p.variant === variant);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="max-w-3xl space-y-2">
          <h1 className="text-3xl font-bold text-slate-900">
            Simple Membership Pricing
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Start free and unlock higher tiers automatically as you complete projects. New consultants are featured on the homepage free for 30 days—add Homepage Featured anytime for $50/month.
          </p>
        </div>

        <div className="inline-flex bg-white border border-slate-300 rounded-md p-1 shrink-0">
          {[
            { id: 'standard', label: 'Base Plans (4 Tiers)' },
            { id: 'featured', label: '+ Homepage Featured ($50/mo)' },
            { id: 'all', label: 'View All 8 (4×2)' }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setVariant(tab.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded ${
                variant === tab.id ? 'bg-slate-900 text-white' : 'text-slate-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {notice && (
        <div className="bg-teal-50 border border-teal-200 text-teal-900 text-sm font-medium p-4 rounded-md">
          {notice}
        </div>
      )}

      {/* 4x2 Plan Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {filteredPlans.map((plan) => {
          const tierInfo = tiers[plan.tier] || {};
          const isCurrent = c?.planCode === plan.code;
          const unlocked = !c || c.unlockedMaxTier >= plan.tier;

          return (
            <div
              key={plan.code}
              className={`card-clean rounded-xl p-5 flex flex-col justify-between ${
                isCurrent ? 'border-blue-700 ring-1 ring-blue-700' : ''
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <TierBadge tier={plan.tier} />
                  {plan.homepageFeatured && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-slate-900 text-white px-2 py-0.5 rounded">
                      <Sparkles className="w-3 h-3" />
                      +$50/mo
                    </span>
                  )}
                </div>

                <div>
                  <h2 className="text-base font-bold text-slate-900">{plan.name}</h2>
                  <p className="text-2xl font-bold text-slate-900 mt-1">
                    ${plan.monthlyPriceUsd}
                    <span className="text-xs font-normal text-slate-500">/month</span>
                  </p>
                </div>

                <ul className="space-y-2 text-xs text-slate-700 border-t border-slate-100 pt-3">
                  <li className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-teal-700 shrink-0" />
                    <span>
                      Requires <strong>{plan.minCompletedProjects === 26 ? '> 25' : `${plan.minCompletedProjects}+`}</strong> completed projects
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-teal-700 shrink-0" />
                    <span>
                      Client lead fee:{' '}
                      <strong>
                        {plan.leadUnlockFeeUsd === 0 ? '$0 (Unlimited Free)' : `$${plan.leadUnlockFeeUsd} per lead`}
                      </strong>
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-teal-700 shrink-0" />
                    <span>
                      Direct client messaging: <strong>{plan.directChatEnabled ? 'Enabled' : 'Disabled'}</strong>
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-teal-700 shrink-0" />
                    <span>
                      Homepage Showcase:{' '}
                      <strong>{plan.homepageFeatured ? 'Always Featured' : 'First 30 days free'}</strong>
                    </span>
                  </li>
                </ul>
              </div>

              <div className="pt-5">
                {!user ? (
                  <Link
                    to="/login?mode=register"
                    className="block text-center w-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold py-2.5 rounded-md"
                  >
                    Register as Consultant
                  </Link>
                ) : user.role !== 'consultant' ? (
                  <span className="block text-center text-xs text-slate-400 py-2">
                    Consultant accounts only
                  </span>
                ) : isCurrent ? (
                  <span className="block text-center w-full bg-blue-50 text-blue-800 border border-blue-200 text-xs font-bold py-2.5 rounded-md">
                    Current Active Plan
                  </span>
                ) : unlocked ? (
                  <button
                    type="button"
                    onClick={() => setCheckoutPlan(plan)}
                    className="w-full bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold py-2.5 rounded-md"
                  >
                    {plan.monthlyPriceUsd === 0 ? 'Switch to Free Base' : `Select Plan ($${plan.monthlyPriceUsd}/mo)`}
                  </button>
                ) : (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-center gap-1 text-[11px] text-slate-500 bg-slate-100 py-2 rounded">
                      <Lock className="w-3.5 h-3.5" />
                      <span>Need {plan.minCompletedProjects}+ completed projects</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Automation Policy Explanation */}
      <div className="bg-white border border-slate-200 rounded-lg p-6 grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
        <div>
          <h3 className="font-bold text-slate-900 mb-1">Automated Monthly Renewal Reminders</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Seven days before your monthly subscription expires, the platform automatically sends a branded renewal reminder email to keep your tier benefits and homepage placement uninterrupted.
          </p>
        </div>
        <div>
          <h3 className="font-bold text-slate-900 mb-1">Non-Deactivating Automatic Downgrade</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            If a paid subscription lapses without payment, the consultant is automatically downgraded to Tier 1 (Standard Member — Free Plan) and receives a downgrade notice. Profiles are never deactivated and completed project counts remain preserved.
          </p>
        </div>
      </div>

      {checkoutPlan && (
        <CheckoutModal
          open={Boolean(checkoutPlan)}
          onClose={() => setCheckoutPlan(null)}
          title={`Activate ${checkoutPlan.name}`}
          description={`Monthly membership plan (${checkoutPlan.homepageFeatured ? 'includes $50/mo Homepage Featured placement' : 'Standard directory listing'}).`}
          purpose="membership_upgrade"
          amountUsd={checkoutPlan.monthlyPriceUsd}
          referenceId={checkoutPlan.code}
          metadata={{ planCode: checkoutPlan.code }}
          onSuccess={() => {
            setNotice(`Membership updated to ${checkoutPlan.name}. A confirmation email has been sent.`);
          }}
        />
      )}
    </div>
  );
}
