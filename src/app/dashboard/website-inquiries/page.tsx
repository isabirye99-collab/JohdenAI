"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ExternalLink, RefreshCw, Search, MessageSquareText, Mail, Phone, CalendarClock } from "lucide-react";

type Inquiry = {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  transcript: string | null;
  source: string | null;
  status: string | null;
  created_at: string;
};

export default function WebsiteInquiriesPage() {
  const [items, setItems] = useState<Inquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(null);

  const load = useCallback(async (manual = false) => {
    manual ? setRefreshing(true) : setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/website-inquiries", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not load website inquiries.");
      const rows = Array.isArray(result.inquiries) ? result.inquiries : [];
      setItems(rows);
      setSelected((current) => current && rows.some((item: Inquiry) => item.id === current) ? current : rows[0]?.id ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load website inquiries.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const filtered = items.filter((item) =>
    [item.name, item.email, item.phone, item.source, item.transcript]
      .some((value) => value?.toLowerCase().includes(query.toLowerCase()))
  );
  const current = filtered.find((item) => item.id === selected) ?? filtered[0] ?? null;
  const formatDate = (value: string) => new Date(value).toLocaleString(undefined, {
    day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit"
  });

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 text-slate-900 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link href="/dashboard" className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900"><ArrowLeft size={16} /> Back to AI Business Manager</Link>
            <p className="text-xs font-bold uppercase tracking-[.18em] text-rose-600">JohdenAI · Website leads</p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight">Website inquiries</h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-600">Inquiries submitted through the Johden website chat, with contact details and the original conversation.</p>
          </div>
          <button onClick={() => void load(true)} disabled={refreshing || loading} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold shadow-sm disabled:opacity-60">
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} /> Refresh
          </button>
        </div>

        {error && <div role="alert" className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">{error}</div>}

        <div className="mb-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">All inquiries loaded</p><p className="mt-2 text-3xl font-bold">{loading ? "—" : items.length}</p></div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">With email address</p><p className="mt-2 text-3xl font-bold">{loading ? "—" : items.filter((i) => i.email).length}</p></div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">With phone / WhatsApp</p><p className="mt-2 text-3xl font-bold">{loading ? "—" : items.filter((i) => i.phone).length}</p></div>
        </div>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(340px,.9fr)]">
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="border-b border-slate-100 p-4">
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5"><Search size={16} className="text-slate-400" /><input aria-label="Search inquiries" className="w-full bg-transparent text-sm outline-none" placeholder="Search name, email, phone or message" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
            </div>
            <div className="max-h-[650px] overflow-y-auto">
              {loading ? <p className="p-6 text-sm text-slate-500">Loading inquiries…</p> : filtered.length === 0 ? <p className="p-6 text-sm text-slate-500">No inquiries found.</p> : filtered.map((item) => (
                <button key={item.id} onClick={() => setSelected(item.id)} className={"block w-full border-b border-slate-100 p-4 text-left transition hover:bg-slate-50 " + (current?.id === item.id ? "bg-rose-50/70" : "")}>
                  <div className="flex items-start justify-between gap-3"><strong className="text-sm">{item.name || "Name not provided"}</strong><span className="shrink-0 text-xs text-slate-400">{formatDate(item.created_at)}</span></div>
                  <p className="mt-1 text-sm text-slate-600">{item.email || "No email"}{item.phone ? " · " + item.phone : ""}</p>
                  <p className="mt-2 line-clamp-2 text-sm text-slate-500">{item.transcript || "No transcript saved."}</p>
                </button>
              ))}
            </div>
          </section>

          <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5">
            {!current ? <div className="py-12 text-center text-sm text-slate-500">Select an inquiry to see its details.</div> : <>
              <div className="mb-4 flex items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wider text-slate-400">Inquiry details</p><h2 className="mt-1 break-words text-xl font-bold">{current.name || "Name not provided"}</h2></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">{current.status || "Received"}</span></div>
              <div className="space-y-3 border-b border-slate-100 pb-5 text-sm">
                <div className="flex items-center gap-3"><Mail size={16} className="shrink-0 text-slate-400" />{current.email ? <a className="break-all text-rose-700 hover:underline" href={"mailto:" + current.email}>{current.email}</a> : <span className="text-slate-400">Email not provided</span>}</div>
                <div className="flex items-center gap-3"><Phone size={16} className="shrink-0 text-slate-400" />{current.phone ? <a className="text-rose-700 hover:underline" href={"tel:" + current.phone}>{current.phone}</a> : <span className="text-slate-400">Phone / WhatsApp not provided</span>}</div>
                <div className="flex items-center gap-3"><CalendarClock size={16} className="shrink-0 text-slate-400" />{formatDate(current.created_at)}</div>
                <div className="flex items-center gap-3"><ExternalLink size={16} className="shrink-0 text-slate-400" />{current.source || "Website chat"}</div>
              </div>
              <div className="mt-5"><h3 className="mb-2 flex items-center gap-2 text-sm font-bold"><MessageSquareText size={16} /> Original conversation</h3><div className="max-h-[420px] overflow-y-auto whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-700">{current.transcript || "No transcript saved."}</div></div>
            </>}
          </section>
        </div>
        <p className="mt-4 text-xs text-slate-500">Private, read-only view. Inquiry records are read from JBCS and are not edited here.</p>
      </div>
    </main>
  );
}
