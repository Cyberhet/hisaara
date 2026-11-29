import { describe, it, expect } from "vitest";
import { parseUtterance } from "@/lib/parser";

describe("voice adversarial cases", () => {
  it("accepts spoken numbers and multipliers for both quantities and rates", () => {
    expect(parseUtterance("Rafiq ne chaalis kurte diye, atharah rupaye ek ka")[0]).toMatchObject({
      type: "create_agreement", quantity: 40, unitRatePaise: 1800, totalPaise: 72000,
    });
    expect(parseUtterance("Rafiq ne 40 kurte diye, paanch sau rupaye ek ka")[0]).toMatchObject({
      type: "create_agreement", unitRatePaise: 50000,
    });
    expect(parseUtterance("ek hazaar rupaye mile")[0]).toMatchObject({
      type: "payment_amount", amountPaise: 100000,
    });
  });

  it("does not let an earlier quantity masquerade as the rate", () => {
    expect(parseUtterance("Rafiq ne 40 kurte diye atharah rupaye ek ka")[0]).toMatchObject({
      type: "create_agreement", quantity: 40, unitRatePaise: 1800, totalPaise: 72000,
    });
  });

  it("handles mixed-language orders and ambiguous follow-ups without mutating", () => {
    expect(parseUtterance("Rafiq ne 40 kurte diye, 18 rupees each")[0]).toMatchObject({
      type: "create_agreement", unitRatePaise: 1800,
    });
    const followUp = parseUtterance("usko 300 de diye")[0];
    expect(followUp.type).not.toBe("create_agreement"); // resolved from DB context, not invented
    expect(parseUtterance("Sameer ka kitna bakaya hai?")[0]).toMatchObject({
      type: "contractor_query", contractorName: "Sameer",
    });
  });

  it("treats corrections as proposals and rejects negative amounts", () => {
    expect(parseUtterance("actually 15 rupaye ek ka bola tha")[0]).toMatchObject({
      type: "correction_mention", newRatePaise: 1500,
    });
    expect(parseUtterance("-100 rupaye mile")[0].type).toBe("unrecognized");
  });

  it("keeps multiple contractors separate in one utterance", () => {
    const intents = parseUtterance("Rafiq ne 40 kurte diye 18 rupaye ek ka, Sameer ne 20 saree diye 50 rupaye ek ka");
    expect(intents.map((i) => i.type)).toEqual(["create_agreement", "create_agreement"]);
    expect(intents.map((i) => (i.type === "create_agreement" ? i.contractorName : ""))).toEqual(["Rafiq", "Sameer"]);
  });
});
