"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "@/components/common/SmartImage";
import CTABtn from "@/components/common/CTABtn";
import { HONEYPOT_FIELD, STARTED_AT_FIELD } from "@/lib/formGuard";
import { isOtherOption, OTHER_SUFFIX, type CustomFormDefinition, type CustomFormField } from "@/lib/customForms";

const POV_LOGO = "https://d1qlyda1dsr5ui.cloudfront.net/designpovindia.com/logo/Logo.svg";
const PARTNER_LOGO = "https://d1qlyda1dsr5ui.cloudfront.net/designpovindia.com/temp/edition/brands/1.png";

// Colours come from two CSS variables set on <main>: --fg (text, lines) and
// --bg (page). Light: black on white. Dark mode (CMS switch): white on black.
const labelClass = "text-[15px] text-(--fg)/50 font-medium";
const inputClass =
  "w-full bg-transparent border-b border-(--fg)/20 py-2 text-(--fg) outline-none text-[16px] md:text-[13px] font-medium rounded-none transition-colors focus:border-primary-blue placeholder:text-(--fg)/30";

// Light theme by default. "cf-auto" turns dark when the visitor's device is in
// dark mode; "cf-dark" (the CMS switch) is always dark. Logos are black on light
// and inverted to white on dark; "cf-logo-flipped" is the CMS "Invert partner
// logo" switch, for a logo that is white to begin with.
// Declaring color-scheme also stops phone browsers from force-darkening the page
// themselves (which left the black logo black on a dark page).
const DARK_VARS = "--fg:#ffffff;--bg:#000000;--accent:#7B7BFF;--error:#f87171;color-scheme:dark;";
const THEME_CSS = `
.custom-form{--fg:#000000;--bg:#ffffff;--accent:var(--primary-blue);--error:#dc2626;color-scheme:light;}
.custom-form .cf-logo-flipped{filter:invert(1);}
.custom-form.cf-dark{${DARK_VARS}}
.custom-form.cf-dark .cf-logo{filter:invert(1);}
.custom-form.cf-dark .cf-logo-flipped{filter:none;}
.custom-form.cf-auto{color-scheme:light dark;}
@media (prefers-color-scheme: dark){
  .custom-form.cf-auto{${DARK_VARS}}
  .custom-form.cf-auto .cf-logo{filter:invert(1);}
  .custom-form.cf-auto .cf-logo-flipped{filter:none;}
}
`;

// Short inputs sit two per row on tablet/desktop; long ones take the full row.
const isWide = (field: CustomFormField) => field.type === "textarea" || field.type === "radio";

const placeholders: Partial<Record<CustomFormField["type"], string>> = {
  email: "xyz@gmail.com",
  tel: "+91 XXXXX XXXXX",
};

function OtherInput({
  field,
  value,
  onChange,
}: {
  field: CustomFormField;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <input
      type="text"
      id={`${field.id}${OTHER_SUFFIX}`}
      name={`${field.id}${OTHER_SUFFIX}`}
      required
      autoFocus
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder="Please specify"
      aria-label={`${field.label}: please specify`}
      className={`${inputClass} mt-2 max-w-md`}
    />
  );
}

