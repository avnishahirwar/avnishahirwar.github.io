/**
 * Payment mode resolution for the checkout edge functions.
 *
 * The mode is explicit and fail-closed:
 *  - test  : needs RAZORPAY_KEY_ID (rzp_test_) and RAZORPAY_KEY_SECRET
 *  - live  : needs RAZORPAY_LIVE_KEY_ID (rzp_live_) and RAZORPAY_LIVE_KEY_SECRET
 *  - unset : defaults to test, so a deployment cannot start taking real money
 *  - other : refuses, so a typo cannot silently enable or disable live payments
 *
 * No database or Deno.serve access, so it can be unit tested on its own.
 */

export type PaymentMode = { mode: "live" | "test"; keyId: string; keySecret: string };

export function resolvePaymentMode(env: (name: string) => string | undefined): PaymentMode | null {
  const mode = (env("PAYMENTS_MODE") || "test").trim().toLowerCase();
  if (mode === "live") {
    const keyId = (env("RAZORPAY_LIVE_KEY_ID") || "").trim();
    const keySecret = (env("RAZORPAY_LIVE_KEY_SECRET") || "").trim();
    if (!keyId.startsWith("rzp_live_") || !keySecret) return null;
    return { mode: "live", keyId, keySecret };
  }
  if (mode === "test") {
    const keyId = (env("RAZORPAY_KEY_ID") || "").trim();
    const keySecret = (env("RAZORPAY_KEY_SECRET") || "").trim();
    if (!keyId.startsWith("rzp_test_") || !keySecret) return null;
    return { mode: "test", keyId, keySecret };
  }
  return null;
}
