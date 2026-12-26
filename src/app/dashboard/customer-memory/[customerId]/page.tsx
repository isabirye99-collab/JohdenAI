import { redirect, notFound } from "next/navigation";
import Link from "next/link";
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

function Section({ title, count, children }: { title: string; count: number; children: React.ReactNode }) {
  return <section className="panel" style={{ marginBottom: 24 }}><div className="panel-heading"><h2>{title}</h2><span className="status-pill">{count} records</span></div>{children}</section>;
}

export default async function CustomerMemoryProfilePage({ params }: { params: Promise<{ customerId: string }> }) {
  const auth = await createClient();
  const { data, error } = await auth.auth.getClaims();
  if (error || !data?.claims?.sub) redirect("/login");

  const email = typeof data.claims.email === "string" ? data.claims.email.toLowerCase().trim() : "";
  const allowedAdmins = (process.env.JOHDENAI_ADMIN_EMAILS || "").split(",").map((item) => item.toLowerCase().trim()).filter(Boolean);
  if (!email || !allowedAdmins.includes(email)) {
    return <main className="app-shell"><section className="main-panel"><header className="topbar"><div className="breadcrumb"><Link href="/dashboard">JohdenAI Dashboard</Link><strong> / Customer memory</strong></div></header><div className="content"><div className="notice-panel"><strong>Restricted area</strong><p>This section is available only to approved JohdenAI administrators.</p><Link className="secondary-button" href="/dashboard">Return to dashboard</Link></div></div></section></main>;
  }

  const { customerId } = await params;
  const baseUrl = process.env.JOHDEN_WEBSITE_SUPABASE_URL?.replace(/\/$/, "");
  const secret = process.env.JOHDEN_WEBSITE_SUPABASE_SERVICE_ROLE_KEY;
  if (!baseUrl || !secret) {
    return <main className="app-shell"><section className="main-panel"><div className="content"><div className="notice-panel"><strong>Customer-memory connection needs configuration</strong><p>Check the server-only JohdenAI customer-memory environment variables.</p><Link className="secondary-button" href="/dashboard/customer-memory">Back to customers</Link></div></div></section></main>;
  }

  let customer: Customer | undefined;
  let conversations: Conversation[] = [];
  let leads: Lead[] = [];
  let messages: Message[] = [];
  let loadError = "";
  try {
    const rows = await readRows<Customer>("website_agent_customers", {
      select: "id,display_name,email_normalized,phone_e164,preferred_channel,memory_consent_at,updated_at",
      id: `eq.${customerId}`, memory_consent_at: "not.is.null", limit: "1",
    }, baseUrl, secret);
    customer = rows[0];
    if (!customer) notFound();

    [conversations, leads] = await Promise.all([
      readRows<Conversation>("website_agent_conversations", {
        select: "id,customer_id,channel,status,started_at,last_message_at",
        customer_id: `eq.${customerId}`, order: "last_message_at.desc.nullslast", limit: "200",
      }, baseUrl, secret),
      readRows<Lead>("website_agent_leads", {
        select: "id,customer_id,service_interest,business_name,requirements_summary,status,assigned_to,next_follow_up_at,last_contact_at",
        customer_id: `eq.${customerId}`, order: "updated_at.desc", limit: "100",
      }, baseUrl, secret),
    ]);
    const conversationIds = conversations.map((item) => item.id);
    if (conversationIds.length) {
      messages = await readRows<Message>("website_agent_messages", {
        select: "id,conversation_id,direction,sender_type,content,created_at",
        conversation_id: `in.(${conversationIds.join(",")})`, order: "created_at.desc", limit: "500",
      }, baseUrl, secret);
    }
  } catch (error) {
    if (error && typeof error === "object" && "digest" in error) throw error;
    loadError = "The customer profile could not be loaded. Check the database connection and try again.";
  }

  const conversationNames = new Map(conversations.map((item) => [item.id, item.channel]));
  return <main className="app-shell"><section className="main-panel">
    <header className="topbar"><div className="breadcrumb"><Link href="/dashboard">JohdenAI Dashboard</Link><strong> / <Link href="/dashboard/customer-memory">Customer memory</Link> / Profile</strong></div><Link className="secondary-button small" href="/dashboard/customer-memory">Back to customers</Link></header>
    <div className="content">
      {loadError && <div className="notice-panel"><p>{loadError}</p></div>}
      {customer && !loadError && <>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, marginBottom: 24, flexWrap: "wrap" }}>
          <div><p className="eyebrow">CONSENTED CUSTOMER PROFILE</p><h1 style={{ margin: "0 0 8px" }}>{customer.display_name || "Customer"}</h1><p className="muted">Saved details and conversations are shown here for approved administrators.</p></div>
          <span className="status-pill">Memory consented</span>
        </div>
        <section className="stat-grid" style={{ marginBottom: 24 }}>
          <div className="stat-card"><span className="stat-label">Conversations</span><div className="stat-value">{conversations.length}</div></div>
          <div className="stat-card"><span className="stat-label">Lead records</span><div className="stat-value">{leads.length}</div></div>
          <div className="stat-card"><span className="stat-label">Saved messages</span><div className="stat-value">{messages.length}</div></div>
        </section>
        <Section title="Customer details" count={1}><div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 18, padding: 18 }}>
          <div><span className="stat-label">Email</span><p>{customer.email_normalized || "Not provided"}</p></div>
          <div><span className="stat-label">Phone</span><p>{customer.phone_e164 || "Not provided"}</p></div>
          <div><span className="stat-label">Preferred channel</span><p>{customer.preferred_channel || "Not specified"}</p></div>
          <div><span className="stat-label">Memory consent recorded</span><p>{dateLabel(customer.memory_consent_at)}</p></div>
          <div><span className="stat-label">Last profile update</span><p>{dateLabel(customer.updated_at)}</p></div>
        </div></Section>
        <Section title="Conversation history" count={conversations.length}><div className="table-scroll"><table><thead><tr><th>CHANNEL</th><th>STATUS</th><th>STARTED</th><th>LAST MESSAGE</th><th>SAVED MESSAGES</th></tr></thead><tbody>{conversations.map((conversation) => <tr key={conversation.id}><td>{conversation.channel}</td><td><span className="status-pill">{conversation.status}</span></td><td>{dateLabel(conversation.started_at)}</td><td>{dateLabel(conversation.last_message_at)}</td><td>{messages.filter((message) => message.conversation_id === conversation.id).length}</td></tr>)}</tbody></table>{!conversations.length && <div className="empty-state">No saved conversations for this customer.</div>}</div></Section>
        <Section title="Follow-ups & leads" count={leads.length}><div className="table-scroll"><table><thead><tr><th>BUSINESS / CUSTOMER</th><th>SERVICE INTEREST</th><th>STATUS</th><th>ASSIGNED TO</th><th>NEXT FOLLOW-UP</th><th>REQUIREMENTS</th></tr></thead><tbody>{leads.map((lead) => <tr key={lead.id}><td><strong>{lead.business_name || customer.display_name}</strong></td><td>{lead.service_interest || "Not recorded"}</td><td><span className="status-pill">{lead.status}</span></td><td>{lead.assigned_to || "Unassigned"}</td><td>{dateLabel(lead.next_follow_up_at)}</td><td>{lead.requirements_summary || "—"}</td></tr>)}</tbody></table>{!leads.length && <div className="empty-state">No follow-up records for this customer yet.</div>}</div></Section>
        <Section title="Saved conversation messages" count={messages.length}><div className="activity-list">{messages.map((message) => <article className="activity-row" key={message.id}><div><strong>{message.sender_type} · {message.direction} · {conversationNames.get(message.conversation_id) || "Conversation"}</strong><p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{message.content}</p><small>{dateLabel(message.created_at)}</small></div></article>)}{!messages.length && <div className="empty-state">No saved messages for this customer.</div>}</div></Section>
        <p className="helper-line">This page is read-only. It does not send messages or change customer data. Memory consent is required for the profile to appear.</p>
      </>}
    </div>
  </section></main>;
}