function FieldControl({
  field,
  value,
  onChange,
  otherValue,
  onOtherChange,
}: {
  field: CustomFormField;
  value: string;
  onChange: (value: string) => void;
  otherValue: string;
  onOtherChange: (value: string) => void;
}) {
  const showOther = (field.type === "select" || field.type === "radio") && isOtherOption(value);
  const common = {
    id: field.id,
    name: field.id,
    required: field.required,
    value,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => onChange(e.target.value),
  };

  if (field.type === "textarea") {
    return <textarea {...common} rows={3} placeholder={field.label} className={`${inputClass} resize-none`} />;
  }

  if (field.type === "select") {
    return (
      <>
        <div className="relative">
          <select {...common} className={`${inputClass} appearance-none pr-8 cursor-pointer ${value ? "" : "text-(--fg)/30"}`}>
            <option value="" disabled className="bg-(--bg)">Select</option>
            {field.options.map((option) => (
              <option key={option} value={option} className="bg-(--bg) text-(--fg)">{option}</option>
            ))}
          </select>
          <svg aria-hidden viewBox="0 0 24 24" className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 w-4 h-4 text-(--fg)/40" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M6 9l6 6 6-6" />
          </svg>
        </div>
        {showOther && <OtherInput field={field} value={otherValue} onChange={onOtherChange} />}
      </>
    );
  }

  if (field.type === "radio") {
    return (
      <div className="grid grid-cols-2 gap-x-4 gap-y-1 md:flex md:flex-wrap md:gap-x-8 md:gap-y-3 pt-1">
        {field.options.map((option) => {
          const selected = value === option;
          return (
            <label key={option} className="flex items-start md:items-center py-2 gap-2.5 md:gap-3 cursor-pointer min-w-0">
              <span className="relative flex items-center justify-center shrink-0">
                <input
                  type="radio"
                  name={field.id}
                  value={option}
                  required={field.required}
                  checked={selected}
                  onChange={(e) => onChange(e.target.value)}
                  className="peer appearance-none w-5 h-5 border border-(--fg)/25 rounded-full checked:border-(--accent) transition-all cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-primary-blue"
                />
                <span className="absolute w-2.5 h-2.5 bg-(--accent) rounded-full scale-0 peer-checked:scale-100 transition-transform pointer-events-none" />
              </span>
              <span className={`text-[14px] md:text-[15px] leading-5 transition-colors ${selected ? "text-(--accent) font-semibold" : "text-(--fg)/45"}`}>
                {option}
              </span>
            </label>
          );
        })}
        {showOther && (
          <div className="col-span-2 md:basis-full">
            <OtherInput field={field} value={otherValue} onChange={onOtherChange} />
          </div>
        )}
      </div>
    );
  }

  return (
    <input
      {...common}
      type={field.type}
      placeholder={placeholders[field.type] ?? field.label}
      className={inputClass}
    />
  );
}

