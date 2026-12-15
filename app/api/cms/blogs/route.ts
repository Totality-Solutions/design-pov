import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";
import { pingIndexNow } from "@/lib/indexnow";

export async function GET() {
  const { data, error } = await createServerClient()
    .from("blogs")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data });
}

export async function POST(req: Request) {
  const body = await req.json();

  const { data, error } = await createServerClient()
    .from("blogs")
    .insert([{ ...body, updated_at: new Date().toISOString() }])
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  // The home page's Magazine section lists published posts.
  revalidatePath("/");
  if (data?.status === "published") pingIndexNow([`/magazine/${data.slug}`, "/magazine"]);
  return NextResponse.json({ data }, { status: 201 });
}
