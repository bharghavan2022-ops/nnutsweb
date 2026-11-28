"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  BUDGET_RANGES,
  CONTACT_METHODS,
  CREATIVE_SERVICES,
  GROWTH_SERVICES,
  TIMELINES,
  enquirySchema,
  type EnquiryRoute,
} from "@/lib/leads/schema";
import { postEnquiry } from "@/lib/leads/client";
import { Arrow, buttonClasses } from "@/components/ui/Button";
import { CheckboxField, ChoiceField, SelectField, TextArea, TextField } from "./fields";
import { Turnstile, turnstileEnabled } from "./Turnstile";

type Values = {
  name: string;
  email: string;
  brand: string;
  phone: string;
  preferred_contact: (typeof CONTACT_METHODS)[number];
  service_type: string;
  requirement: string;
  budget_range: string;
  timeline: string;
  brief: string;
  instagram_handle: string;
  wants_consultation: boolean;
  consent: boolean;
};

type Errors = Partial<Record<keyof Values | "form", string>>;

const COPY: Record<EnquiryRoute, { submit: string; success: string; requirement: string; brief: string }> = {
  growth: {
    submit: "Send growth brief",
    success: "Your growth brief is with the team.",
    requirement: "What do you need help with?",
    brief: "Anything else we should know? Current channels, goals, what's been tried.",
  },
  creative: {
    submit: "Send project brief",
    success: "Your project brief is with the team.",
    requirement: "What are you looking to make?",
    brief: "Tell us about the project: the product, audience, where it will run and any references.",
  },
  audit: {
    submit: "Request detailed audit",
    success: "Your detailed audit request is in.",
    requirement: "",
    brief: "Anything specific you'd like us to look at?",
  },
};

