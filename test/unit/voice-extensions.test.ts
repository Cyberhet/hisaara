import { describe, it, expect } from "vitest";
import { parseUtterance } from "@/lib/parser";
import { extractFirstNumber } from "@/lib/numberWords";

describe("voice extensions — context, clarification, queries", () => {
  it("pairs each order in a multi-order utterance with its own rate", () => {
    const intents = parseUtterance("Rafiq ne 40 kurte diye 18 rupaye ek ka, Sameer ne 20 saree diye 50 rupaye ek ka");
    expect(intents).toHaveLength(2);
    expect(intents[0]).toMatchObject({ type: "create_agreement", contractorName: "Rafiq", quantity: 40, unitRatePaise: 1800, totalPaise: 72000 });
    expect(intents[1]).toMatchObject({ type: "create_agreement", contractorName: "Sameer", quantity: 20, unitRatePaise: 5000, totalPaise: 100000 });
  });

  it("asks for a missing rate instead of borrowing one from a different order", () => {
    const intents = parseUtterance("Rafiq ne 40 kurte diye, Sameer ne 20 saree diye 50 rupaye ek ka");
    expect(intents[0]).toMatchObject({
      type: "clarification_needed",
      field: "unitRatePaise",
      partial: { contractorName: "Rafiq", item: "kurte", quantity: 40 },
    });
    expect(intents[1]).toMatchObject({ type: "create_agreement", contractorName: "Sameer", unitRatePaise: 5000 });
  });

  it("carries a named contractor through payments, corrections and requests", () => {
    expect(parseUtterance("Rafiq ko 300 rupaye de diye")[0]).toMatchObject({
      type: "payment_amount",
      amountPaise: 30000,
      contractorName: "Rafiq",
    });
    expect(parseUtterance("Usne 15 rupaye ek ka galat bola tha")[0]).toMatchObject({
      type: "correction_mention",
      field: "unit_rate_paise",
      newRatePaise: 1500,
    });
    expect(parseUtterance("Rafiq se payment maango")[0]).toMatchObject({ type: "payment_request", contractorName: "Rafiq" });
  });

  it("answers common spoken questions without mutating anything", () => {
    expect(parseUtterance("Kitna kamaya hai?")[0].type).toBe("earnings_query");
    expect(parseUtterance("Kharcha kitna hua?")[0]).toMatchObject({ type: "expense_query", category: null });
    expect(parseUtterance("Kaam kya baki hai?")[0].type).toBe("pending_work_query");
    expect(parseUtterance("Rafiq ka kitna bakaya hai?")[0]).toMatchObject({ type: "contractor_query", contractorName: "Rafiq" });
  });

  it("handles basic Gujarati (romanized, script keywords and digits)", () => {
    expect(parseUtterance("Rafik ne 40 kurte aapya, 18 rupiya ek ka")[0]).toMatchObject({
      type: "create_agreement",
      contractorName: "Rafik",
      totalPaise: 72000,
    });
    expect(parseUtterance("બાકી કેટલું?")[0].type).toBe("balance_query");
    expect(parseUtterance("60 rupiya ખર્ચ")[0]).toMatchObject({ type: "expense", amountPaise: 6000 });
    expect(extractFirstNumber("૪૦ kurte")?.value).toBe(40);
  });

  it("parses savings goals and reminders from speech", () => {
    expect(parseUtterance("5000 rupaye ka bachat goal banao ghar ke liye")[0]).toMatchObject({
      type: "savings_goal",
      name: "ghar",
      targetPaise: 500000,
    });
    expect(parseUtterance("save 2000 for phone")[0]).toMatchObject({ type: "savings_goal", name: "phone", targetPaise: 200000 });
    expect(parseUtterance("Rafiq ko payment ka reminder laga do kal")[0]).toMatchObject({ type: "reminder", dueInDays: 1 });
    expect(parseUtterance("Rafiq ko payment ka reminder laga do aaj")[0]).toMatchObject({ type: "reminder", dueInDays: 0 });
  });
});
