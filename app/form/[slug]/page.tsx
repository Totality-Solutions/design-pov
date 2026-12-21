import { notFound } from "next/navigation";
import type { Metadata } from "next";
import DynamicForm from "@/components/forms/DynamicForm";
import { createServerClient } from "@/lib/supabase/server";
import { normalizeCustomForm } from "@/lib/customForms";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "POV Elevate × BeauArt Registration",
  robots: { index: false, follow: false },
};

export default async function RegistrationPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { data, error } = await createServerClient()
    .from("custom_forms")
    .select("*")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (error || !data) notFound();
  return <DynamicForm form={normalizeCustomForm(data)} />;
}
