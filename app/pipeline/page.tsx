"use client";

import { useState, useEffect, useCallback } from "react";

type ContactChannel = "warm" | "recruiter" | "direct" | "freelance" | "posted";
type ContactStatus =
  | "to_contact"
  | "contacted"
  | "replied"
  | "interviewing"
  | "offer"
  | "closed";

interface Contact {
  id: string;
  name: string;
  company: string | null;
  role: string | null;
  channel: ContactChannel;
  status: ContactStatus;
  relevance: number | null;
  source: string | null;
  email: string | null;
  linkedin_url: string | null;
  notes: string | null;
  next_action: string | null;
  next_action_date: string | null;
  created_at: string;
  updated_at: string;
}

const CHANNELS: ContactChannel[] = ["warm", "recruiter", "direct", "freelance", "posted"];
const STATUSES: ContactStatus[] = [
  "to_contact",
  "contacted",
  "replied",
  "interviewing",
  "offer",
  "closed",
];

const STATUS_LABELS: Record<ContactStatus, string> = {
  to_contact: "To Contact",
  contacted: "Contacted",
  replied: "Replied",
  interviewing: "Interviewing",
  offer: "Offer",
  closed: "Closed",
};

const STATUS_STYLES: Record<ContactStatus, string> = {
  to_contact: "bg-gray-800 text-gray-300",
  contacted: "bg-blue-900/50 text-blue-400",
  replied: "bg-cyan-900/50 text-cyan-400",
  interviewing: "bg-yellow-900/50 text-yellow-400",
  offer: "bg-green-900/50 text-green-400",
  closed: "bg-gray-800 text-gray-500",
};

const CHANNEL_STYLES: Record<ContactChannel, string> = {
  warm: "bg-orange-900/30 text-orange-400",
  recruiter: "bg-purple-900/30 text-purple-400",
  direct: "bg-blue-900/30 text-blue-400",
  freelance: "bg-pink-900/30 text-pink-400",
  posted: "bg-gray-800 text-gray-400",
};

const EMPTY_FORM = {
  name: "",
  company: "",
  role: "",
  channel: "warm" as ContactChannel,
  status: "to_contact" as ContactStatus,
  relevance: "",
  source: "",
  email: "",
  linkedin_url: "",
  notes: "",
  next_action: "",
  next_action_date: "",
};

