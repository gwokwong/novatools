import { isAbsolute, join } from "node:path";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";

for (const file of [".env.production.local", ".env.local", ".env.production", ".env"]) {
  try { process.loadEnvFile(file); } catch (error) { if (error.code !== "ENOENT") throw error; }
}
let failures = 0;
function check(valid, message) {
  console.log(`${valid ? "PASS" : "FAIL"} ${message}`);
  if (!valid) failures += 1;
}
let site;
try { site = new URL(process.env.NEXT_PUBLIC_SITE_URL || ""); } catch { /* reported below */ }
check(site?.protocol === "https:" && site.pathname === "/" && !site.search && !site.hash && !site.username && !site.password && !/localhost|your-domain|\.example$|\.invalid$/.test(site.hostname), "NEXT_PUBLIC_SITE_URL is the public HTTPS site origin");
const secret = process.env.AUTH_SECRET || "";
check(secret.length >= 32 && !/change-me|dev-only|audit-local|test-secret/i.test(secret), "AUTH_SECRET is set to a production secret (value hidden)");
const email = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "";
check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && !/example|your-domain|localhost/i.test(email), "A real support email is configured");
check(Boolean(process.env.DATA_DIR) && isAbsolute(process.env.DATA_DIR), "DATA_DIR is an absolute persistent path");
let dataWritable = false;
let probe;
try {
  if (process.env.DATA_DIR && isAbsolute(process.env.DATA_DIR)) {
    mkdirSync(process.env.DATA_DIR, { recursive: true });
    probe = mkdtempSync(join(process.env.DATA_DIR, ".write-check-"));
    writeFileSync(join(probe, "probe"), "ok");
    dataWritable = true;
  }
} catch { /* report without exposing filesystem details */ }
finally { if (probe) rmSync(probe, { recursive: true, force: true }); }
check(dataWritable, "DATA_DIR is writable by the application user");
check(["true", "false"].includes(process.env.CREEM_TEST_MODE || "true"), "CREEM_TEST_MODE is exactly true or false");
const driver = process.env.DB_DRIVER || "sqlite";
check(["sqlite", "mysql"].includes(driver), "DB_DRIVER is sqlite or mysql");
if (driver === "mysql") {
  const host = process.env.MYSQL_HOST || "";
  check(Boolean(host) && !/replace-with|[\s/]/.test(host), "MYSQL_HOST is configured (address hidden)");
  const port = Number(process.env.MYSQL_PORT || "3306");
  check(Number.isInteger(port) && port > 0 && port <= 65535, "MYSQL_PORT is valid");
  check(Boolean(process.env.MYSQL_DATABASE) && Boolean(process.env.MYSQL_USER), "MySQL database and application account are configured");
  check(Boolean(process.env.MYSQL_PASSWORD) && !/replace-with/.test(process.env.MYSQL_PASSWORD), "MySQL password is configured (value hidden)");
  check(["true", "false"].includes(process.env.MYSQL_TLS || "true"), "MYSQL_TLS is true or false");
  if (process.env.MYSQL_TLS_CA) {
    check(process.env.MYSQL_TLS !== "false" && isAbsolute(process.env.MYSQL_TLS_CA) && existsSync(process.env.MYSQL_TLS_CA), "MySQL CA file is mounted and TLS is enabled");
  }
}
if (process.argv.includes("--startup")) {
  console.log("INFO Startup configuration only; actual database connectivity is checked when the API starts.");
  console.log("INFO Unconfigured AI tools return 503 without charging; checkout remains disabled until payment credentials are set.");
  console.log("INFO New registrations are disabled until RESEND_API_KEY and a valid EMAIL_FROM are configured; existing accounts can still sign in.");
  process.exit(failures ? 1 : 0);
}
check(Boolean(process.env.RESEND_API_KEY), "Verification email credentials are configured (delivery still needs a real test)");
const sender = process.env.EMAIL_FROM || "";
const senderAddress = sender.includes("<") ? sender.match(/^[^<>\r\n]+<([^<>\r\n]+)>$/)?.[1] : sender;
check(/^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(senderAddress || ""), "EMAIL_FROM has a valid sender format (verify its domain in Resend)");
check(Boolean(process.env.OPENAI_API_KEY), "Text/vision provider credentials are configured (quality still needs a real test)");
check(Boolean(process.env.REPLICATE_API_TOKEN), "Image provider credentials are configured (quality still needs a real test)");
const paymentKeys = ["CREEM_API_KEY", "CREEM_WEBHOOK_SECRET", "CREEM_PRODUCT_STARTER", "CREEM_PRODUCT_PRO", "CREEM_PRODUCT_BUSINESS"];
check(paymentKeys.every((key) => Boolean(process.env[key])), "All payment credentials and products are configured");
check(new Set(paymentKeys.slice(2).map((key) => process.env[key])).size === 3, "Credit packs use three distinct Creem products");
console.log("MANUAL: verify HTTPS, actual AI results, Creem test checkout/refund, legal details, image-policy eligibility, backups and restore.");
console.log("MANUAL: build and runtime must use the same NEXT_PUBLIC_* values and GO_API_URL. Do not reuse the test payment database for live payments.");
if (process.env.CREEM_TEST_MODE !== "false") console.log("INFO Creem is in test mode; complete payment acceptance before switching to live.");
process.exitCode = failures ? 1 : 0;
