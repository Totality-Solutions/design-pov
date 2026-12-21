import { NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { customFormPayloadFromBody, normalizeCustomForm } from "@/lib/customForms";

export async function GET() {
  const { data, error } = await createServerClient()
    .from("custom_forms")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data: (data ?? []).map((row) => normalizeCustomForm(row)) });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const payload = customFormPayloadFromBody(body);
  if (!payload) return NextResponse.json({ error: "Please complete the form settings and fields." }, { status: 400 });

  const { data, error } = await createServerClient()
    .from("custom_forms")
    .insert([{ ...payload, updated_at: new Date().toISOString() }])
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data: normalizeCustomForm(data) }, { status: 201 });
}