export default function PipelinePage() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [channelFilter, setChannelFilter] = useState<ContactChannel | "">("");
  const [statusFilter, setStatusFilter] = useState<ContactStatus | "">("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [saving, setSaving] = useState(false);

  const fetchContacts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (channelFilter) params.set("channel", channelFilter);
      if (statusFilter) params.set("status", statusFilter);
      const res = await fetch(`/api/contacts?${params}`);
      const data = await res.json();
      setContacts(data.contacts || []);
    } finally {
      setLoading(false);
    }
  }, [channelFilter, statusFilter]);

  useEffect(() => {
    fetchContacts();
  }, [fetchContacts]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/contacts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        setForm({ ...EMPTY_FORM });
        setShowForm(false);
        await fetchContacts();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (id: string, status: ContactStatus) => {
    // Optimistic update
    setContacts((prev) => prev.map((c) => (c.id === id ? { ...c, status } : c)));
    const res = await fetch(`/api/contacts/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      await fetchContacts();
    }
  };

  const handleDelete = async (id: string) => {
    setContacts((prev) => prev.filter((c) => c.id !== id));
    const res = await fetch(`/api/contacts/${id}`, { method: "DELETE" });
    if (!res.ok) {
      await fetchContacts();
    }
  };

  const isOverdue = (date: string | null) => {
    if (!date) return false;
    const today = new Date().toISOString().split("T")[0];
    return date < today;
  };

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      <header className="border-b border-gray-800">
        <div className="max-w-6xl mx-auto px-6 pt-4 pb-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold tracking-tight">Pipeline</h1>
              <p className="text-sm text-gray-400 mt-0.5">
                Track every job-search channel — warm intros, recruiters, direct
                outreach, freelance, and posted applications
              </p>
            </div>
            <div className="flex items-center gap-2">
              <a
                href="/"
                className="px-4 py-2 bg-gray-800 hover:bg-gray-700 border border-gray-700 rounded-lg text-sm font-medium transition-colors"
              >
                Jobs Board
              </a>
              <button
                onClick={() => setShowForm((v) => !v)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg text-sm font-medium transition-colors"
              >
                {showForm ? "Cancel" : "+ Add Contact"}
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-6">
        {/* Add contact form */}
        {showForm && (
          <form
            onSubmit={handleAdd}
            className="mb-6 bg-gray-900 border border-gray-800 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
          >
            <input
              type="text"
              required
              placeholder="Name *"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="bg-gray-950 border border-gray-700 rounded-lg px-3 py-2 text-sm placeholder-gray-500 focus:outline-none focus:border-blue-500"
            />
            <input
              type="text"
              placeholder="Company"
              value={form.company}
              onChange={(e) => setForm({ ...form, company: e.target.value })}
              className="bg-gray-950 border border-gray-700 rounded-lg px-3 py-2 text-sm placeholder-gray-500 focus:outline-none focus:border-blue-500"
            />
            <input
              type="text"
              placeholder="Role"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              className="bg-gray-950 border border-gray-700 rounded-lg px-3 py-2 text-sm placeholder-gray-500 focus:outline-none focus:border-blue-500"
            />
            <select
              value={form.channel}
              onChange={(e) => setForm({ ...form, channel: e.target.value as ContactChannel })}
              className="bg-gray-950 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-300 focus:outline-none focus:border-blue-500 cursor-pointer"
            >
              {CHANNELS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as ContactStatus })}
              className="bg-gray-950 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-300 focus:outline-none focus:border-blue-500 cursor-pointer"
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={0}
              max={5}
              placeholder="Relevance / warmth (0-5)"
              value={form.relevance}
              onChange={(e) => setForm({ ...form, relevance: e.target.value })}
              className="bg-gray-950 border border-gray-700 rounded-lg px-3 py-2 text-sm placeholder-gray-500 focus:outline-none focus:border-blue-500"
            />
            <input
              type="email"
              placeholder="Email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="bg-gray-950 border border-gray-700 rounded-lg px-3 py-2 text-sm placeholder-gray-500 focus:outline-none focus:border-blue-500"
            />
            <input
              type="url"
              placeholder="LinkedIn URL"
              value={form.linkedin_url}
              onChange={(e) => setForm({ ...form, linkedin_url: e.target.value })}
              className="bg-gray-950 border border-gray-700 rounded-lg px-3 py-2 text-sm placeholder-gray-500 focus:outline-none focus:border-blue-500"
            />
            <input
              type="text"
              placeholder="Source"
              value={form.source}
              onChange={(e) => setForm({ ...form, source: e.target.value })}
              className="bg-gray-950 border border-gray-700 rounded-lg px-3 py-2 text-sm placeholder-gray-500 focus:outline-none focus:border-blue-500"
            />
            <input
              type="text"
              placeholder="Next action"
              value={form.next_action}
              onChange={(e) => setForm({ ...form, next_action: e.target.value })}
              className="bg-gray-950 border border-gray-700 rounded-lg px-3 py-2 text-sm placeholder-gray-500 focus:outline-none focus:border-blue-500"
            />
            <input
              type="date"
              placeholder="Next action date"
              value={form.next_action_date}
              onChange={(e) => setForm({ ...form, next_action_date: e.target.value })}
              className="bg-gray-950 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-300 focus:outline-none focus:border-blue-500"
            />
            <textarea
              placeholder="Notes"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="bg-gray-950 border border-gray-700 rounded-lg px-3 py-2 text-sm placeholder-gray-500 focus:outline-none focus:border-blue-500 sm:col-span-2 lg:col-span-3"
              rows={2}
            />
            <div className="sm:col-span-2 lg:col-span-3">
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 bg-green-600 hover:bg-green-500 disabled:opacity-50 rounded-lg text-sm font-medium transition-colors"
              >
                {saving ? "Saving…" : "Save Contact"}
              </button>
            </div>
          </form>
        )}

        {/* Filters */}
        <div className="flex flex-wrap gap-3 mb-4">
          <select
            value={channelFilter}
            onChange={(e) => setChannelFilter(e.target.value as ContactChannel | "")}
            className="bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-300 focus:outline-none focus:border-blue-500 cursor-pointer"
          >
            <option value="">All channels</option>
            {CHANNELS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as ContactStatus | "")}
            className="bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-300 focus:outline-none focus:border-blue-500 cursor-pointer"
          >
            <option value="">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </div>

        <p className="text-sm text-gray-500 mb-4">
          {loading ? "Loading…" : `${contacts.length} contacts`}
        </p>

        {/* Table */}
        <div className="overflow-x-auto border border-gray-800 rounded-xl">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800 text-left text-gray-400">
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Company / Role</th>
                <th className="px-4 py-3 font-medium">Channel</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Next Action</th>
                <th className="px-4 py-3 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {!loading && contacts.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center text-gray-600 py-12">
                    No contacts yet. Add one to start tracking your pipeline.
                  </td>
                </tr>
              )}
              {contacts.map((c) => (
                <tr
                  key={c.id}
                  className="border-b border-gray-800/50 last:border-0 hover:bg-gray-900/50 transition-colors"
                >
                  <td className="px-4 py-3 align-top">
                    <div className="font-medium text-white">{c.name}</div>
                    <div className="flex items-center gap-2 mt-1">
                      {c.linkedin_url && (
                        <a
                          href={c.linkedin_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-blue-400 hover:text-blue-300"
                        >
                          LinkedIn
                        </a>
                      )}
                      {c.email && (
                        <a
                          href={`mailto:${c.email}`}
                          className="text-xs text-gray-500 hover:text-gray-300"
                        >
                          {c.email}
                        </a>
                      )}
                      {c.relevance != null && (
                        <span className="text-xs text-gray-500">★ {c.relevance}</span>
                      )}
                    </div>
                    {c.notes && (
                      <div className="text-xs text-gray-500 mt-1 max-w-xs whitespace-pre-wrap">
                        {c.notes}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 align-top text-gray-300">
                    <div>{c.company || "—"}</div>
                    {c.role && <div className="text-xs text-gray-500 mt-0.5">{c.role}</div>}
                    {c.source && (
                      <div className="text-xs text-gray-600 mt-0.5">via {c.source}</div>
                    )}
                  </td>
                  <td className="px-4 py-3 align-top">
                    <span
                      className={`text-xs px-2 py-0.5 rounded ${CHANNEL_STYLES[c.channel]}`}
                    >
                      {c.channel}
                    </span>
                  </td>
                  <td className="px-4 py-3 align-top">
                    <select
                      value={c.status}
                      onChange={(e) =>
                        handleStatusChange(c.id, e.target.value as ContactStatus)
                      }
                      className={`text-xs px-2 py-1 rounded border-0 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer ${STATUS_STYLES[c.status]}`}
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s} className="bg-gray-900 text-gray-100">
                          {STATUS_LABELS[s]}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3 align-top text-gray-300">
                    {c.next_action ? (
                      <div>{c.next_action}</div>
                    ) : (
                      <span className="text-gray-600">—</span>
                    )}
                    {c.next_action_date && (
                      <div
                        className={`text-xs mt-0.5 ${
                          isOverdue(c.next_action_date)
                            ? "text-red-400"
                            : "text-gray-500"
                        }`}
                      >
                        {new Date(c.next_action_date + "T00:00:00").toLocaleDateString()}
                        {isOverdue(c.next_action_date) && " (overdue)"}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 align-top text-right">
                    <button
                      onClick={() => handleDelete(c.id)}
                      className="text-xs text-gray-600 hover:text-red-400 px-2 py-1 rounded hover:bg-gray-800 transition-colors"
                      title="Delete contact"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
