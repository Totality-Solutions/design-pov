import { notFound } from "next/navigation";
import CmsSidebar from "@/components/cms/CmsSidebar";
import CustomFormBuilder from "@/components/cms/CustomFormBuilder";
import { createServerClient } from "@/lib/supabase/server";
import { normalizeCustomForm } from "@/lib/customForms";

export const dynamic = "force-dynamic";

export default async function EditFormPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { data, error } = await createServerClient()
    .from("custom_forms")
    .select("*")
    .eq("id", id)
    .single();
  if (error || !data) notFound();

  const form = normalizeCustomForm(data);
  return (
    <div className="min-h-screen bg-[#f7f7f7]">
      <CmsSidebar />
      <main className="ml-56 p-10 max-w-4xl">
        <div className="mb-8">
          <p className="text-[10px] uppercase tracking-[0.3em] text-gray-400 mb-1">Forms</p>
          <h1 className="text-2xl font-semibold text-black">Edit Form</h1>
        </div>
        <div className="bg-white border border-black/10 p-8">
          <CustomFormBuilder initialData={form} formId={form.id} />
        </div>
      </main>
    </div>
  );
}