export default function DynamicForm({ form }: { form: CustomFormDefinition }) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [startedAt, setStartedAt] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  // Light/dark: follows the visitor's device, unless the CMS forces dark.
  // All colours read the CSS variables in THEME_CSS, so nothing here needs to know which is active.
  const themeClass = form.darkMode ? "cf-dark" : "cf-auto";
  const ink = "var(--fg)";

  useEffect(() => setStartedAt(Date.now()), []);

  function startNewResponse() {
    setValues({});
    setError("");
    setStartedAt(Date.now());
    setSubmitted(false);
    window.scrollTo({ top: 0 });
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;
    setError("");
    setSubmitting(true);
    const data = new FormData(e.currentTarget);

    try {
      const res = await fetch("/api/form-submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: form.slug,
          values,
          [HONEYPOT_FIELD]: data.get(HONEYPOT_FIELD) ?? "",
          [STARTED_AT_FIELD]: startedAt,
        }),
      });
      if (!res.ok) {
        const result = await res.json().catch(() => null);
        setError(result?.error || "Could not submit the form. Please try again.");
        return;
      }
      setSubmitted(true);
      window.scrollTo({ top: 0 });
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className={`custom-form ${themeClass} min-h-[100svh] w-full bg-(--bg) font-display text-(--fg) overflow-x-hidden`}>
      <style>{THEME_CSS}</style>
        <section className="px-6 md:px-10 pb-20 md:pb-28">
          <div className="flex flex-col lg:flex-row lg:justify-between gap-10 lg:gap-16 lg:pt-16">
            {/* Left: intro. A grey band across the top on mobile/tablet; a plain sticky column on desktop. */}
            <div className="-mx-6 md:-mx-10 px-6 md:px-10 py-8 md:py-12 bg-(--fg)/6 lg:bg-transparent lg:mx-0 lg:px-0 lg:py-0 lg:w-1/3 self-stretch lg:self-start text-center flex flex-col items-center lg:sticky lg:top-16 lg:min-h-[calc(100svh-8rem)] lg:justify-center">
              {/* Logos, stacked */}
              <div className="flex flex-row lg:flex-col items-center justify-center text-center gap-4 sm:gap-6 lg:gap-4">
                <Link href="/" aria-label="Design POV home" className="transition-opacity hover:opacity-60">
                  <Image
                    src={POV_LOGO}
                    alt="Design POV"
                    width={220}
                    height={40}
                    unoptimized
                    className="cf-logo w-[120px] sm:w-[160px] lg:w-[200px] h-auto object-contain"
                  />
                </Link>
                <span aria-hidden className="text-xl md:text-2xl font-light text-(--fg)/40 leading-none">×</span>
                <Image
                  src={PARTNER_LOGO}
                  alt={form.title}
                  width={180}
                  height={80}
                  className={`${form.invertPartnerLogo ? "cf-logo-flipped" : "cf-logo"} h-9 sm:h-11 lg:h-14 w-auto object-contain`}
                />
              </div>

              {!submitted && (
                <>
                  <span aria-hidden className="block w-12 lg:w-full h-px bg-(--fg)/20 lg:bg-(--fg)/10 my-6 md:my-8 lg:my-10" />

                  <h1 className="text-[26px] md:text-[32px] lg:text-[36px] font-semibold leading-[1.2] text-(--fg)">
                    {form.description || "Registration Form"}
                  </h1>
                  <p className="mt-2 md:mt-3 text-[13px] md:text-sm text-(--fg)/50 leading-relaxed">
                    Fields marked <span className="text-primary-red">*</span> are required.
                  </p>
                </>
              )}
            </div>

            {/* Right: thank-you or form */}
            {submitted ? (
              <div className="w-full lg:max-w-[680px] flex flex-col items-center lg:items-start text-center lg:text-left gap-5 md:gap-6 py-6 lg:py-0 lg:min-h-[calc(100svh-8rem)] lg:justify-center lg:sticky lg:top-16 self-start">
                <h2 className="text-[28px] md:text-[40px] font-semibold leading-[1.15] text-(--fg)">Thank you.</h2>
                {form.confirmationMessage && (
                  <p className="text-[15px] md:text-base text-(--fg)/60 leading-relaxed max-w-[560px]">{form.confirmationMessage}</p>
                )}
                <div className="mt-4">
                  <CTABtn
                    label="Submit New Response"
                    onClick={startNewResponse}
                    btnBg="transparent"
                    btnHoverBg="var(--primary-blue)"
                    textColor={ink}
                    borderColor={ink}
                    borderHoverColor="transparent"
                    lineColor="transparent"
                    lineHoverColor="var(--primary-blue)"
                    bottomKey1Width="40px"
                    bottomKey2Width="12px"
                    bottomKey1Right="50px"
                    bottomKey2Right="15px"
                  />
                </div>
              </div>
            ) : (
            <form onSubmit={handleSubmit} className="w-full lg:max-w-[680px] flex flex-col gap-10">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-7 md:gap-y-8">
                {form.fields.map((field) => (
                  <div key={field.id} className={`flex flex-col gap-2 ${isWide(field) ? "md:col-span-2" : ""}`}>
                    <label htmlFor={field.type === "radio" ? undefined : field.id} className={labelClass}>
                      {field.label}
                      {field.required && <span className="text-primary-red ml-0.5">*</span>} :
                    </label>
                    <FieldControl
                      field={field}
                      value={values[field.id] ?? ""}
                      onChange={(value) => setValues((current) => ({ ...current, [field.id]: value }))}
                      otherValue={values[`${field.id}${OTHER_SUFFIX}`] ?? ""}
                      onOtherChange={(value) => setValues((current) => ({ ...current, [`${field.id}${OTHER_SUFFIX}`]: value }))}
                    />
                  </div>
                ))}
              </div>

              {/* Honeypot */}
              <div aria-hidden="true" className="absolute -left-[9999px] w-px h-px overflow-hidden">
                <label>
                  Website
                  <input name={HONEYPOT_FIELD} tabIndex={-1} autoComplete="off" />
                </label>
              </div>

              <div className="flex flex-col items-start gap-4">
                <CTABtn
                  label={submitting ? "Submitting..." : "Submit"}
                  disabled={submitting}
                  btnBg="transparent"
                  btnHoverBg="var(--primary-blue)"
                  textColor={ink}
                  borderColor={ink}
                  borderHoverColor="transparent"
                  lineColor="transparent"
                  lineHoverColor="var(--primary-blue)"
                  bottomKey1Width="40px"
                  bottomKey2Width="12px"
                  bottomKey1Right="50px"
                  bottomKey2Right="15px"
                />
                {error && <p role="alert" className="text-[13px] font-medium text-(--error)">{error}</p>}
              </div>
            </form>
            )}
          </div>
        </section>
    </main>
  );
}
