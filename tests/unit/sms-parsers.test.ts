import { describe, expect, it } from "vitest";
import { parseBkashSms, parseNagadSms, parseProviderSms } from "@/lib/sms-parsers";

describe("parseBkashSms", () => {
  it("parses a standard bKash received-payment SMS", () => {
    const text =
      "You have received Tk 1,000.00 from 01812345678. Ref 9XXXXX Fee Tk 0.00 Balance Tk 5,000.00 TrxID 9H74AB12CD at 20/08/2026 20:15";
    expect(parseBkashSms(text)).toEqual({
      trxId: "9H74AB12CD",
      amount: 1000,
      senderMsisdn: "01812345678",
    });
  });

  it("returns null when no TrxID is present", () => {
    expect(parseBkashSms("You have received Tk 500.00 from 01812345678.")).toBeNull();
  });

  it("returns null when no amount is present", () => {
    expect(parseBkashSms("Payment confirmed. TrxID ABC123")).toBeNull();
  });
});

describe("parseNagadSms", () => {
  it("parses a standard Nagad received-payment SMS", () => {
    const text = "You have received Tk. 500.00 from 01912345678. TxnID: ABCD1234EFGH. Balance: Tk 2,500.00";
    expect(parseNagadSms(text)).toEqual({
      trxId: "ABCD1234EFGH",
      amount: 500,
      senderMsisdn: "01912345678",
    });
  });
});

describe("parseProviderSms", () => {
  it("dispatches by provider", () => {
    const text = "Tk 250.00 received. TrxID XYZ789";
    expect(parseProviderSms("bkash", text)?.trxId).toBe("XYZ789");
    expect(parseProviderSms("nagad", text)?.trxId).toBe("XYZ789");
  });
});
