// FR-VER-3: parses the Android SMS forwarder's raw bKash/Nagad text into a
// structured transaction. Both providers send a broadly similar shape --
// "Tk <amount> ... <11-digit BD mobile number> ... TrxID/TxnID <code>" -- so
// one tolerant pattern set covers both; kept as separate exports in case a
// provider's format diverges later.

export interface ParsedSms {
  trxId: string;
  amount: number;
  senderMsisdn: string | null;
}

const AMOUNT_RE = /Tk\.?\s*([\d,]+(?:\.\d{1,2})?)/i;
const MSISDN_RE = /(01\d{9})/;
const TRX_ID_RE = /(?:TrxID|Txn\s*ID|Transaction\s*ID)[:\s]+([A-Za-z0-9]+)/i;

function parseGeneric(text: string): ParsedSms | null {
  const amountMatch = AMOUNT_RE.exec(text);
  const trxMatch = TRX_ID_RE.exec(text);
  if (!amountMatch || !trxMatch) return null;

  const rawAmount = amountMatch[1];
  const rawTrxId = trxMatch[1];
  if (!rawAmount || !rawTrxId) return null;

  const amount = Number.parseFloat(rawAmount.replace(/,/g, ""));
  if (!Number.isFinite(amount)) return null;

  const msisdnMatch = MSISDN_RE.exec(text);

  return {
    trxId: rawTrxId,
    amount,
    senderMsisdn: msisdnMatch?.[1] ?? null,
  };
}

export function parseBkashSms(text: string): ParsedSms | null {
  return parseGeneric(text);
}

export function parseNagadSms(text: string): ParsedSms | null {
  return parseGeneric(text);
}

export function parseProviderSms(provider: "bkash" | "nagad", text: string): ParsedSms | null {
  return provider === "bkash" ? parseBkashSms(text) : parseNagadSms(text);
}
