export type PaystackPaymentEvidence = {
  status: string;
  reference: string;
  amount: number;
  currency: string;
};

export function matchesPaystackOrder(
  reference: string,
  totalNaira: number,
  transaction: PaystackPaymentEvidence,
): boolean {
  const expectedAmount = totalNaira * 100;
  return transaction.reference === reference &&
    transaction.currency === "NGN" &&
    Number.isSafeInteger(expectedAmount) &&
    Number.isSafeInteger(transaction.amount) &&
    transaction.amount === expectedAmount;
}

export function isSuccessfulPaystackPayment(
  reference: string,
  totalNaira: number,
  transaction: PaystackPaymentEvidence,
): boolean {
  return transaction.status === "success" &&
    matchesPaystackOrder(reference, totalNaira, transaction);
}

export function isFailedPaystackPayment(
  reference: string,
  totalNaira: number,
  transaction: PaystackPaymentEvidence,
): boolean {
  return transaction.status === "failed" &&
    matchesPaystackOrder(reference, totalNaira, transaction);
}
