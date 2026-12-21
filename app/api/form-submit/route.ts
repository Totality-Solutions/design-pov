import { NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { isValidEmail, isValidPhone } from "@/lib/validation";
import { clientIp, detectBot, isRateLimited } from "@/lib/formGuard";
import { isOtherOption, normalizeCustomForm, OTHER_SUFFIX } from "@/lib/customForms";

const text = (value: unknown, max = 5000) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }

    const bot = detectBot(body);
    if (bot) {
      console.warn(`[custom-form] Dropped bot submission (${bot}) from ${clientIp(req)}`);
      return NextResponse.json({ success: true });
    }
    if (isRateLimited(clientIp(req))) {
      return NextResponse.json({ error: "Too many submissions. Please try again in a few minutes." }, { status: 429 });
    }

    const slug = text(body.slug, 200);
    const values = body.values && typeof body.values === "object"
      ? body.values as Record<string, unknown>
      : null;
    if (!slug || !values) {
      return NextResponse.json({ error: "Invalid form submission." }, { status: 400 });
    }

    const supabase = createServerClient();
    const { data: row, error: formError } = await supabase
      .from("custom_forms")
      .select("*")
      .eq("slug", slug)
      .eq("status", "published")
      .maybeSingle();

    if (formError || !row) {
      return NextResponse.json({ error: "This form is not available." }, { status: 404 });
    }
    const form = normalizeCustomForm(row);
    const cleanValues: Record<string, string> = {};

    for (const field of form.fields) {
      const value = text(values[field.id], field.type === "textarea" ? 5000 : 500);
      if (field.required && !value) {
        return NextResponse.json({ error: `Please complete "${field.label}".` }, { status: 400 });
      }
      if (field.type === "email" && value && !isValidEmail(value)) {
        return NextResponse.json({ error: `Please enter a valid ${field.label}.` }, { status: 400 });
      }
      if (field.type === "tel" && value && !isValidPhone(value)) {
        return NextResponse.json({ error: `Please enter a valid ${field.label}.` }, { status: 400 });
      }
      if ((field.type === "select" || field.type === "radio") && value && !field.options.includes(value)) {
        return NextResponse.json({ error: `Please select a valid ${field.label}.` }, { status: 400 });
      }
      if ((field.type === "select" || field.type === "radio") && value && isOtherOption(value)) {
        const other = text(values[`${field.id}${OTHER_SUFFIX}`], 500);
        if (!other) {
          return NextResponse.json({ error: `Please specify "${field.label}".` }, { status: 400 });
        }
        cleanValues[field.id] = `${value}: ${other}`;
        continue;
      }
      if (value) cleanValues[field.id] = value;
    }

    const { error } = await supabase
      .from("custom_form_submissions")
      .insert([{ form_id: form.id, form_slug: form.slug, data: cleanValues }]);

    if (error) {
      console.error("[custom-form] Supabase insert error:", error);
      return NextResponse.json({ error: "Could not save your submission. Please try again." }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[custom-form] API error:", error);
    return NextResponse.json({ error: "Could not save your submission. Please try again." }, { status: 500 });
  }
}
