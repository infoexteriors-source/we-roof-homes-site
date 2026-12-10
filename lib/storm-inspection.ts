/**
 * Storm-damage inspection requests from /insurance-claims (Eric, 2026-10-28).
 * Field rules follow the storm-inspection form's own README: allowlisted
 * concerns / timing / claim status, email optional, consent required. The
 * payload goes out through the same signed CRM webhook as every other form.
 */
import { z } from "zod";
import { CLAIM, CONCERNS, STORM_CONSENT_TEXT, STORM_CONSENT_VERSION, TIMINGS } from "./storm-options";

export { CLAIM, CONCERNS, STORM_CONSENT_TEXT, TIMINGS };


export const stormSchema = z.object({
  concerns: z.array(z.enum(CONCERNS)).min(1, "Choose at least one roof concern.").max(CONCERNS.length),
  timing: z.enum(TIMINGS, { message: "Choose an approximate time, or select “I’m not sure.”" }),
  claim: z.enum(CLAIM, { message: "Choose your claim status." }),
  name: z.string().trim().min(1, "Enter your name.").max(120),
  phone: z.string().trim().max(40).refine((v) => /^(?:1)?\d{10}$/.test(v.replace(/\D/g, "")), "Enter a valid phone number with 10 digits."),
  email: z.union([z.literal(""), z.email().max(254)]).optional().default(""),
  address: z.string().trim().min(3, "Enter the property street address.").max(200),
  city: z.string().trim().min(1, "Enter the city.").max(80),
  state: z.string().trim().min(2, "Enter the state.").max(30),
  zip: z.string().trim().regex(/^\d{5}(?:-\d{4})?$/, "Enter a valid ZIP code."),
  consent: z.literal(true, { message: "Please agree so we can contact you about your request." }),
  website: z.string().max(200).optional().default(""),
  turnstileToken: z.string().max(2048).optional().default(""),
  submissionId: z.string().regex(/^[\w-]{16,80}$/).optional(),
  utm_source: z.string().max(300).optional(),
  utm_medium: z.string().max(300).optional(),
  utm_campaign: z.string().max(300).optional(),
  gclid: z.string().max(300).optional(),
}).strict();

export type StormRequest = z.infer<typeof stormSchema>;

export function stormPayload(input: StormRequest) {
  const digits = input.phone.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
  const [firstName, ...rest] = input.name.trim().split(/\s+/);
  return {
    type: "storm_inspection_request",
    id: input.submissionId || crypto.randomUUID(),
    submittedAt: new Date().toISOString(),
    contact: {
      firstName,
      lastName: rest.join(" "),
      email: input.email.toLowerCase(),
      phone: `+1${digits}`,
      address: `${input.address}, ${input.city}, ${input.state}`,
      zip: input.zip,
    },
    storm: { concerns: input.concerns, timing: input.timing, claimFiled: input.claim },
    consent: { calls: true, email: !!input.email, sms: false, text: STORM_CONSENT_TEXT, version: STORM_CONSENT_VERSION },
    attribution: {
      sourcePage: "/insurance-claims",
      utm_source: input.utm_source, utm_medium: input.utm_medium, utm_campaign: input.utm_campaign, gclid: input.gclid,
    },
  };
}
