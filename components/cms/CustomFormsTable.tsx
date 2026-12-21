"use client";

import Link from "next/link";
import { useState } from "react";
import { useToast } from "./ToastProvider";
import type { CustomFormDefinition } from "@/lib/customForms";

export default function CustomFormsTable({ initialData }: { initialData: CustomFormDefinition[] }) {
  const { showSuccess, showError } = useToast();
  const [forms, setForms] = useState(initialData);
  const [deleting, setDeleting] = useState<string | null>(null);

  async function handleDelete(id: string) {
    if (!confirm("Delete this form and all its submissions?")) return;
    setDeleting(id);
    const res = await fetch(`/api/cms/forms/${id}`, { method: "DELETE" });
    setDeleting(null);
    if (res.ok) {
      setForms((current) => current.filter((form) => form.id !== id));
      showSuccess("Form deleted.");
    } else {
      showError("Could not delete this form.");
    }
  }

  return (
    <div className="bg-white border border-black/10 overflow-x-auto">
      {forms.length === 0 ? (
        <p className="p-10 text-center text-sm text-gray-400">No forms created yet.</p>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-black/10">
              {["Title", "Route", "Status", "Fields", "Actions"].map((heading) => (
                <th key={heading} className="text-left px-4 py-3 text-[10px] uppercase tracking-widest text-gray-400 font-medium">
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {forms.map((form) => (
              <tr key={form.id} className="border-b border-black/5 hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">{form.title}</td>
                <td className="px-4 py-3 text-gray-600">/form/{form.slug}</td>
                <td className="px-4 py-3">
                  <span className={`text-[10px] uppercase tracking-wider px-2 py-1 ${form.status === "published" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}>
                    {form.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-gray-600">{form.fields.length}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-3 text-[11px] uppercase tracking-wider">
                    <a href={`/form/${form.slug}`} target="_blank" rel="noopener noreferrer" className="hover:text-primary-red">Open</a>
                    <Link href={`/cms/forms/${form.id}/submissions`} className="hover:text-primary-red">Submissions</Link>
                    <Link href={`/cms/forms/${form.id}/edit`} className="hover:text-primary-red">Edit</Link>
                    <button
                      type="button"
                      onClick={() => handleDelete(form.id)}
                      disabled={deleting === form.id}
                      className="text-red-500 hover:text-red-700 disabled:opacity-40"
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
