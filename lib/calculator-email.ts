import type { CalculatorLead } from "./calculator-leads";
import { createCalculatorReport } from "./calculator-report";
import { roofReportUrl } from "./roof-view";
import { siteUrl } from "./content";
import { createHash } from "node:crypto";
import { workerEnv } from "./platform";

const reportText = (firstName: string, service: string, propertyUrl: string) =>
  `Hi ${firstName},\n\nYour ${service} planning report is attached as a PDF.\n\nView your roof online:\n${propertyUrl}\n\nThe range is illustrative, not a quote: current calculator rates are draft assumptions. A free inspection and written estimate will confirm your actual scope and price.\n\nQuestions? Call (240) 667-5275.\n\nWeRoof Homes`;

export async function emailCalculatorReport(input: CalculatorLead, id: string, fetcher?: typeof fetch) {
  const from = process.env.ESTIMATE_EMAIL_FROM;
  const service = input.calculation.service === "roof" ? "roof" : input.calculation.service === "siding" ? "siding" : "gutter";

  // Tegora: on Workers, send through Cloudflare Email Service from
  // send.weroofhomes.com (no third-party account or API key). Text only: the
  // binding silently drops messages that carry an html part. Replies go to
  // the business, not the no-reply sending address.
  const mailer = fetcher ? undefined : (await workerEnv()).ESTIMATE_EMAIL;
  if (mailer) {
    if (!from) throw new Error("Report email is not configured");
    const pdf = await createCalculatorReport(input);
    await mailer.send({
      to: input.email.toLowerCase(),
      from,
      ...(process.env.ESTIMATE_EMAIL_REPLY_TO ? { replyTo: process.env.ESTIMATE_EMAIL_REPLY_TO } : {}),
      subject: `Your WeRoof ${service} planning report`,
      text: reportText(input.firstName, service, roofReportUrl(siteUrl, input)),
      attachments: [{ filename: `weroof-${service}-planning-report.pdf`, content: pdf.buffer.slice(pdf.byteOffset, pdf.byteOffset + pdf.byteLength) as ArrayBuffer, type: "application/pdf", disposition: "attachment" }],
    });
    return { accepted: true };
  }

  fetcher ??= fetch;
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || !from) throw new Error("Report email is not configured");
  const pdf = await createCalculatorReport(input);
  const propertyUrl = roofReportUrl(siteUrl, input);
  const response = await fetcher("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "Idempotency-Key": `weroof-calculator-${id}-${createHash("sha256").update(JSON.stringify(input)).digest("hex").slice(0, 20)}`,
    },
    body: JSON.stringify({
      from,
      to: [input.email.toLowerCase()],
      subject: `Your WeRoof ${service} planning report`,
      text: reportText(input.firstName, service, propertyUrl),
      attachments: [{ filename: `weroof-${service}-planning-report.pdf`, content: Buffer.from(pdf).toString("base64"), content_type: "application/pdf" }],
    }),
    signal: AbortSignal.timeout(15000),
    redirect: "manual", // Workers rejects "error"; a 3xx is not ok, so it still fails below.
  });
  if (!response.ok) throw new Error("Report email was not accepted");
  return { accepted: true };
}
