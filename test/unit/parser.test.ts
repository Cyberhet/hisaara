import { describe, it, expect } from "vitest";
import { parseUtterance } from "@/lib/parser";

describe("parseUtterance — mandatory demo script", () => {
  it("parses new agreement creation", () => {
    const [intent] = parseUtterance("Rafiq bhai ne 40 kurte diye, 18 rupaye ek ka.");
    expect(intent.type).toBe("create_agreement");
    if (intent.type !== "create_agreement") throw new Error("wrong type");
    expect(intent.contractorName).toBe("Rafiq bhai");
    expect(intent.item).toBe("kurte");
    expect(intent.quantity).toBe(40);
    expect(intent.unitRatePaise).toBe(1800);
    expect(intent.totalPaise).toBe(72000);
  });

  it("parses delivery + payment update as two intents", () => {
    const intents = parseUtterance("35 kurte de diye, 300 rupaye mile.");
    expect(intents).toHaveLength(2);
    expect(intents[0]).toMatchObject({ type: "delivery", quantity: 35, item: "kurte" });
    expect(intents[1]).toMatchObject({ type: "payment_amount", amountPaise: 30000 });
  });

  it("parses a conflicting rate mention", () => {
    const [intent] = parseUtterance("Usne 15 rupaye ek ka bola tha.");
    expect(intent).toMatchObject({ type: "rate_mention", ratePaise: 1500 });
  });

  it("parses a conflicting payment claim", () => {
    const [intent] = parseUtterance("Maine 400 rupaye diye the, mile the.");
    expect(intent).toMatchObject({ type: "payment_amount", amountPaise: 40000 });
  });

  it("parses expenses and work hours from one utterance", () => {
    const intents = parseUtterance("60 rupaye kaam ka kharcha, 120 rupaye grocery aur aath ghante kaam.");
    expect(intents).toHaveLength(3);
    expect(intents[0]).toMatchObject({ type: "expense", amountPaise: 6000, category: "work" });
    expect(intents[1]).toMatchObject({ type: "expense", amountPaise: 12000, category: "groceries" });
    expect(intents[2]).toMatchObject({ type: "work_hours", hours: 8 });
  });

  it("parses a balance query", () => {
    const [intent] = parseUtterance("Kitna bakaya hai?");
    expect(intent.type).toBe("balance_query");
  });
});
