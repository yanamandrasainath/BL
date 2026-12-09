import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, MessageSquare, Send } from 'lucide-react';
import { apiFetch, useSeo } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { TierBadge } from '../components/TierBadge';

export function CaseStudyDetailPage() {
  const { slug } = useParams();
  const { user } = useAuth();
  const [cs, setCs] = useState(null);
  const [comments, setComments] = useState([]);
  const [body, setBody] = useState('');
  const [guestName, setGuestName] = useState('');
  const [guestRole, setGuestRole] = useState('client');

  useSeo({
    title: cs ? cs.title : 'Case Study',
    description: cs ? cs.summary : 'Technical architecture case study.'
  });

  useEffect(() => {
    apiFetch(`/api/case-studies/${slug}`)
      .then((res) => {
        setCs(res.caseStudy);
        setComments(res.comments || []);
      })
      .catch(() => setCs(null));
  }, [slug]);

  const handleComment = async (e) => {
    e.preventDefault();
    if (!body.trim()) return;
    const res = await apiFetch(`/api/case-studies/${slug}/comments`, {
      method: 'POST',
      body: JSON.stringify({
        body,
        authorName: guestName,
        authorRole: guestRole
      })
    });
    setComments((prev) => [...prev, res.comment]);
    setBody('');
  };

  if (!cs) {
    return <div className="max-w-4xl mx-auto px-4 py-12 text-sm text-slate-600">Loading case study...</div>;
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <Link to="/case-studies" className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:underline">
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>All Case Studies</span>
      </Link>

      <article className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8 space-y-5">
        <span className="inline-block text-xs font-semibold bg-blue-50 text-blue-800 px-2.5 py-1 rounded">
          {cs.category}
        </span>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">{cs.title}</h1>
        <p className="text-xs text-slate-500">
          Published by {cs.author_name} · {cs.published_at.slice(0, 10)}
        </p>

        <div className="flex flex-wrap gap-2">
          {cs.metrics.map((m) => (
            <span key={m} className="text-xs font-semibold bg-teal-50 text-teal-800 border border-teal-200 px-3 py-1 rounded">
              {m}
            </span>
          ))}
        </div>

        <div className="prose prose-slate max-w-none text-sm text-slate-700 leading-relaxed whitespace-pre-line border-t border-slate-100 pt-5">
          {cs.content}
        </div>
      </article>

      {/* Open Discussion Section */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-blue-700" />
          <h2 className="text-lg font-bold text-slate-900">
            Open Client & Consultant Discussion ({comments.length})
          </h2>
        </div>

        <div className="space-y-3">
          {comments.map((cm) => (
            <div key={cm.id} className="bg-slate-50 border border-slate-200 rounded-md p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-slate-900">{cm.author_name}</span>
                  <span className="text-[11px] uppercase font-semibold bg-slate-200 text-slate-700 px-2 py-0.5 rounded">
                    {cm.author_role}
                  </span>
                  {cm.author_tier > 0 && <TierBadge tier={cm.author_tier} />}
                </div>
                <span className="text-xs text-slate-400">{cm.created_at.slice(0, 10)}</span>
              </div>
              <p className="text-sm text-slate-700">{cm.body}</p>
            </div>
          ))}
        </div>

        <form onSubmit={handleComment} className="border-t border-slate-200 pt-4 space-y-3">
          <h3 className="text-sm font-bold text-slate-900">Add to the Discussion</h3>
          {!user && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="Your name"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                className="border border-slate-300 rounded-md px-3 py-2 text-sm"
              />
              <select
                value={guestRole}
                onChange={(e) => setGuestRole(e.target.value)}
                className="border border-slate-300 rounded-md px-3 py-2 text-sm bg-white"
              >
                <option value="client">Posting as Client</option>
                <option value="consultant">Posting as Consultant</option>
              </select>
            </div>
          )}
          <textarea
            rows={3}
            required
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Share architectural feedback, follow-up questions, or implementation notes..."
            className="w-full border border-slate-300 rounded-md p-3 text-sm"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold px-4 py-2 rounded-md"
          >
            <Send className="w-4 h-4" />
            <span>Post Comment</span>
          </button>
        </form>
      </section>
    </div>
  );
}
