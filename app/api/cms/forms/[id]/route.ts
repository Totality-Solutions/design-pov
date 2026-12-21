import { NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { customFormPayloadFromBody, normalizeCustomForm } from "@/lib/customForms";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Params) {
  const { id } = await params;
  const { data, error } = await createServerClient()
    .from("custom_forms")
    .select("*")
    .eq("id", id)
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 404 });
  return NextResponse.json({ data: normalizeCustomForm(data) });
}

export async function PUT(req: Request, { params }: Params) {
  const { id } = await params;
  const body = await req.json().catch(() => null);
  const payload = customFormPayloadFromBody(body);
  if (!payload) return NextResponse.json({ error: "Please complete the form settings and fields." }, { status: 400 });

  const { data, error } = await createServerClient()
    .from("custom_forms")
    .update({ ...payload, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data: normalizeCustomForm(data) });
}

export async function DELETE(_req: Request, { params }: Params) {
  const { id } = await params;
  const { error } = await createServerClient()
    .from("custom_forms")
    .delete()
    .eq("id", id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
