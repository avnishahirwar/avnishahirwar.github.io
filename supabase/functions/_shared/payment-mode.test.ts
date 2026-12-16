import { resolvePaymentMode } from "./payment-mode.ts";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
function envFrom(values: Record<string, string>) {
  return (name: string) => values[name];
}

Deno.test("an unset PAYMENTS_MODE stays on test mode", () => {
  const mode = resolvePaymentMode(envFrom({ RAZORPAY_KEY_ID: "rzp_test_abc", RAZORPAY_KEY_SECRET: "s" }));
  assert(mode?.mode === "test", "the default must be test mode");
});

Deno.test("test mode fails closed without a test key id", () => {
  assert(resolvePaymentMode(envFrom({ RAZORPAY_KEY_SECRET: "s" })) === null,
    "a secret without a key id must be refused");
  assert(resolvePaymentMode(envFrom({ RAZORPAY_KEY_ID: "rzp_live_abc", RAZORPAY_KEY_SECRET: "s" })) === null,
    "a live key id must never be accepted as a test configuration");
});

Deno.test("live mode refuses a test key, a missing secret, or a bad prefix", () => {
  assert(resolvePaymentMode(envFrom({
    PAYMENTS_MODE: "live", RAZORPAY_LIVE_KEY_ID: "rzp_test_abc", RAZORPAY_LIVE_KEY_SECRET: "s"
  })) === null, "a test key must never enable live payments");

  assert(resolvePaymentMode(envFrom({ PAYMENTS_MODE: "live", RAZORPAY_LIVE_KEY_ID: "rzp_live_abc" })) === null,
    "live mode without a secret must be refused");

  assert(resolvePaymentMode(envFrom({
    PAYMENTS_MODE: "live", RAZORPAY_LIVE_KEY_ID: "abc", RAZORPAY_LIVE_KEY_SECRET: "s"
  })) === null, "a key without the rzp_live_ prefix must be refused");
});

Deno.test("live mode resolves when both live values are present", () => {
  const mode = resolvePaymentMode(envFrom({
    PAYMENTS_MODE: "live", RAZORPAY_LIVE_KEY_ID: "rzp_live_abc", RAZORPAY_LIVE_KEY_SECRET: "s"
  }));
  assert(mode?.mode === "live" && mode.keyId === "rzp_live_abc", "live values must resolve");
});

Deno.test("an unknown PAYMENTS_MODE is refused instead of guessed", () => {
  assert(resolvePaymentMode(envFrom({
    PAYMENTS_MODE: "production", RAZORPAY_KEY_ID: "rzp_test_abc", RAZORPAY_KEY_SECRET: "s"
  })) === null, "only the explicit live and test modes are accepted");
});

Deno.test("surrounding whitespace does not change the mode", () => {
  const mode = resolvePaymentMode(envFrom({
    PAYMENTS_MODE: " LIVE ", RAZORPAY_LIVE_KEY_ID: " rzp_live_abc ", RAZORPAY_LIVE_KEY_SECRET: " s "
  }));
  assert(mode?.mode === "live" && mode.keyId === "rzp_live_abc", "values must be trimmed before checks");
});
