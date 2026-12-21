import { NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";

type Params = { params: Promise<{ id: string }> };

export async function DELETE(req: Request, { params }: Params) {
  const { id } = await params;
  const body = await req.json().catch(() => null);
  const submissionId = body?.submissionId;
  if (!submissionId) return NextResponse.json({ error: "Submission ID required" }, { status: 400 });

  const { error } = await createServerClient()
    .from("custom_form_submissions")
    .delete()
    .eq("id", submissionId)
    .eq("form_id", id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
