import { NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const authClient = await createClient();
  const { data, error: authError } = await authClient.auth.getClaims();
  if (authError || !data?.claims?.sub) {
    return NextResponse.json({ error: "Please sign in to view website inquiries." }, { status: 401 });
  }

  const email = typeof data.claims.email === "string" ? data.claims.email.toLowerCase().trim() : "";
  const allowedAdmins = (process.env.JOHDENAI_ADMIN_EMAILS || "")
    .split(",")
    .map((item) => item.toLowerCase().trim())
    .filter(Boolean);
  if (!email || !allowedAdmins.includes(email)) {
    return NextResponse.json({ error: "This account is not authorised to view website inquiries." }, { status: 403 });
  }

  const url = process.env.JOHDEN_WEBSITE_SUPABASE_URL;
  const secretKey = process.env.JOHDEN_WEBSITE_SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !secretKey) {
    return NextResponse.json({
      error: "Website inquiry connection is not configured yet. Add the server-only JBCS Website database variables to JohdenAI."
    }, { status: 503 });
  }

  const source = createSupabaseClient(url, secretKey, {
    auth: { autoRefreshToken: false, persistSession: false }
  });
  const { data: inquiries, error } = await source
    .from("website_agent_inquiries")
    .select("id,name,email,phone,transcript:message,source,status,created_at")
    .order("created_at", { ascending: false })
    .limit(500);

  if (error) {
    return NextResponse.json({ error: "Could not load website inquiries from JBCS." }, { status: 502 });
  }

  return NextResponse.json({ inquiries: inquiries ?? [] }, {
    headers: { "Cache-Control": "private, no-store, max-age=0" }
  });
}
