import { z } from "zod";

/**
 * Enquiry schemas — shared by the client forms and the API so validation is identical.
 * Forms are deliberately short (brief §05): name, brand, contact, requirement,
 * budget range, timeline, brief — plus attribution captured silently.
 */

export const ENQUIRY_ROUTES = ["growth", "creative", "audit"] as const;
export type EnquiryRoute = (typeof ENQUIRY_ROUTES)[number];

export const BUDGET_RANGES = [
  "Under ₹1L",
  "₹1L – ₹3L",
  "₹3L – ₹7L",
  "₹7L – ₹15L",
  "₹15L+",
  "Not sure yet",
] as const; // PLACEHOLDER bands — confirm currency and ranges with NNUTS before launch.

export const TIMELINES = ["ASAP", "Within 1 month", "1–3 months", "3+ months", "Flexible"] as const;

export const GROWTH_SERVICES = [
  "Social media management",
  "Campaign strategy",
  "Performance marketing consultation",
  "Content strategy",
  "Other",
] as const;

export const CREATIVE_SERVICES = [
  "Commercial / brand film",
  "Product shoot",
  "Motion & editing",
  "Brand identity",
  "Packaging design",
  "Campaign design & collateral",
  "Other",
] as const;

export const CONTACT_METHODS = ["Email", "Phone", "WhatsApp"] as const;

const trimmed = (max: number) => z.string().trim().max(max);
const optionalText = (max: number) =>
  trimmed(max)
    .optional()
    .transform((v) => (v ? v : undefined));

/** Lenient international phone: digits, spaces, +, -, (), 7–15 digits. */
const phone = z
  .string()
  .trim()
  .max(24)
  .refine((v) => v === "" || /^\+?[\d\s\-()]{7,24}$/.test(v) && (v.match(/\d/g)?.length ?? 0) >= 7, {
    message: "Enter a valid phone number",
  })
  .optional()
  .transform((v) => (v ? v : undefined));

export const attributionSchema = z
  .object({
    source: optionalText(80),
    utm_source: optionalText(120),
    utm_medium: optionalText(120),
    utm_campaign: optionalText(160),
    utm_term: optionalText(160),
    utm_content: optionalText(160),
    page_path: optionalText(300),
    landing_page: optionalText(500),
    referrer: optionalText(500),
  })
  .partial()
  .default({});

/** Anti-spam metadata posted with every form. Not stored. */
export const antiSpamSchema = z.object({
  /** Honeypot — real users never see or fill this field. */
  company_website: z.string().max(200).optional(),
  /** ms epoch when the form was first rendered. */
  form_started_at: z.number().int().positive(),
  turnstile_token: z.string().max(4096).optional(),
});

const contactFields = {
  name: trimmed(120).min(2, "Please enter your name"),
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid work email").max(254)),
  brand: trimmed(160).min(1, "Please enter your brand or company"),
  phone,
  preferred_contact: z.enum(CONTACT_METHODS).default("Email"),
  consent: z.literal(true, { message: "Please agree to be contacted about your enquiry" }),
};

export const growthEnquirySchema = z.object({
  route: z.literal("growth"),
  ...contactFields,
  service_type: z.enum(GROWTH_SERVICES),
  requirement: trimmed(300).min(3, "Tell us briefly what you need"),
  budget_range: z.enum(BUDGET_RANGES),
  timeline: z.enum(TIMELINES),
  brief: optionalText(4000),
});

export const creativeEnquirySchema = z.object({
  route: z.literal("creative"),
  ...contactFields,
  service_type: z.enum(CREATIVE_SERVICES),
  requirement: trimmed(300).min(3, "Tell us briefly what you need"),
  budget_range: z.enum(BUDGET_RANGES),
  timeline: z.enum(TIMELINES),
  brief: trimmed(4000).min(20, "A few sentences about the project helps us respond properly"),
});

/** Detailed 9X Audit / consultation request (wireframe C step 04). */
export const auditEnquirySchema = z.object({
  route: z.literal("audit"),
  ...contactFields,
  instagram_handle: z
    .string()
    .trim()
    .regex(/^[a-z0-9._]{1,30}$/i, "Invalid Instagram handle"),
  audit_run_id: z.uuid().optional(),
  wants_consultation: z.boolean().default(false),
  brief: optionalText(2000),
});

export const enquirySchema = z
  .discriminatedUnion("route", [growthEnquirySchema, creativeEnquirySchema, auditEnquirySchema])
  .and(z.object({ attribution: attributionSchema }))
  .and(antiSpamSchema)
  .superRefine((v, ctx) => {
    if ((v.preferred_contact === "Phone" || v.preferred_contact === "WhatsApp") && !v.phone) {
      ctx.addIssue({ code: "custom", path: ["phone"], message: `Add a number so we can reach you by ${v.preferred_contact}` });
    }
  });

export type EnquiryInput = z.input<typeof enquirySchema>;
export type Enquiry = z.output<typeof enquirySchema>;

export const auditCheckSchema = z
  .object({
    /** "self" = question audit, Instagram is not read. Default: automated test. */
    mode: z.enum(["self", "automated"]).optional(),
    profile: z.string().trim().min(1, "Paste your Instagram profile link").max(300),
    consent: z.literal(true, { message: "Please confirm you are authorised to request this audit" }),
    // Optional self-check answers. Validated against the question bank by parseAnswers().
    answers: z
      .record(z.string().max(40), z.union([z.string().max(40), z.array(z.string().max(40)).max(10)]))
      .refine((a) => Object.keys(a).length <= 20, "Too many answers")
      .optional(),
  })
  .and(antiSpamSchema);
