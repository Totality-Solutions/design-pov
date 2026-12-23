"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "./ToastProvider";
import { Field, TextArea, TextField, inputCls } from "./page-editor/fields";
import {
  CUSTOM_FORM_FIELD_TYPES,
  makeFieldId,
  makeFormSlug,
  type CustomFormDefinition,
  type CustomFormField,
  type CustomFormFieldType,
} from "@/lib/customForms";

type BuilderForm = {
  slug: string;
  title: string;
  description: string;
  confirmation_message: string;
  status: "draft" | "published";
  fields: CustomFormField[];
  dark_mode: boolean;
  invert_partner_logo: boolean;
};

const EMPTY_FORM: BuilderForm = {
  slug: "",
  title: "",
  description: "",
  confirmation_message: "",
  status: "draft",
  fields: [],
  dark_mode: false,
  invert_partner_logo: false,
};

function Toggle({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex items-start justify-between gap-4 border border-black/10 bg-[#fafafa] p-4 cursor-pointer">
      <span>
        <span className="block text-sm font-medium">{label}</span>
        <span className="block text-xs text-gray-500 mt-1">{hint}</span>
      </span>
      <span className="relative inline-flex shrink-0 items-center mt-0.5">
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
        <span className="w-10 h-5 rounded-full bg-black/15 transition-colors peer-checked:bg-black peer-focus-visible:ring-2 peer-focus-visible:ring-black/30" />
        <span className="absolute left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
      </span>
    </label>
  );
}

export default function CustomFormBuilder({
  initialData,
  formId,
}: {
  initialData?: CustomFormDefinition;
  formId?: string;
}) {
  const router = useRouter();
  const { showSuccess, showError } = useToast();
  const [form, setForm] = useState<BuilderForm>(() => initialData ? {
    slug: initialData.slug,
    title: initialData.title,
    description: initialData.description,
    confirmation_message: initialData.confirmationMessage,
    status: initialData.status,
    fields: initialData.fields,
    dark_mode: initialData.darkMode,
    invert_partner_logo: initialData.invertPartnerLogo,
  } : EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [slugEdited, setSlugEdited] = useState(!!formId);

  const updateField = (index: number, patch: Partial<CustomFormField>) =>
    setForm((current) => ({
      ...current,
      fields: current.fields.map((field, i) => (i === index ? { ...field, ...patch } : field)),
    }));

  const addField = () => {
    setForm((current) => {
      const id = makeFieldId("New field", current.fields.map((field) => field.id));
      return {
        ...current,
        fields: [...current.fields, { id, label: "New field", type: "text", required: false, options: [] }],
      };
    });
  };

  const moveField = (index: number, direction: -1 | 1) =>
    setForm((current) => {
      const next = [...current.fields];
      const target = index + direction;
      if (target < 0 || target >= next.length) return current;
      [next[index], next[target]] = [next[target], next[index]];
      return { ...current, fields: next };
    });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await fetch(formId ? `/api/cms/forms/${formId}` : "/api/cms/forms", {
      method: formId ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setSaving(false);

    if (!res.ok) {
      const result = await res.json().catch(() => null);
      showError(result?.error || "Could not save this form.");
      return;
    }

    showSuccess(formId ? "Form updated." : "Form created.");
    router.push("/cms/forms");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <TextField
          label="Form title"
          value={form.title}
          onChange={(title) =>
            setForm((current) => ({
              ...current,
              title,
              slug: slugEdited ? current.slug : makeFormSlug(title),
            }))
          }
          placeholder="POV Elevate × BeauArt"
        />
        <TextField
          label="Route slug"
          value={form.slug}
          onChange={(slug) => {
            setSlugEdited(true);
            setForm((current) => ({ ...current, slug: makeFormSlug(slug) }));
          }}
          placeholder="pov-elevate-beauart"
          hint="Automatically created from the title. Lowercase letters, numbers and hyphens only."
        />
      </div>

      <TextArea
        label="Description"
        value={form.description}
        onChange={(description) => setForm((current) => ({ ...current, description }))}
        placeholder="Registration Form"
      />
      <TextArea
        label="Confirmation message"
        value={form.confirmation_message}
        onChange={(confirmation_message) => setForm((current) => ({ ...current, confirmation_message }))}
        placeholder="Thank you for submitting..."
      />

      <Field label="Status">
        <select
          value={form.status}
          onChange={(e) => setForm((current) => ({ ...current, status: e.target.value as "draft" | "published" }))}
          className={inputCls}
        >
          <option value="draft">Draft</option>
          <option value="published">Published</option>
        </select>
      </Field>

      <div>
        <p className="text-[10px] uppercase tracking-widest text-gray-500 mb-4">Appearance</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Toggle
            label="Always dark"
            hint="Off: the form follows the visitor's device (black logos on light, white logos on dark). On: always dark."
            checked={form.dark_mode}
            onChange={(dark_mode) => setForm((current) => ({ ...current, dark_mode }))}
          />
          <Toggle
            label="Invert partner logo"
            hint="Turn on only if the partner logo file is white. It is then shown black on light and white on dark."
            checked={form.invert_partner_logo}
            onChange={(invert_partner_logo) => setForm((current) => ({ ...current, invert_partner_logo }))}
          />
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-4">
          <p className="text-[10px] uppercase tracking-widest text-gray-500">Form fields</p>
          <button
            type="button"
            onClick={addField}
            className="border border-black px-4 py-2 text-[10px] uppercase tracking-widest hover:bg-black hover:text-white transition-colors"
          >
            + Add field
          </button>
        </div>

        <div className="space-y-4">
          {form.fields.map((field, index) => (
            <div key={field.id} className="border border-black/10 p-4 space-y-3 bg-[#fafafa]">
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase tracking-widest text-gray-400">Field {index + 1}</span>
                <div className="flex gap-2">
                  <button type="button" onClick={() => moveField(index, -1)} disabled={index === 0} className="text-xs disabled:opacity-30">↑</button>
                  <button type="button" onClick={() => moveField(index, 1)} disabled={index === form.fields.length - 1} className="text-xs disabled:opacity-30">↓</button>
                  <button
                    type="button"
                    onClick={() => setForm((current) => ({ ...current, fields: current.fields.filter((_, i) => i !== index) }))}
                    className="text-xs text-red-500 hover:text-red-700"
                  >
                    Remove
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <TextField
                  label="Input label"
                  value={field.label}
                  onChange={(label) => updateField(index, { label })}
                />
                <Field label="Input type">
                  <select
                    value={field.type}
                    onChange={(e) => updateField(index, { type: e.target.value as CustomFormFieldType })}
                    className={inputCls}
                  >
                    {CUSTOM_FORM_FIELD_TYPES.map((type) => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </Field>
              </div>

              {(field.type === "select" || field.type === "radio") && (
                <TextField
                  label="Options"
                  value={field.options.join(", ")}
                  onChange={(options) =>
                    updateField(index, {
                      options: options.split(",").map((option) => option.trim()).filter(Boolean),
                    })
                  }
                  hint="Separate options with commas."
                />
              )}

              <label className="inline-flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={field.required}
                  onChange={(e) => updateField(index, { required: e.target.checked })}
                />
                Required
              </label>
            </div>
          ))}
          {form.fields.length === 0 && (
            <p className="border border-dashed border-black/20 p-6 text-sm text-gray-400 text-center">
              Add fields to build this form.
            </p>
          )}
        </div>
      </div>

      <div className="flex gap-3 border-t border-black/10 pt-6">
        <button
          type="submit"
          disabled={saving}
          className="bg-black text-white px-8 py-3 text-[11px] uppercase tracking-widest hover:bg-neutral-800 disabled:opacity-50"
        >
          {saving ? "Saving..." : formId ? "Update Form" : "Create Form"}
        </button>
        <button
          type="button"
          onClick={() => router.push("/cms/forms")}
          className="border border-black/20 px-8 py-3 text-[11px] uppercase tracking-widest text-gray-500 hover:border-black hover:text-black"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
