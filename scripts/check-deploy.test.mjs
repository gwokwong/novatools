import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const script = fileURLToPath(new URL("./check-deploy.mjs", import.meta.url));

function run(t, overrides = {}) {
  const dir = mkdtempSync(join(tmpdir(), "yanceva-deploy-check-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const result = spawnSync(process.execPath, [script, "--startup"], {
    cwd: dir,
    env: {
      NEXT_PUBLIC_SITE_URL: "https://yanceva.com",
      NEXT_PUBLIC_SUPPORT_EMAIL: "support@yanceva.com",
      AUTH_SECRET: "c8b043fa74124eb9910814d7ad9a3b51",
      DB_DRIVER: "sqlite",
      DATA_DIR: join(dir, "data"),
      ...overrides,
    },
    encoding: "utf8",
  });
  return { ...result, dir };
}

test("startup permits missing optional providers and cleans up its write probe", (t) => {
  const result = run(t);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.deepEqual(readdirSync(join(result.dir, "data")), []);
});

test("startup rejects a data path that cannot store files", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "yanceva-deploy-file-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, "file");
  writeFileSync(path, "existing file");
  const result = run(t, { DATA_DIR: path });
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stdout, /FAIL DATA_DIR is writable/);
});

test("startup rejects misspelled payment modes instead of selecting live", (t) => {
  const result = run(t, { CREEM_TEST_MODE: "TRUE" });
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stdout, /FAIL CREEM_TEST_MODE/);
});
