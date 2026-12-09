import React, { useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, FileText, MessageSquare, Star } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { TierBadge } from '../TierBadge';

export function MyConsultantsSection({ onNavigateSection, onRefreshOverview }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [notesDraft, setNotesDraft] = useState('');

  const loadConsultants = async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/client/consultants');
      setItems(res.items || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConsultants();
  }, []);

  const updateEngagement = async (id, patch) => {
    await apiFetch(`/api/client/consultants/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch)
    });
    setEditingId(null);
    await loadConsultants();
    if (onRefreshOverview) onRefreshOverview();
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <h2 className="text-xl font-bold text-slate-900">My Consultants</h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Track selected and hired consultants, project agreements, consultation history, documentation deliverables, and submit reviews upon completion.
        </p>
      </div>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
          Loading connected consultants...
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
          No consultants hired yet. Accept a proposal in "My Proposals" or hire an expert from "Find Consultants".
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item) => (
            <div key={item.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-slate-900 text-white font-bold text-xs flex items-center justify-center">
                    {item.avatarInitials}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-slate-900">{item.consultantName}</h3>
                      <TierBadge tier={item.tier} />
                    </div>
                    <p className="text-xs text-slate-600">{item.consultantHeadline}</p>
                  </div>
                </div>

                <select
                  value={item.workStatus}
                  onChange={(e) => updateEngagement(item.id, { workStatus: e.target.value })}
                  className="text-xs font-semibold border border-slate-300 rounded-md px-2.5 py-1.5 bg-white"
                >
                  <option value="Active">Active</option>
                  <option value="In progress">In progress</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>

              <div className="text-xs text-slate-700 grid grid-cols-1 sm:grid-cols-2 gap-2 bg-slate-50 p-3 rounded-lg border border-slate-200">
                <div>
                  <span className="text-slate-500">Project Assigned:</span>{' '}
                  <strong>{item.projectTitle}</strong>
                </div>
                <div>
                  <span className="text-slate-500">Consultations Held:</span>{' '}
                  <strong>{item.consultationsCount}</strong>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-slate-500">Agreement Details:</span>{' '}
                  {item.agreementDetails || 'Standard fractional advisory agreement'}
                </div>
              </div>

              <div className="text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-700 flex items-center gap-1">
                    <FileText className="w-3.5 h-3.5 text-blue-700" />
                    <span>Documentation & Deliverables</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(editingId === item.id ? null : item.id);
                      setNotesDraft(item.deliverablesNotes || '');
                    }}
                    className="text-blue-700 font-semibold hover:underline"
                  >
                    {editingId === item.id ? 'Cancel' : 'Update Deliverables'}
                  </button>
                </div>

                {editingId === item.id ? (
                  <div className="mt-2 space-y-2">
                    <textarea
                      rows={3}
                      value={notesDraft}
                      onChange={(e) => setNotesDraft(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-md text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => updateEngagement(item.id, { deliverablesNotes: notesDraft })}
                      className="px-3 py-1.5 rounded bg-blue-700 text-white font-semibold text-xs"
                    >
                      Save Deliverables
                    </button>
                  </div>
                ) : (
                  <p className="mt-1 text-slate-600">
                    {item.deliverablesNotes || 'No handoff documentation notes recorded yet.'}
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onNavigateSection('messages', { consultantId: item.consultantId })}
                  className="px-3 py-1.5 rounded-md border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  Open Messages
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateSection('reviews', { consultantId: item.consultantId })}
                  className="px-3 py-1.5 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
                >
                  {item.reviewed ? `Reviewed (${item.reviewRating}★)` : 'Leave Review'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function ReviewsSection({ preselectedConsultantId, onRefreshOverview }) {
  const [consultants, setConsultants] = useState([]);
  const [myReviews, setMyReviews] = useState([]);
  const [form, setForm] = useState({
    consultantId: preselectedConsultantId || '',
    rating: 5,
    communicationRating: 5,
    technicalRating: 5,
    deliveryRating: 5,
    comment: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const loadData = async () => {
    const [cRes, rRes] = await Promise.all([
      apiFetch('/api/consultants'),
      apiFetch('/api/client/reviews')
    ]);
    setConsultants(cRes.items || []);
    setMyReviews(rRes.items || []);
    if (!form.consultantId && cRes.items?.length) {
      setForm((prev) => ({ ...prev, consultantId: String(cRes.items[0].id) }));
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (preselectedConsultantId) {
      setForm((prev) => ({ ...prev, consultantId: String(preselectedConsultantId) }));
    }
  }, [preselectedConsultantId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setNotice('');
    try {
      await apiFetch(`/api/consultants/${form.consultantId}/reviews`, {
        method: 'POST',
        body: JSON.stringify({
          rating: Number(form.rating),
          communicationRating: Number(form.communicationRating),
          technicalRating: Number(form.technicalRating),
          deliveryRating: Number(form.deliveryRating),
          comment: form.comment
        })
      });
      setNotice('Verified client review published successfully.');
      setForm((prev) => ({ ...prev, comment: '' }));
      await loadData();
      if (onRefreshOverview) onRefreshOverview();
    } catch (err) {
      setError(err.message || 'Unable to submit review.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <h2 className="text-xl font-bold text-slate-900">Reviews & Ratings</h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Submit verified client ratings across communication, technical knowledge, and project delivery.
        </p>

        {error && (
          <div className="mt-4 p-3 rounded bg-red-50 border border-red-200 text-sm text-red-700">
            {error}
          </div>
        )}
        {notice && (
          <div className="mt-4 p-3 rounded bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>{notice}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Consultant</label>
            <select
              value={form.consultantId}
              onChange={(e) => setForm({ ...form, consultantId: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-md"
            >
              {consultants.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} — {c.roleType}
                </option>
              ))}
            </select>
          </div>

          {[
            ['rating', 'Overall Rating (1–5)'],
            ['communicationRating', 'Communication (1–5)'],
            ['technicalRating', 'Technical Knowledge (1–5)'],
            ['deliveryRating', 'Project Delivery (1–5)']
          ].map(([key, label]) => (
            <div key={key}>
              <label className="block text-xs font-semibold text-slate-700 mb-1">{label}</label>
              <select
                value={form[key]}
                onChange={(e) => setForm({ ...form, [key]: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              >
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    {n} ★
                  </option>
                ))}
              </select>
            </div>
          ))}

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Written Feedback</label>
            <textarea
              rows={3}
              required
              value={form.comment}
              onChange={(e) => setForm({ ...form, comment: e.target.value })}
              placeholder="Share how the consultant helped with architecture, delivery, and documentation..."
              className="w-full px-3 py-2 border border-slate-300 rounded-md"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="sm:col-span-2 w-full sm:w-auto px-6 py-2.5 rounded-md bg-blue-700 hover:bg-blue-800 text-white font-semibold"
          >
            {submitting ? 'Submitting...' : 'Submit Verified Review'}
          </button>
        </form>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-3">
        <h3 className="text-base font-bold text-slate-900">Your Submitted Reviews ({myReviews.length})</h3>
        {myReviews.length === 0 ? (
          <p className="text-sm text-slate-500">No reviews submitted yet.</p>
        ) : (
          myReviews.map((r) => (
            <div key={r.id} className="p-4 rounded-lg border border-slate-200 bg-slate-50 text-sm">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900">{r.consultant_name}</span>
                <span className="inline-flex items-center gap-1 font-bold text-amber-600">
                  <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                  {r.rating}/5
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Communication: {r.communication_rating}/5 · Technical: {r.technical_rating}/5 · Delivery: {r.delivery_rating}/5
              </p>
              <p className="mt-2 text-slate-700">{r.comment}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function CaseStudiesSection() {
  const [studies, setStudies] = useState([]);
  const [activeStudy, setActiveStudy] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentBody, setCommentBody] = useState('');

  const loadStudies = async () => {
    const res = await apiFetch('/api/case-studies');
    setStudies(res.items || []);
  };

  useEffect(() => {
    loadStudies();
  }, []);

  const openStudy = async (slug) => {
    const res = await apiFetch(`/api/case-studies/${slug}`);
    setActiveStudy(res.caseStudy);
    setComments(res.comments || []);
  };

  const postComment = async (e) => {
    e.preventDefault();
    if (!activeStudy || !commentBody.trim()) return;
    await apiFetch(`/api/case-studies/${activeStudy.slug}/comments`, {
      method: 'POST',
      body: JSON.stringify({ body: commentBody })
    });
    setCommentBody('');
    await openStudy(activeStudy.slug);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-blue-700" />
          <span>Case Studies</span>
        </h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Explore successful platform engagements and join open architecture discussions with consultants.
        </p>
      </div>

      {activeStudy ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <button
            type="button"
            onClick={() => setActiveStudy(null)}
            className="text-xs font-semibold text-blue-700 hover:underline"
          >
            ← Back to all case studies
          </button>

          <div>
            <span className="text-xs font-semibold text-blue-700">{activeStudy.category}</span>
            <h3 className="text-xl font-bold text-slate-900 mt-1">{activeStudy.title}</h3>
            <p className="text-xs text-slate-500 mt-1">{activeStudy.author_name}</p>
          </div>

          <div className="flex flex-wrap gap-2">
            {(activeStudy.metrics || []).map((m) => (
              <span key={m} className="px-2.5 py-1 rounded bg-slate-100 text-xs font-semibold text-slate-800">
                {m}
              </span>
            ))}
          </div>

          <div className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">
            {activeStudy.content}
          </div>

          <div className="pt-5 border-t border-slate-200 space-y-4">
            <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <MessageSquare className="w-4 h-4 text-blue-700" />
              <span>Discussion ({comments.length})</span>
            </h4>

            <div className="space-y-2.5">
              {comments.map((cm) => (
                <div key={cm.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                  <div className="flex items-center justify-between font-semibold text-slate-900">
                    <span>{cm.author_name} ({cm.author_role})</span>
                    <span className="text-slate-400">{new Date(cm.created_at).toLocaleDateString()}</span>
                  </div>
                  <p className="mt-1 text-slate-700">{cm.body}</p>
                </div>
              ))}
            </div>

            <form onSubmit={postComment} className="flex gap-2">
              <input
                type="text"
                value={commentBody}
                onChange={(e) => setCommentBody(e.target.value)}
                placeholder="Add a question or comment to the discussion..."
                className="flex-1 px-3 py-2 border border-slate-300 rounded-md text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold"
              >
                Post
              </button>
            </form>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {studies.map((cs) => (
            <div key={cs.id} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
              <div>
                <span className="text-xs font-semibold text-blue-700">{cs.category}</span>
                <h3 className="text-base font-bold text-slate-900 mt-1">{cs.title}</h3>
                <p className="mt-2 text-xs text-slate-600 leading-relaxed">{cs.summary}</p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between">
                <span className="text-xs text-slate-500">{cs.comment_count} comments</span>
                <button
                  type="button"
                  onClick={() => openStudy(cs.slug)}
                  className="text-xs font-semibold text-blue-700 hover:underline"
                >
                  Read & Discuss →
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
