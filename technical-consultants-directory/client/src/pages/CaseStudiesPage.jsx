import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, MessageSquare } from 'lucide-react';
import { apiFetch, useSeo } from '../lib/api';

export function CaseStudiesPage() {
  useSeo({
    title: 'Architecture Case Studies',
    description:
      'Read verified project case studies on scaling AI-generated backends, WordPress concurrency recovery, and stack migrations.'
  });

  const [items, setItems] = useState([]);

  useEffect(() => {
    apiFetch('/api/case-studies')
      .then((res) => setItems(res.items || []))
      .catch(() => {});
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blue-700 mb-1">
          <BookOpen className="w-4 h-4" />
          <span>Published Engineering Case Studies</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
          Verified Project Case Studies & Discussions
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Examine real architectural outcomes and join open discussions between clients and consultants.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {items.map((cs) => (
          <article key={cs.id} className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <span className="inline-block text-xs font-semibold bg-blue-50 text-blue-800 px-2.5 py-0.5 rounded">
                {cs.category}
              </span>
              <h2 className="text-xl font-bold text-slate-900">
                <Link to={`/case-studies/${cs.slug}`} className="hover:text-blue-700">
                  {cs.title}
                </Link>
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">{cs.summary}</p>
              <div className="flex flex-wrap gap-2">
                {cs.metrics.map((m) => (
                  <span key={m} className="text-xs font-semibold bg-teal-50 text-teal-800 border border-teal-200 px-2.5 py-1 rounded">
                    {m}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span className="inline-flex items-center gap-1">
                <MessageSquare className="w-3.5 h-3.5" />
                {cs.comment_count || 0} comments
              </span>
              <Link
                to={`/case-studies/${cs.slug}`}
                className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline"
              >
                <span>Read & Discuss</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
