const http = require("http");
const { spawn } = require("child_process");
const electron = require("electron");
const path = require("path");

const checks = [
  "http://localhost:5173/",
  "http://localhost:3001/api/health",
];

function waitFor(url, timeoutMs = 90000) {
  const started = Date.now();

  return new Promise((resolve, reject) => {
    const tick = () => {
      const req = http.get(url, (res) => {
        res.resume();
        if (res.statusCode && res.statusCode >= 200 && res.statusCode < 500) {
          resolve();
          return;
        }
        retry();
      });

      req.on("error", retry);
      req.setTimeout(2500, () => {
        req.destroy();
        retry();
      });
    };

    const retry = () => {
      if (Date.now() - started > timeoutMs) {
        reject(new Error(`Timed out waiting for ${url}`));
        return;
      }
      setTimeout(tick, 900);
    };

    tick();
  });
}

async function main() {
  await Promise.all(checks.map((url) => waitFor(url)));

  const mainPath = path.join(__dirname, "main.cjs");
  const child = spawn(electron, [mainPath], {
    cwd: path.resolve(__dirname, ".."),
    stdio: "inherit",
    windowsHide: false,
  });

  child.on("exit", (code) => {
    process.exit(code ?? 0);
  });
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
