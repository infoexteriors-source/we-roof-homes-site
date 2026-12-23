import { test } from "node:test";
import assert from "node:assert/strict";
import { leadEventBody, payloadLead, whatOf } from "../lib/lead-event";
import { formWhat } from "../lib/leads";
import { calculatorLeadPayload, calculatorLeadSchema } from "../lib/calculator-leads";
import { stormPayload, stormSchema } from "../lib/storm-inspection";

// What Eric's instant lead text carries (Tegora Ops formats it: "Call now: (240) 555-0100").
test("lead event body: contact holds name, phone, email, what, zip; PII only inside contact", () => {
  const body = leadEventBody("weroof:abc", "Website form", { name: "Alex Rivera", phone: "+12405550100", email: "alex@example.com", what: "Roof repair", zip: "20905" }, "2026-12-23T12:00:00.000Z");
  assert.deepEqual(body, {
    id: "weroof:abc", received_at: "2026-12-23T12:00:00.000Z", source: "Website form", status: "new", test: false,
    contact: { name: "Alex Rivera", phone: "+12405550100", email: "alex@example.com", what: "Roof repair", zip: "20905" },
  });
  assert.equal(leadEventBody("x", "s", { name: "Test Lead", phone: "" }).test, true);
});

test("what is joined with commas and capped at 240 characters", () => {
  assert.equal(whatOf(["a", "", false, null, "  b  "]), "a, b");
  const long = whatOf(["x".repeat(300)]);
  assert.equal(long.length, 240);
  assert.ok(long.endsWith("…"));
});

test("free-inspection form: service, insurance hint, address, text OK", () => {
  assert.equal(formWhat({ service: "Roof inspection", address: "10 Example St, Olney" }), "Free roof inspection request, at 10 Example St, Olney");
  assert.equal(formWhat({ service: "Storm damage", address: "10 Example St", smsConsent: true }), "Storm damage, wants a free inspection, possible insurance claim, at 10 Example St, OK to text");
});

test("calculator estimate: service, range, inspection, need, timing, call preference, notes, material, extras", () => {
  const input = calculatorLeadSchema.parse({
    firstName: "Alex", email: "Alex@Example.com", phone: "(240) 555-0100", address: "10 Example Street, Olney MD", zip: "20832",
    calculation: { service: "roof", size: "1750-2500", stories: 2, shape: "gable", pitch: "moderate", material: "architectural" },
    project: { role: "Homeowner", need: "Storm damage", timeline: "As soon as possible", age: "Over 20 years", financing: "Interested", priority: "Best value", contactMethod: "Phone call", contactTime: "Morning", structures: [], interests: ["Gutters"], notes: "Leak over the kitchen", unknowns: [], propertyConfirmed: true, inspectionRequested: true },
  });
  const lead = payloadLead(calculatorLeadPayload(input));
  assert.ok(lead);
  assert.equal(lead.source, "Cost calculator");
  assert.equal(lead.contact.name, "Alex");
  assert.equal(lead.contact.phone, "+12405550100");
  assert.equal(lead.contact.email, "alex@example.com");
  assert.equal(lead.contact.zip, "20832");
  assert.match(lead.contact.what!, /^Roof replacement estimate \$[\d,]+–\$[\d,]+, wants an inspection, Storm damage, possible insurance claim, as soon as possible, prefers a call \(morning\), note: Leak over the kitchen, architectural shingles, also gutters, asked about financing$/);
  assert.ok(lead.contact.what!.length <= 240);
});

test("storm-damage form: concerns, storm timing, claim status", () => {
  const input = stormSchema.parse({
    concerns: ["Wind / missing shingles", "Possible hail damage"], timing: "Within the past week", claim: "Yes",
    name: "Jordan Lee", phone: "240-555-0100", email: "", address: "10 Example St", city: "Olney", state: "MD", zip: "20832", consent: true,
  });
  const lead = payloadLead(stormPayload(input));
  assert.deepEqual(lead, {
    source: "Storm damage form",
    contact: { name: "Jordan Lee", phone: "+12405550100", email: "", zip: "20832", what: "Storm damage inspection, Wind / missing shingles + Possible hail damage, storm within the past week, insurance claim filed: yes" },
  });
});

test("unfinished calculator: still a tap-to-call text", () => {
  const lead = payloadLead({ id: "x-draft", type: "calculator_saved_interest", contact: { firstName: "Sam", email: "s@example.com", phone: "+12405550100", zip: "20832" } });
  assert.equal(lead?.contact.what, "Started the cost calculator (not finished), asked to be contacted");
  assert.equal(payloadLead({ id: "x", type: "other" }), null);
});
