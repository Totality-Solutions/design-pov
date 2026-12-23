export const CUSTOM_FORM_FIELD_TYPES = [
  "text",
  "email",
  "tel",
  "number",
  "date",
  "textarea",
  "select",
  "radio",
] as const;

export type CustomFormFieldType = (typeof CUSTOM_FORM_FIELD_TYPES)[number];

export type CustomFormField = {
  id: string;
  label: string;
  type: CustomFormFieldType;
  required: boolean;
  options: string[];
};

export type CustomFormDefinition = {
  id: string;
  slug: string;
  title: string;
  description: string;
  confirmationMessage: string;
  status: "draft" | "published";
  fields: CustomFormField[];
  /** Public page on a black background, logos inverted to white. */
  darkMode: boolean;
  /** Flip the partner logo's colours (on top of dark mode's own inversion). */
  invertPartnerLogo: boolean;
  createdAt: string;
  updatedAt: string;
};

export type CustomFormPayload = {
  slug: string;
  title: string;
  description: string;
  confirmation_message: string;
  status: "draft" | "published";
  fields: CustomFormField[];
  dark_mode: boolean;
  invert_partner_logo: boolean;
};

export type CustomFormSubmission = {
  id: string;
  formId: string;
  formSlug: string;
  data: Record<string, string>;
  createdAt: string;
};

// A choice option named "Other" (e.g. "Other", "Others", "Other (please specify)")
// asks for a typed answer. The page sends it under `${field.id}${OTHER_SUFFIX}` and
// the server stores the answer as "Other: <typed text>".
export const OTHER_SUFFIX = "__other";
export const isOtherOption = (option: string) => /^others?\b/i.test(option.trim());

const text = (value: unknown) => (typeof value === "string" ? value : "");

export function normalizeCustomForm(row: Record<string, unknown>): CustomFormDefinition {
  return {
    id: text(row.id),
    slug: text(row.slug),
    title: text(row.title),
    description: text(row.description),
    confirmationMessage: text(row.confirmation_message),
    status: row.status === "published" ? "published" : "draft",
    fields: normalizeCustomFormFields(row.fields),
    darkMode: row.dark_mode === true,
    invertPartnerLogo: row.invert_partner_logo === true,
    createdAt: text(row.created_at),
    updatedAt: text(row.updated_at),
  };
}

export function normalizeCustomFormFields(value: unknown): CustomFormField[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const field = item as Record<string, unknown>;
    const type = text(field.type);
    if (!CUSTOM_FORM_FIELD_TYPES.includes(type as CustomFormFieldType)) return [];
    return [{
      id: text(field.id),
      label: text(field.label),
      type: type as CustomFormFieldType,
      required: field.required === true,
      options: Array.isArray(field.options)
        ? field.options.map(text).filter(Boolean)
        : [],
    }];
  });
}

export function normalizeCustomFormSubmission(row: Record<string, unknown>): CustomFormSubmission {
  const rawData = row.data && typeof row.data === "object" ? row.data as Record<string, unknown> : {};
  const data = Object.fromEntries(
    Object.entries(rawData).map(([key, value]) => [key, text(value)])
  );
  return {
    id: text(row.id),
    formId: text(row.form_id),
    formSlug: text(row.form_slug),
    data,
    createdAt: text(row.created_at),
  };
}

export function customFormPayloadFromBody(body: unknown): CustomFormPayload | null {
  if (!body || typeof body !== "object") return null;
  const value = body as Record<string, unknown>;
  const status = value.status;
  if (status !== "draft" && status !== "published") return null;

  const fields = normalizeCustomFormFields(value.fields);
  const slug = makeFormSlug(text(value.slug));
  const title = text(value.title).trim();
  if (
    !slug ||
    !title ||
    fields.length === 0 ||
    fields.some((field) => !field.id || !field.label) ||
    new Set(fields.map((field) => field.id)).size !== fields.length
  ) return null;

  return {
    slug,
    title,
    description: text(value.description).trim(),
    confirmation_message: text(value.confirmation_message).trim(),
    status,
    fields,
    dark_mode: value.dark_mode === true,
    invert_partner_logo: value.invert_partner_logo === true,
  };
}

export function makeFieldId(label: string, existing: string[]) {
  const base = label
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40) || "field";
  let id = base;
  let suffix = 2;
  while (existing.includes(id)) {
    id = `${base}-${suffix}`;
    suffix += 1;
  }
  return id;
}

export function makeFormSlug(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
}
