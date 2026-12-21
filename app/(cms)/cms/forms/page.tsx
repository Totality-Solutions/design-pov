import Link from "next/link";
import CmsSidebar from "@/components/cms/CmsSidebar";
import CustomFormsTable from "@/components/cms/CustomFormsTable";
import { createServerClient } from "@/lib/supabase/server";
import { normalizeCustomForm } from "@/lib/customForms";

export const dynamic = "force-dynamic";

export default async function FormsPage() {
  const { data, error } = await createServerClient()
    .from("custom_forms")
    .select("*")
    .order("created_at", { ascending: false });

  const forms = (data ?? []).map((row) => normalizeCustomForm(row));

  return (
    <div className="min-h-screen bg-[#f7f7f7]">
      <CmsSidebar />
      <main className="ml-56 p-10">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <p className="text-[10px] uppercase tracking-[0.3em] text-gray-400 mb-1">CMS</p>
            <h1 className="text-2xl font-semibold text-black">Forms</h1>
          </div>
          <Link
            href="/cms/forms/new"
            className="bg-black text-white px-5 py-2.5 text-[11px] uppercase tracking-widest hover:bg-neutral-800"
          >
            + New Form
          </Link>
        </div>
        {error && (
          <p className="mb-6 border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
            Database error: {error.message}. Run <code>custom-forms.sql</code> in Supabase.
          </p>
        )}
        <CustomFormsTable initialData={forms} />
      </main>
    </div>
  );
}
