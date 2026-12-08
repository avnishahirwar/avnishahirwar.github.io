const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const source = fs.readFileSync(
  "netlify/edge-functions/redirect-preview-hosts.js",
  "utf8"
)
  .replace("export default async function redirectPreviewHosts", "async function redirectPreviewHosts")
  .replace("export const config =", "const config =");

const context = { URL, Response };
context.globalThis = context;
vm.runInNewContext(
  source + "\nglobalThis.redirectPreviewHosts = redirectPreviewHosts; globalThis.edgeConfig = config;",
  context
);

test("redirects Netlify deploy-preview host and preserves path and query", async () => {
  const response = await context.redirectPreviewHosts({
    url: "https://deploy-preview-123--avnishahirwar.netlify.app/calculators/emi?amount=5000&term=12"
  });

  assert.equal(response.status, 301);
  assert.equal(
    response.headers.get("location"),
    "https://friendlycalculator.in/calculators/emi?amount=5000&term=12"
  );
});

test("redirects Netlify branch-deploy host", async () => {
  const response = await context.redirectPreviewHosts({
    url: "https://feature-branch--avnishahirwar.netlify.app/tools?x=1"
  });

  assert.equal(response.status, 301);
  assert.equal(
    response.headers.get("location"),
    "https://friendlycalculator.in/tools?x=1"
  );
});

test("does not redirect the bare Netlify site hostname or unrelated hosts", async () => {
  assert.equal(
    await context.redirectPreviewHosts({ url: "https://avnishahirwar.netlify.app/" }),
    undefined
  );
  assert.equal(
    await context.redirectPreviewHosts({ url: "https://other-site.netlify.app/" }),
    undefined
  );
});

test("edge route is host-scoped to this site's preview host patterns", () => {
  const hostPattern = new RegExp(context.edgeConfig.header.host);
  assert.equal(hostPattern.test("deploy-preview-123--avnishahirwar.netlify.app"), true);
  assert.equal(hostPattern.test("feature-branch--avnishahirwar.netlify.app"), true);
  assert.equal(hostPattern.test("avnishahirwar.netlify.app"), false);
  assert.equal(hostPattern.test("other-site.netlify.app"), false);
});
