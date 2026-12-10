import assert from "node:assert/strict";
import test from "node:test";
import { NextRequest } from "next/server";
import { POST } from "../app/api/inspection-requests/route";

test("storm inspection API validates, signs and delivers; never claims a booking", async () => {
  const env = { ...process.env };
  const originalFetch = globalThis.fetch;
  let crmAccepted = true;
  let delivered: Record<string, any> | null = null;
  process.env.CRM_WEBHOOK_URL = "https://crm.example.test/leads";
  process.env.CRM_WEBHOOK_SECRET = "test-only-secret";
  process.env.TURNSTILE_SECRET_KEY = "test-only-key";
  process.env.UPSTASH_REDIS_REST_URL = "https://rate.example.test";
  process.env.UPSTASH_REDIS_REST_TOKEN = "test-only-token";
  globalThis.fetch = (async (url, init) => {
    const target = String(url);
    if (target.includes("rate.example")) return Response.json([{ result: 1 }, { result: 1 }]);
    if (target.includes("turnstile")) return Response.json({ success: true });
    if (target.includes("crm.example")) {
      assert.ok((init?.headers as Record<string, string>)["X-WeRoof-Signature"]);
      delivered = JSON.parse(String(init?.body));
      return new Response("{}", { status: crmAccepted ? 202 : 500 });
    }
    throw new Error("Unexpected destination");
  }) as typeof fetch;
  const valid = {
    concerns: ["Possible hail damage", "Leaks / water stains"], timing: "1–4 weeks ago", claim: "No",
    name: "Alex Rivera Diaz", phone: "(301) 555-0142", email: "", address: "123 Example Street", city: "Bethesda", state: "MD", zip: "20814",
    consent: true, website: "", turnstileToken: "test-token", submissionId: "storm-test-123456789",
  };
  const request = (body: unknown) => new NextRequest("http://localhost:3001/api/inspection-requests", {
    method: "POST", headers: { origin: "http://localhost:3001", "content-type": "application/json" }, body: JSON.stringify(body),
  });
  try {
    const ok = await POST(request(valid));
    assert.equal(ok.status, 200);
    assert.equal((await ok.json()).id, "storm-test-123456789");
    assert.equal(delivered!.type, "storm_inspection_request");
    assert.equal(delivered!.contact.phone, "+13015550142");
    assert.equal(delivered!.contact.lastName, "Rivera Diaz");
    assert.equal(delivered!.contact.address, "123 Example Street, Bethesda, MD");
    assert.equal(delivered!.consent.sms, false);
    assert.equal(delivered!.consent.email, false);
    assert.equal((await POST(request({ ...valid, concerns: [] }))).status, 400);
    assert.equal((await POST(request({ ...valid, concerns: ["Free roof!"] }))).status, 400);
    assert.equal((await POST(request({ ...valid, consent: false }))).status, 400);
    assert.equal((await POST(request({ ...valid, zip: "2081" }))).status, 400);
    assert.equal((await POST(request({ ...valid, extra: "x" }))).status, 400);
    assert.equal((await POST(request({ ...valid, website: "bot" }))).status, 400);
    crmAccepted = false;
    const failed = await POST(request(valid));
    assert.equal(failed.status, 503);
    assert.doesNotMatch((await failed.json()).error, /book/i);
  } finally {
    globalThis.fetch = originalFetch;
    for (const key of Object.keys(process.env)) if (!(key in env)) delete process.env[key];
    Object.assign(process.env, env);
  }
});