export function EnquiryForm({
  route,
  defaults = {},
  auditRunId,
  source,
}: {
  route: EnquiryRoute;
  defaults?: Partial<Values>;
  auditRunId?: string;
  source?: string;
}) {
  const [values, setValues] = useState<Values>({
    name: "",
    email: "",
    brand: "",
    phone: "",
    preferred_contact: "Email",
    service_type: "",
    requirement: "",
    budget_range: "",
    timeline: "",
    brief: "",
    instagram_handle: "",
    wants_consultation: true,
    consent: false,
    ...defaults,
  });
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<"idle" | "submitting" | "success">("idle");
  const [attempted, setAttempted] = useState(false);
  const [token, setToken] = useState<string>();
  const [resetKey, setResetKey] = useState(0);
  const honeypot = useRef<HTMLInputElement>(null);
  const startedAt = useRef(0);
  const formRef = useRef<HTMLFormElement>(null);
  const copy = COPY[route];

  // Start the fill-time clock on the client (a server timestamp would be the build time).
  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  const buildPayload = () => {
    const common = {
      route,
      name: values.name,
      email: values.email,
      brand: values.brand,
      phone: values.phone,
      preferred_contact: values.preferred_contact,
      brief: values.brief,
      consent: values.consent,
    };
    if (route === "audit") {
      return { ...common, instagram_handle: values.instagram_handle.replace(/^@/, ""), audit_run_id: auditRunId, wants_consultation: values.wants_consultation };
    }
    return { ...common, service_type: values.service_type, requirement: values.requirement, budget_range: values.budget_range, timeline: values.timeline };
  };

  const validate = (): Errors => {
    const result = enquirySchema.safeParse({ ...buildPayload(), attribution: {}, form_started_at: 1, company_website: "" });
    if (result.success) return {};
    const out: Errors = {};
    for (const issue of result.error.issues) {
      const key = issue.path[0] as keyof Values;
      if (key && !out[key]) out[key] = issue.message.startsWith("Invalid option") ? "Please choose an option" : issue.message;
    }
    return out;
  };

  const set = <K extends keyof Values>(key: K, v: Values[K]) => {
    setValues((prev) => ({ ...prev, [key]: v }));
    if (attempted) setErrors((prev) => ({ ...prev, [key]: undefined, form: undefined }));
  };

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setAttempted(true);
    const found = validate();
    if (Object.keys(found).length) {
      setErrors(found);
      // Move focus to the first invalid control for keyboard and screen-reader users.
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>("[aria-invalid='true'] input, [aria-invalid='true']")?.focus());
      return;
    }
    if (turnstileEnabled && !token) {
      setErrors({ form: "Please complete the verification below." });
      return;
    }

    setStatus("submitting");
    setErrors({});
    const res = await postEnquiry(buildPayload() as never, {
      formStartedAt: startedAt.current || Date.now() - 60_000,
      honeypot: honeypot.current?.value,
      turnstileToken: token,
      source,
    });

    if (res.ok) {
      setStatus("success");
      formRef.current?.scrollIntoView({ block: "start" });
      return;
    }

    setStatus("idle");
    setResetKey((k) => k + 1);
    const fieldErrors: Errors = {};
    for (const [k, msgs] of Object.entries(res.fields ?? {})) fieldErrors[k as keyof Values] = msgs[0];
    const form =
      res.code === "rate_limited" && res.retryAfter
        ? `${res.message} (about ${Math.ceil(res.retryAfter / 60)} min)`
        : res.message;
    setErrors({ ...fieldErrors, form });
  }

  if (status === "success") {
    const first = values.name.trim().split(/\s+/)[0];
    return (
      <div ref={formRef as never} role="status" className="scroll-mt-28 border-t border-ink pt-10">
        <span className="flex size-12 items-center justify-center rounded-full bg-ink text-paper">
          <svg aria-hidden viewBox="0 0 16 16" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M2.5 8.5l3.5 3.5 7.5-8" />
          </svg>
        </span>
        <h3 className="mt-8 text-h2 font-semibold">Thank you, {first}.</h3>
        <p className="mt-4 max-w-[46ch] text-lead text-muted">{copy.success}</p>
        <ol className="mt-10 max-w-xl divide-y divide-line border-y border-line">
          <li className="flex gap-5 py-4"><span className="tabular-nums text-muted">01</span>The right person on the team reads your brief.</li>
          <li className="flex gap-5 py-4"><span className="tabular-nums text-muted">02</span>We reply by {values.preferred_contact.toLowerCase()} with questions or a time to talk.</li>
          <li className="flex gap-5 py-4"><span className="tabular-nums text-muted">03</span>If it&rsquo;s a fit, we come back with an approach, timeline and budget.</li>
        </ol>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/work" className={buttonClasses("secondary")}>See the work <Arrow /></Link>
          {route !== "audit" && <Link href="/9x-audit" className={buttonClasses("ghost")}>Try the 9X Audit <Arrow /></Link>}
        </div>
      </div>
    );
  }

  const services = route === "growth" ? GROWTH_SERVICES : CREATIVE_SERVICES;
  const submitting = status === "submitting";

  return (
    <form ref={formRef} noValidate onSubmit={onSubmit} className="scroll-mt-28" aria-busy={submitting}>
      {/* Honeypot: hidden from people and assistive tech; bots fill it in. */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Company website
          <input ref={honeypot} type="text" name="company_website" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>

      <div className="grid gap-x-8 gap-y-9 md:grid-cols-2">
        <TextField label="Your name" name="name" autoComplete="name" value={values.name} onChange={(e) => set("name", e.target.value)} error={errors.name} />
        <TextField label="Brand or company" name="brand" autoComplete="organization" value={values.brand} onChange={(e) => set("brand", e.target.value)} error={errors.brand} />
        <TextField label="Work email" name="email" type="email" autoComplete="email" inputMode="email" value={values.email} onChange={(e) => set("email", e.target.value)} error={errors.email} />
        <TextField
          label="Phone"
          name="phone"
          type="tel"
          autoComplete="tel"
          optional={values.preferred_contact === "Email"}
          value={values.phone}
          onChange={(e) => set("phone", e.target.value)}
          error={errors.phone}
        />

        {route === "audit" ? (
          <TextField
            label="Instagram handle"
            name="instagram_handle"
            className="md:col-span-2"
            value={values.instagram_handle}
            onChange={(e) => set("instagram_handle", e.target.value)}
            error={errors.instagram_handle}
            autoCapitalize="none"
            spellCheck={false}
          />
        ) : (
          <>
            <SelectField label="Service" name="service_type" options={services} value={values.service_type} onChange={(e) => set("service_type", e.target.value)} error={errors.service_type} />
            <TextField label={copy.requirement} name="requirement" value={values.requirement} onChange={(e) => set("requirement", e.target.value)} error={errors.requirement} maxLength={300} />
            <ChoiceField className="md:col-span-2" label="Budget range" name="budget_range" options={BUDGET_RANGES} value={values.budget_range} onChange={(v) => set("budget_range", v)} error={errors.budget_range} />
            <ChoiceField className="md:col-span-2" label="Timeline" name="timeline" options={TIMELINES} value={values.timeline} onChange={(v) => set("timeline", v)} error={errors.timeline} />
          </>
        )}

        <TextArea
          className="md:col-span-2"
          label={route === "creative" ? "Project brief" : "Brief"}
          name="brief"
          optional={route !== "creative"}
          hint={copy.brief}
          value={values.brief}
          onChange={(e) => set("brief", e.target.value)}
          error={errors.brief}
          maxLength={4000}
        />

        <ChoiceField
          className="md:col-span-2"
          label="Preferred way to reach you"
          name="preferred_contact"
          options={CONTACT_METHODS}
          value={values.preferred_contact}
          onChange={(v) => set("preferred_contact", v as Values["preferred_contact"])}
        />

        {route === "audit" && (
          <CheckboxField className="md:col-span-2" checked={values.wants_consultation} onChange={(v) => set("wants_consultation", v)}>
            I&rsquo;d also like a consultation to talk through the findings.
          </CheckboxField>
        )}

        <CheckboxField className="md:col-span-2" checked={values.consent} onChange={(v) => set("consent", v)} error={errors.consent}>
          I agree to {`NNUTS Media`} storing these details to respond to this enquiry. See our{" "}
          <Link href="/privacy" className="underline underline-offset-2">privacy notice</Link>.
        </CheckboxField>

        <div className="md:col-span-2">
          <Turnstile onToken={setToken} resetKey={resetKey} />
        </div>
      </div>

      {errors.form && (
        <p role="alert" className="mt-8 border-l-2 border-error pl-4 text-error">
          {errors.form}
        </p>
      )}

      <div className="mt-10 flex flex-col gap-4 border-t border-line pt-8 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-[44ch] text-sm text-muted">We use these details only to reply to this enquiry.</p>
        <button type="submit" disabled={submitting} className={buttonClasses("primary", "lg", "w-full sm:w-auto")}>
          {submitting ? "Sending…" : copy.submit}
          {!submitting && <Arrow />}
        </button>
      </div>
    </form>
  );
}
