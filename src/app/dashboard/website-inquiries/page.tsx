"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft, RefreshCw, Search, MessageSquareText, Mail, Phone,
  CalendarClock, Globe2, Users, CheckCircle2, Inbox, X, ShieldCheck, MessageCircle, ExternalLink
} from "lucide-react";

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

function formatDate(value: string, compact = false) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return date.toLocaleString(undefined, compact
    ? { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }
    : { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function initials(name: string | null) {
  if (!name?.trim()) return "WL";
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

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
      const rows: Inquiry[] = Array.isArray(result.inquiries) ? result.inquiries : [];
      setItems(rows);
      setSelected((current) => current && rows.some((item) => item.id === current) ? current : rows[0]?.id ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load website inquiries.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return items;
    return items.filter((item) =>
      [item.name, item.email, item.phone, item.source, item.status, item.transcript]
        .some((value) => value?.toLowerCase().includes(needle))
    );
  }, [items, query]);
  const current = filtered.find((item) => item.id === selected) ?? filtered[0] ?? null;

  return (
    <main className="inquiries-page">
      <div className="inquiries-wrap">
        <div className="inquiries-back-row">
          <Link href="/dashboard" className="inquiries-back"><ArrowLeft size={15} /> Back to AI Business Manager</Link>
          <span className="inquiries-private"><ShieldCheck size={14} /> Private workspace</span>
        </div>

        <header className="inquiries-header">
          <div className="inquiries-heading-copy">
            <p className="inquiries-eyebrow">JOHDENAI <span> / </span> WEBSITE LEADS</p>
            <h1>Website inquiries</h1>
            <p>Every conversation is a potential opportunity. Review contact details and the original website chat in one place.</p>
          </div>
          <button onClick={() => void load(true)} disabled={refreshing || loading} className="inquiries-refresh">
            <RefreshCw size={16} className={refreshing ? "inquiries-spin" : ""} />
            {refreshing ? "Refreshing…" : "Refresh inbox"}
          </button>
        </header>

        {error && <div role="alert" className="inquiries-error"><span>{error}</span><button onClick={() => void load(true)}>Try again</button></div>}

        <section className="inquiries-stats" aria-label="Inquiry summary">
          <article className="inquiries-stat">
            <span className="inquiries-stat-icon"><Inbox size={18} /></span>
            <div><p>Total inquiries</p><strong>{loading ? "—" : items.length}</strong><small>Website conversations received</small></div>
          </article>
          <article className="inquiries-stat">
            <span className="inquiries-stat-icon rose"><Mail size={18} /></span>
            <div><p>Have an email</p><strong>{loading ? "—" : items.filter((i) => i.email).length}</strong><small>Available for follow-up</small></div>
          </article>
          <article className="inquiries-stat">
            <span className="inquiries-stat-icon green"><Phone size={18} /></span>
            <div><p>Have a phone number</p><strong>{loading ? "—" : items.filter((i) => i.phone).length}</strong><small>Phone or WhatsApp contact</small></div>
          </article>
          <article className="inquiries-stat">
            <span className="inquiries-stat-icon gold"><Users size={18} /></span>
            <div><p>Matching results</p><strong>{loading ? "—" : filtered.length}</strong><small>{query ? "Based on your search" : "All available leads"}</small></div>
          </article>
        </section>

        <section className="inquiries-workspace">
          <div className="inquiries-list-panel">
            <div className="inquiries-list-head">
              <div><h2>Lead inbox</h2><p>Choose an inquiry to view its conversation.</p></div>
              <span className="inquiries-count">{loading ? "…" : filtered.length}</span>
            </div>
            <label className="inquiries-search">
              <Search size={17} />
              <input aria-label="Search inquiries" placeholder="Search name, email, phone or message…" value={query} onChange={(e) => setQuery(e.target.value)} />
              {query && <button type="button" aria-label="Clear search" onClick={() => setQuery("")}><X size={15} /></button>}
            </label>
            <div className="inquiries-list">
              {loading ? <div className="inquiries-state"><span className="inquiries-loader" /><strong>Loading your inbox</strong><p>Fetching the latest website inquiries.</p></div>
                : filtered.length === 0 ? <div className="inquiries-state"><Inbox size={26} /><strong>{query ? "No matching inquiries" : "Your inbox is empty"}</strong><p>{query ? "Try another name, contact detail or keyword." : "New website inquiries will appear here when received."}</p>{query && <button onClick={() => setQuery("")}>Clear search</button>}</div>
                : filtered.map((item) => <button key={item.id} onClick={() => setSelected(item.id)} aria-pressed={current?.id === item.id} className={"inquiries-lead" + (current?.id === item.id ? " selected" : "")}>
                    <span className="inquiries-avatar">{initials(item.name)}</span>
                    <span className="inquiries-lead-main">
                      <span className="inquiries-lead-top"><strong>{item.name || "Website visitor"}</strong><time>{formatDate(item.created_at, true)}</time></span>
                      <span className="inquiries-lead-contact">{item.email || item.phone || "No contact details"}</span>
                      <span className="inquiries-lead-preview">{(item.transcript || "No conversation transcript saved.").replace(/\s+/g, " ").slice(0, 135)}</span>
                      <span className="inquiries-lead-tags"><span><Globe2 size={12} /> {item.source || "Website chat"}</span><span className="inquiries-status">{item.status || "Received"}</span></span>
                    </span>
                  </button>)}
            </div>
            <div className="inquiries-list-foot"><ShieldCheck size={14} /> Read-only inbox · Records remain in JBCS</div>
          </div>

          <div className="inquiries-detail-panel">
            {!current ? <div className="inquiries-detail-empty"><MessageSquareText size={30} /><h2>Select an inquiry</h2><p>Choose a lead from the inbox to see their contact details and full conversation.</p></div> : <>
              <div className="inquiries-detail-header">
                <div className="inquiries-detail-identity">
                  <span className="inquiries-avatar large">{initials(current.name)}</span>
                  <div><p className="inquiries-eyebrow">INQUIRY DETAILS</p><h2>{current.name || "Website visitor"}</h2><span className="inquiries-received"><CheckCircle2 size={13} /> {current.status || "Received"}</span></div>
                </div>
                <span className="inquiries-detail-source"><Globe2 size={13} /> {current.source || "Website chat"}</span>
              </div>
              <div className="inquiries-contact-grid">
                <div className="inquiries-contact-item"><span className="inquiries-contact-icon"><Mail size={16} /></span><div><small>Email address</small>{current.email ? <a href={"mailto:" + current.email}>{current.email}</a> : <span className="inquiries-missing">Not provided</span>}</div></div>
                <div className="inquiries-contact-item"><span className="inquiries-contact-icon"><Phone size={16} /></span><div><small>Phone / WhatsApp</small>{current.phone ? <a href={"tel:" + current.phone}>{current.phone}</a> : <span className="inquiries-missing">Not provided</span>}</div></div>
                <div className="inquiries-contact-item full"><span className="inquiries-contact-icon"><CalendarClock size={16} /></span><div><small>Received on</small><span>{formatDate(current.created_at)}</span></div></div>
              </div>
              <div className="inquiries-followup-actions" aria-label="Contact this inquiry">
                {current.email && <a className="inquiries-action-email" href={"mailto:" + current.email + "?subject=" + encodeURIComponent("Following up on your Johden website inquiry")}><Mail size={15} /> Email prospect</a>}
                {current.phone && <a className="inquiries-action-whatsapp" href={"https://wa.me/" + current.phone.replace(/\\D/g, "")} target="_blank" rel="noreferrer"><MessageCircle size={15} /> Open WhatsApp <ExternalLink size={12} /></a>}
                {!current.email && !current.phone && <span className="inquiries-action-note">No contact details available for follow-up.</span>}
              </div>
              <div className="inquiries-conversation-head"><div><h3><MessageSquareText size={17} /> Original conversation</h3><p>Transcript saved from the Johden website chat.</p></div></div>
              <div className="inquiries-transcript">{current.transcript || "No conversation transcript was saved for this inquiry."}</div>
              <div className="inquiries-detail-foot"><ShieldCheck size={15} /><span>This view does not edit, send or delete any inquiry.</span></div>
            </>}
          </div>
        </section>
        <footer className="inquiries-footer"><span>JOHDEN AI <b>·</b> WEBSITE LEADS</span><span><ShieldCheck size={14} /> Your approval is required for outreach</span></footer>
      </div>
    </main>
  );
}
