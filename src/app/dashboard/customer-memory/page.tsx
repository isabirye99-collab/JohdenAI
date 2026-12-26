import { redirect } from "next/navigation";
import Link from "next/link";
import type { ReactNode } from "react";
import { createClient } from "@/lib/supabase/server";

type Customer = { id: string; display_name: string; email_normalized: string | null; phone_e164: string | null; preferred_channel: string | null; memory_consent_at: string | null; updated_at: string };
type Conversation = { id: string; customer_id: string; channel: string; status: string; started_at: string; last_message_at: string | null };
type Lead = { id: string; customer_id: string; service_interest: string | null; business_name: string | null; requirements_summary: string | null; status: string; assigned_to: string | null; next_follow_up_at: string | null; last_contact_at: string | null };
type Message = { id: string; conversation_id: string; direction: string; sender_type: string; content: string; created_at: string };

const dateLabel = (value?: string | null) => value ? new Date(value).toLocaleString("en-UG", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Kampala" }) : "Not scheduled";

async function readRows<T>(table: string, query: Record<string, string>, baseUrl: string, secret: string): Promise<T[]> {
  const params = new URLSearchParams(query);
  const response = await fetch(`${baseUrl}/rest/v1/${table}?${params.toString()}`, {
    headers: { apikey: secret, Authorization: `Bearer ${secret}`, Accept: "application/json" },
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Could not load ${table} (${response.status})`);
  return response.json() as Promise<T[]>;
}

function Section({ title, count, children }: { title: string; count: number; children: ReactNode }) {
  return <section className="panel" style={{ marginBottom: 24 }}><div className="panel-heading"><div><h2>{title}</h2></div><span className="status-pill">{count} records</span></div>{children}</section>;
}

export default async function CustomerMemoryPage({ searchParams }: { searchParams?: Promise<{ q?: string }> }) {
  const auth = await createClient();
  const { data, error } = await auth.auth.getClaims();
  if (error || !data?.claims?.sub) redirect("/login");

  const email = typeof data.claims.email === "string" ? data.claims.email.toLowerCase().trim() : "";
  const allowedAdmins = (process.env.JOHDENAI_ADMIN_EMAILS || "").split(",").map((item) => item.toLowerCase().trim()).filter(Boolean);
  if (!email || !allowedAdmins.includes(email)) {
    return <main className="app-shell"><section className="main-panel"><header className="topbar"><div className="breadcrumb"><Link href="/dashboard">JohdenAI Dashboard</Link><strong> / Customer memory</strong></div></header><div className="content"><div className="notice-panel"><strong>Restricted area</strong><p>This section is available only to approved JohdenAI administrators. Ask the system owner to add your sign-in email to the server-only JOHDENAI_ADMIN_EMAILS setting.</p><Link className="secondary-button" href="/dashboard">Return to dashboard</Link></div></div></section></main>;
  }

  const params = await searchParams;
  const search = (params?.q ?? "").replace(/[(),*]/g, "").trim().slice(0, 100);

  const baseUrl = process.env.JOHDEN_WEBSITE_SUPABASE_URL?.replace(/\/$/, "");
  const secret = process.env.JOHDEN_WEBSITE_SUPABASE_SERVICE_ROLE_KEY;
  if (!baseUrl || !secret) {
    return <main className="app-shell"><section className="main-panel"><header className="topbar"><div className="breadcrumb"><Link href="/dashboard">JohdenAI Dashboard</Link><strong> / Customer memory</strong></div></header><div className="content"><div className="notice-panel"><strong>Customer-memory connection needs configuration</strong><p>This page is in place, but it cannot read the JBCS Website database yet. In the JohdenAI app's Preview environment, configure the server-only variables JOHDEN_WEBSITE_SUPABASE_URL and JOHDEN_WEBSITE_SUPABASE_SERVICE_ROLE_KEY, plus JOHDENAI_ADMIN_EMAILS. Use the JBCS Website project's URL and service-role key. Never use NEXT_PUBLIC_ for the secret.</p><Link className="secondary-button" href="/dashboard">Return to dashboard</Link></div></div></section></main>;
  }

  let customers: Customer[] = [];
  let conversations: Conversation[] = [];
  let leads: Lead[] = [];
  let messages: Message[] = [];
  let loadError = "";
  try {
    customers = await readRows<Customer>("website_agent_customers", {
      select: "id,display_name,email_normalized,phone_e164,preferred_channel,memory_consent_at,updated_at",
      memory_consent_at: "not.is.null", order: "updated_at.desc", limit: "100",
      ...(search ? { or: `(display_name.ilike.*${search}*,email_normalized.ilike.*${search}*,phone_e164.ilike.*${search}*)` } : {}),
    }, baseUrl, secret);
    const customerIds = customers.map((item) => item.id);
    if (customerIds.length) {
      const customerFilter = `in.(${customerIds.join(",")})`;
      [conversations, leads] = await Promise.all([
        readRows<Conversation>("website_agent_conversations", { select: "id,customer_id,channel,status,started_at,last_message_at", customer_id: customerFilter, order: "last_message_at.desc.nullslast", limit: "100" }, baseUrl, secret),
        readRows<Lead>("website_agent_leads", { select: "id,customer_id,service_interest,business_name,requirements_summary,status,assigned_to,next_follow_up_at,last_contact_at", customer_id: customerFilter, order: "updated_at.desc", limit: "100" }, baseUrl, secret),
      ]);
      const conversationIds = conversations.map((item) => item.id);
      if (conversationIds.length) messages = await readRows<Message>("website_agent_messages", {
        select: "id,conversation_id,direction,sender_type,content,created_at",
        conversation_id: `in.(${conversationIds.join(",")})`, order: "created_at.desc", limit: "100",
      }, baseUrl, secret);
    }
  } catch {
    loadError = "The dashboard could not load customer-memory records. Check the server environment variables and the JBCS Website database connection. No secrets are shown here.";
  }

  const customerNames = new Map(customers.map((item) => [item.id, item.display_name]));
  return <main className="app-shell"><section className="main-panel"><header className="topbar"><div className="breadcrumb"><Link href="/dashboard">JohdenAI Dashboard</Link><strong> / Customer memory</strong></div><Link className="secondary-button small" href="/dashboard">Back to workspace</Link></header><div className="content">
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, marginBottom: 24, flexWrap: "wrap" }}><div><p className="eyebrow">CUSTOMER RELATIONSHIPS</p><h1 style={{ margin: "0 0 8px" }}>Customer memory & follow-ups</h1><p className="muted">Only visitors who consented to saved memory are listed. Marketing consent is separate.</p></div><div className="status-pill">Private · Admin only</div></div>
    {loadError && <div className="notice-panel" style={{ marginBottom: 20 }}><p>{loadError}</p></div>}
    {!loadError && <div className="stat-grid" style={{ marginBottom: 24 }}><div className="stat-card"><span className="stat-label">Consented customers</span><div className="stat-value">{customers.length}</div></div><div className="stat-card"><span className="stat-label">Conversations</span><div className="stat-value">{conversations.length}</div></div><div className="stat-card"><span className="stat-label">Lead records</span><div className="stat-value">{leads.length}</div></div><div className="stat-card"><span className="stat-label">Saved messages</span><div className="stat-value">{messages.length}</div></div></div>}
    <Section title="Customers" count={customers.length}><form method="get" role="search" style={{ display: "flex", gap: 10, margin: "0 0 16px", flexWrap: "wrap" }}><label htmlFor="customer-search" className="muted" style={{ alignSelf: "center" }}>Search consented customers</label><input id="customer-search" name="q" type="search" defaultValue={search} placeholder="Name, email or phone" maxLength={100} style={{ flex: "1 1 240px", minWidth: 180, padding: "10px 12px", border: "1px solid var(--border, #ddd)", borderRadius: 8 }} /><button className="secondary-button small" type="submit">Search</button>{search && <Link className="secondary-button small" href="/dashboard/customer-memory">Clear</Link>}</form><div className="table-scroll"><table><thead><tr><th>NAME</th><th>EMAIL</th><th>PHONE</th><th>PREFERRED CHANNEL</th><th>MEMORY CONSENT</th></tr></thead><tbody>{customers.map((item) => <tr key={item.id}><td><Link href={`/dashboard/customer-memory/${encodeURIComponent(item.id)}`} style={{ fontWeight: 600, textDecoration: "underline", textUnderlineOffset: 3 }}>{item.display_name || "Open customer profile"}</Link></td><td>{item.email_normalized || "—"}</td><td>{item.phone_e164 || "—"}</td><td>{item.preferred_channel || "—"}</td><td>{dateLabel(item.memory_consent_at)}</td></tr>)}</tbody></table>{!customers.length && <div className="empty-state">No consented customer profiles yet. New profiles appear here after the website inquiry flow successfully saves consented memory.</div>}</div></Section>
    <Section title="Conversations" count={conversations.length}><div className="table-scroll"><table><thead><tr><th>CUSTOMER</th><th>CHANNEL</th><th>STATUS</th><th>STARTED</th><th>LAST MESSAGE</th></tr></thead><tbody>{conversations.map((item) => <tr key={item.id}><td>{customerNames.get(item.customer_id) || "Customer"}</td><td>{item.channel}</td><td><span className="status-pill">{item.status}</span></td><td>{dateLabel(item.started_at)}</td><td>{dateLabel(item.last_message_at)}</td></tr>)}</tbody></table>{!conversations.length && <div className="empty-state">No saved conversations yet.</div>}</div></Section>
    <Section title="Follow-ups & leads" count={leads.length}><div className="table-scroll"><table><thead><tr><th>CUSTOMER / BUSINESS</th><th>SERVICE INTEREST</th><th>STATUS</th><th>ASSIGNED TO</th><th>NEXT FOLLOW-UP</th><th>REQUIREMENTS</th></tr></thead><tbody>{leads.map((item) => <tr key={item.id}><td><strong>{item.business_name || customerNames.get(item.customer_id) || "Customer"}</strong><small>{customerNames.get(item.customer_id) || ""}</small></td><td>{item.service_interest || "Not recorded"}</td><td><span className="status-pill">{item.status}</span></td><td>{item.assigned_to || "Unassigned"}</td><td>{dateLabel(item.next_follow_up_at)}</td><td>{item.requirements_summary || "—"}</td></tr>)}</tbody></table>{!leads.length && <div className="empty-state">No follow-up records yet.</div>}</div></Section>
    <Section title="Recent saved messages" count={messages.length}><div className="activity-list">{messages.map((item) => <article className="activity-row" key={item.id}><div><strong>{item.sender_type} · {item.direction}</strong><p style={{ whiteSpace: "pre-wrap" }}>{item.content}</p><small>{dateLabel(item.created_at)}</small></div></article>)}{!messages.length && <div className="empty-state">No saved message history yet.</div>}</div></Section>
    <p className="helper-line">Privacy controls: this page is restricted to the server-side administrator allowlist. The customer-memory tables remain inaccessible to browser roles. Only consented profiles are queried.</p>
  </div></section></main>;
}
