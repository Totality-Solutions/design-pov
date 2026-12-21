import { notFound } from "next/navigation";
import CmsSidebar from "@/components/cms/CmsSidebar";
import CustomFormSubmissionsTable from "@/components/cms/CustomFormSubmissionsTable";
import { createServerClient } from "@/lib/supabase/server";
import {
  normalizeCustomForm,
  normalizeCustomFormSubmission,
} from "@/lib/customForms";

export const dynamic = "force-dynamic";

export default async function FormSubmissionsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = createServerClient();
  const [{ data: formRow, error: formError }, { data: submissionRows, error: submissionsError }] =
    await Promise.all([
      supabase.from("custom_forms").select("*").eq("id", id).single(),
      supabase.from("custom_form_submissions").select("*").eq("form_id", id).order("created_at", { ascending: false }),
    ]);

  if (formError || !formRow) notFound();
  const form = normalizeCustomForm(formRow);
  const submissions = (submissionRows ?? []).map((row) => normalizeCustomFormSubmission(row));

  return (
    <div className="min-h-screen bg-[#f7f7f7]">
      <CmsSidebar />
      <main className="ml-56 p-10">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <p className="text-[10px] uppercase tracking-[0.3em] text-gray-400 mb-1">Form submissions</p>
            <h1 className="text-2xl font-semibold text-black">{form.title}</h1>
          </div>
          <p className="text-sm text-gray-400">{submissions.length} total</p>
        </div>
        {submissionsError && (
          <p className="mb-6 border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
            Database error: {submissionsError.message}
          </p>
        )}
        <CustomFormSubmissionsTable form={form} initialData={submissions} />
      </main>
    </div>
  );
}
