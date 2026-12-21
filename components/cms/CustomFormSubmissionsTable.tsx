"use client";

import { useState } from "react";
import { useToast } from "./ToastProvider";
import type {
  CustomFormDefinition,
  CustomFormSubmission,
} from "@/lib/customForms";

const csvCell = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`;

export default function CustomFormSubmissionsTable({
  form,
  initialData,
}: {
  form: CustomFormDefinition;
  initialData: CustomFormSubmission[];
}) {
  const { showSuccess, showError } = useToast();
  const [rows, setRows] = useState(initialData);
  const [search, setSearch] = useState("");
  const [deleting, setDeleting] = useState<string | null>(null);

  const filtered = rows.filter((row) =>
    Object.values(row.data).some((value) => value.toLowerCase().includes(search.toLowerCase()))
  );

  async function handleDelete(submissionId: string) {
    if (!confirm("Delete this submission?")) return;
    setDeleting(submissionId);
    const res = await fetch(`/api/cms/forms/${form.id}/submissions`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ submissionId }),
    });
    setDeleting(null);
    if (res.ok) {
      setRows((current) => current.filter((row) => row.id !== submissionId));
      showSuccess("Submission deleted.");
    } else {
      showError("Could not delete this submission.");
    }
  }

  function downloadExcel() {
    const headers = ["Date", ...form.fields.map((field) => field.label)];
    const lines = [
      headers.map(csvCell).join(","),
      ...filtered.map((row) =>
        [
          new Date(row.createdAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }),
          ...form.fields.map((field) => row.data[field.id]),
        ].map(csvCell).join(",")
      ),
    ];
    const blob = new Blob(["\ufeff", lines.join("\r\n")], {
      type: "application/vnd.ms-excel;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${form.slug.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showSuccess("Excel-compatible file downloaded.");
  }

  return (
    <div>
      <div className="flex flex-wrap gap-3 mb-5">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search submissions..."
          className="border border-black/20 px-4 py-2 text-sm outline-none focus:border-black bg-white flex-1 min-w-[220px]"
        />
        <button
          type="button"
          onClick={downloadExcel}
          className="border border-black px-5 py-2 text-[11px] uppercase tracking-widest hover:bg-black hover:text-white transition-colors"
        >
          Download Excel
        </button>
      </div>

      <div className="bg-white border border-black/10 overflow-x-auto">
        {filtered.length === 0 ? (
          <p className="p-10 text-center text-sm text-gray-400">No submissions found.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-black/10">
                {["Date", ...form.fields.map((field) => field.label), ""].map((heading) => (
                  <th key={heading} className="text-left px-4 py-3 text-[10px] uppercase tracking-widest text-gray-400 font-medium whitespace-nowrap">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => (
                <tr key={row.id} className="border-b border-black/5 hover:bg-gray-50">
                  <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                    {new Date(row.createdAt).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}
                  </td>
                  {form.fields.map((field) => (
                    <td key={field.id} className="px-4 py-3 text-gray-600 whitespace-nowrap">
                      {row.data[field.id] || "—"}
                    </td>
                  ))}
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => handleDelete(row.id)}
                      disabled={deleting === row.id}
                      className="text-[10px] uppercase tracking-wider text-red-500 hover:text-red-700 disabled:opacity-40"
                    >
                      {deleting === row.id ? "..." : "Delete"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
