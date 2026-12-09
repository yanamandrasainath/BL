import React, { useEffect, useState } from 'react';
import { CheckCircle2, FileText, FolderKanban, Plus, Users } from 'lucide-react';
import { apiFetch } from '../../lib/api';

export function ExpertClientsSection({ onNavigateSection }) {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch('/api/expert/clients')
      .then((res) => setClients(res.items || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <Users className="w-5 h-5 text-teal-700" />
          <span>My Clients</span>
        </h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Companies that selected or hired you, including assigned projects, budgets, consultation history, and deliverables.
        </p>
      </div>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
          Loading client engagements...
        </div>
      ) : clients.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
          No active client engagements yet. Submit proposals on Browse Projects to win engagements.
        </div>
      ) : (
        <div className="space-y-4">
          {clients.map((c) => (
            <div key={c.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 text-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {c.client_name} {c.client_company ? `(${c.client_company})` : ''}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {c.client_email} · {c.client_location || 'Remote'} · Started {new Date(c.created_at).toLocaleDateString()}
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-teal-50 text-teal-800 border border-teal-200 text-xs font-semibold">
                  {c.work_status}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs bg-slate-50 p-3 rounded-lg border border-slate-200">
                <div>Assigned Project: <strong>{c.project_title}</strong></div>
                <div>Consultations Held: <strong>{c.consultationsCount}</strong></div>
                <div>Messages Exchanged: <strong>{c.messageCount}</strong></div>
                <div className="sm:col-span-3">Agreement & Budget: <strong>{c.agreement_details || 'Standard advisory'}</strong></div>
              </div>

              {c.deliverables_notes && (
                <p className="text-xs text-slate-600">
                  <strong>Deliverables:</strong> {c.deliverables_notes}
                </p>
              )}

              <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => onNavigateSection('my_projects')}
                  className="px-3 py-1.5 rounded-md bg-teal-700 text-white text-xs font-semibold"
                >
                  Open Project Documentation
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateSection('messages', { recipientUserId: c.client_user_id })}
                  className="px-3 py-1.5 rounded-md border border-slate-300 text-xs font-semibold"
                >
                  Message Client
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function ExpertWorkProjectsSection({ onRefreshOverview }) {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(null);
  const [draft, setDraft] = useState(null);
  const [newMilestone, setNewMilestone] = useState('');
  const [newTask, setNewTask] = useState('');
  const [newFile, setNewFile] = useState({ name: '', url: '' });
  const [notice, setNotice] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/expert/clients');
      const list = res.items || [];
      setProjects(list);
      if (list.length > 0) {
        const current = list.find((p) => p.id === selectedId) || list[0];
        setSelectedId(current.id);
        setDraft({
          workStatus: current.work_status,
          startDate: current.start_date || '',
          endDate: current.end_date || '',
          progressPercent: current.progress_percent || 0,
          milestones: current.milestones || [],
          tasks: current.tasks || [],
          architectureDiagramUrl: current.architecture_diagram_url || '',
          techDocsNotes: current.tech_docs_notes || '',
          handoverDocsNotes: current.handover_docs_notes || '',
          deliverablesNotes: current.deliverables_notes || '',
          sharedFiles: current.sharedFiles || []
        });
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const selectProject = (p) => {
    setSelectedId(p.id);
    setNotice('');
    setDraft({
      workStatus: p.work_status,
      startDate: p.start_date || '',
      endDate: p.end_date || '',
      progressPercent: p.progress_percent || 0,
      milestones: p.milestones || [],
      tasks: p.tasks || [],
      architectureDiagramUrl: p.architecture_diagram_url || '',
      techDocsNotes: p.tech_docs_notes || '',
      handoverDocsNotes: p.handover_docs_notes || '',
      deliverablesNotes: p.deliverables_notes || '',
      sharedFiles: p.sharedFiles || []
    });
  };

  const saveWork = async (overrideStatus = null) => {
    if (!selectedId || !draft) return;
    const payload = overrideStatus ? { ...draft, workStatus: overrideStatus, progressPercent: overrideStatus === 'Completed' ? 100 : draft.progressPercent } : draft;
    await apiFetch(`/api/expert/engagements/${selectedId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload)
    });
    setNotice(
      overrideStatus === 'Completed'
        ? 'Project marked completed! Completed project count incremented and client notified.'
        : 'Project milestones, documentation, and handover notes saved.'
    );
    await load();
    if (onRefreshOverview) onRefreshOverview();
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <FolderKanban className="w-5 h-5 text-teal-700" />
          <span>My Projects (Implementation & Handover Docs)</span>
        </h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Manage milestones, task tracking, architecture diagrams, technical documentation, and onboarding handover guides.
        </p>
      </div>

      {notice && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
          Loading assigned projects...
        </div>
      ) : projects.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
          No assigned projects yet.
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            {projects.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => selectProject(p)}
                className={`px-3.5 py-2 rounded-lg border text-xs font-semibold ${
                  selectedId === p.id
                    ? 'bg-teal-700 text-white border-teal-700'
                    : 'bg-white text-slate-800 border-slate-300'
                }`}
              >
                {p.project_title} ({p.work_status})
              </button>
            ))}
          </div>

          {draft && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={draft.workStatus}
                    onChange={(e) => setDraft({ ...draft, workStatus: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md"
                  >
                    <option value="Active">Active</option>
                    <option value="In progress">In progress</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Start Date</label>
                  <input
                    type="date"
                    value={draft.startDate}
                    onChange={(e) => setDraft({ ...draft, startDate: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">End Date</label>
                  <input
                    type="date"
                    value={draft.endDate}
                    onChange={(e) => setDraft({ ...draft, endDate: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Progress ({draft.progressPercent}%)</label>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={draft.progressPercent}
                    onChange={(e) => setDraft({ ...draft, progressPercent: Number(e.target.value) })}
                    className="w-full mt-2"
                  />
                </div>
              </div>

              {/* Milestones & Tasks */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-lg border border-slate-200 bg-slate-50 space-y-2.5">
                  <h4 className="text-xs font-bold uppercase text-slate-700">Project Milestones</h4>
                  <div className="space-y-1.5">
                    {draft.milestones.map((m, idx) => (
                      <label key={idx} className="flex items-center gap-2 text-xs">
                        <input
                          type="checkbox"
                          checked={Boolean(m.done)}
                          onChange={() => {
                            const next = [...draft.milestones];
                            next[idx] = { ...next[idx], done: !next[idx].done };
                            setDraft({ ...draft, milestones: next });
                          }}
                        />
                        <span className={m.done ? 'line-through text-slate-400' : 'text-slate-800'}>{m.title}</span>
                      </label>
                    ))}
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={newMilestone}
                      onChange={(e) => setNewMilestone(e.target.value)}
                      placeholder="Add milestone..."
                      className="flex-1 px-2.5 py-1.5 border border-slate-300 rounded text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newMilestone.trim()) return;
                        setDraft({ ...draft, milestones: [...draft.milestones, { title: newMilestone.trim(), done: false }] });
                        setNewMilestone('');
                      }}
                      className="px-2.5 py-1.5 rounded bg-slate-900 text-white text-xs"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="p-4 rounded-lg border border-slate-200 bg-slate-50 space-y-2.5">
                  <h4 className="text-xs font-bold uppercase text-slate-700">Task Tracking</h4>
                  <div className="space-y-1.5">
                    {draft.tasks.map((t, idx) => (
                      <label key={idx} className="flex items-center gap-2 text-xs">
                        <input
                          type="checkbox"
                          checked={Boolean(t.done)}
                          onChange={() => {
                            const next = [...draft.tasks];
                            next[idx] = { ...next[idx], done: !next[idx].done };
                            setDraft({ ...draft, tasks: next });
                          }}
                        />
                        <span className={t.done ? 'line-through text-slate-400' : 'text-slate-800'}>{t.title}</span>
                      </label>
                    ))}
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={newTask}
                      onChange={(e) => setNewTask(e.target.value)}
                      placeholder="Add task..."
                      className="flex-1 px-2.5 py-1.5 border border-slate-300 rounded text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newTask.trim()) return;
                        setDraft({ ...draft, tasks: [...draft.tasks, { title: newTask.trim(), done: false }] });
                        setNewTask('');
                      }}
                      className="px-2.5 py-1.5 rounded bg-slate-900 text-white text-xs"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Documentation & Handover */}
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Architecture Diagram URL</label>
                  <input
                    type="url"
                    value={draft.architectureDiagramUrl}
                    onChange={(e) => setDraft({ ...draft, architectureDiagramUrl: e.target.value })}
                    placeholder="https://excalidraw.com/... or Figma / S3 diagram URL"
                    className="w-full px-3 py-2 border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Technical Documentation & Implementation ADRs</label>
                  <textarea
                    rows={3}
                    value={draft.techDocsNotes}
                    onChange={(e) => setDraft({ ...draft, techDocsNotes: e.target.value })}
                    placeholder="Document stack decisions, schema constraints, API specs, and scaling thresholds..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Offboarding / Handover Documents & Onboarding Guide</label>
                  <textarea
                    rows={3}
                    value={draft.handoverDocsNotes}
                    onChange={(e) => setDraft({ ...draft, handoverDocsNotes: e.target.value })}
                    placeholder="Step-by-step runbook for incoming engineers, environment variables, deployment checklists..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Shared Documents / Uploads</label>
                  <div className="space-y-1.5 mb-2">
                    {draft.sharedFiles.map((f, i) => (
                      <div key={i} className="text-xs flex items-center gap-2 text-blue-700">
                        <FileText className="w-3.5 h-3.5" />
                        <a href={f.url || '#'} target="_blank" rel="noreferrer" className="hover:underline">
                          {f.name}
                        </a>
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      placeholder="Document title (e.g. ADR-002.pdf)"
                      value={newFile.name}
                      onChange={(e) => setNewFile({ ...newFile, name: e.target.value })}
                      className="px-2.5 py-1.5 border border-slate-300 rounded text-xs"
                    />
                    <input
                      type="url"
                      placeholder="Document URL"
                      value={newFile.url}
                      onChange={(e) => setNewFile({ ...newFile, url: e.target.value })}
                      className="px-2.5 py-1.5 border border-slate-300 rounded text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newFile.name.trim()) return;
                        setDraft({ ...draft, sharedFiles: [...draft.sharedFiles, newFile] });
                        setNewFile({ name: '', url: '' });
                      }}
                      className="px-3 py-1.5 rounded bg-slate-800 text-white text-xs font-semibold"
                    >
                      Attach Document
                    </button>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => saveWork()}
                  className="px-5 py-2.5 rounded-md bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold"
                >
                  Save Project & Documentation
                </button>
                {draft.workStatus !== 'Completed' && (
                  <button
                    type="button"
                    onClick={() => saveWork('Completed')}
                    className="px-5 py-2.5 rounded-md bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
                  >
                    Mark Project Completed
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
