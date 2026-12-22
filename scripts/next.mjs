// Запуск Next.js с запасным компилятором.
// Smart App Control в Windows блокирует неподписанный нативный SWC. В этом случае
// берём официальную WASM-сборку: Turbopack с ней не работает, поэтому включаем webpack.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { connect } from "node:net";
import { uptime } from "node:os";
import { dirname } from "node:path";

const require = createRequire(import.meta.url);
const command = process.argv[2];

function isNativeSwcBlocked() {
  if (process.platform !== "win32") return false;
  try {
    require(`@next/swc-win32-${process.arch}-msvc`);
    return false;
  } catch {
    return true;
  }
}

/**
 * Два dev-сервера или смена сборщика портят общую папку .next/dev, и появляется ошибка
 * «Cannot find module './vendor-chunks/...'». Не даём запустить второй сервер, а после
 * смены сборщика начинаем с чистой папки.
 */
function prepareDev(bundler) {
  const lockFile = "node_modules/.cache/dev-server.json";
  let last = null;
  try {
    last = JSON.parse(readFileSync(lockFile, "utf8"));
  } catch {
    // Первый запуск
  }
  if (last?.pid && last.startedAt > Date.now() - uptime() * 1000 && isAlive(last.pid)) {
    console.error(`Сайт уже запущен (процесс ${last.pid}). Закройте тот терминал или остановите его: taskkill /PID ${last.pid} /T /F`);
    process.exit(1);
  }
  if (last?.bundler !== bundler) {
    try {
      rmSync(".next/dev", { recursive: true, force: true, maxRetries: 3 });
    } catch {
      console.error("Папка .next/dev занята другим сервером этого проекта. Закройте все терминалы с npm run dev и запустите снова.");
      process.exit(1);
    }
  }
  mkdirSync(dirname(lockFile), { recursive: true });
  writeFileSync(lockFile, JSON.stringify({ pid: process.pid, startedAt: Date.now(), bundler }));
}

function isAlive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

/**
 * Вход через Google разрешён только для http://localhost:3000, а Next при занятом порте молча берёт следующий.
 * Другой порт можно выбрать явно: npm run dev -- -p 3001
 */
async function pinPort3000() {
  if (process.env.PORT || process.argv.some((arg) => /^(-p|--port)/.test(arg))) return;
  const isBusy = await new Promise((resolve) => {
    const socket = connect(3000, "localhost", () => resolve(true)).on("error", () => resolve(false));
    socket.on("connect", () => socket.destroy());
  });
  if (isBusy) {
    console.error("Порт 3000 занят другой программой, чаще всего это другой проект. Закройте её терминал и запустите снова.");
    console.error("Запустить на другом порту: npm run dev -- -p 3001 (вход через Google там работать не будет).");
    process.exit(1);
  }
  process.argv.push("-p", "3000");
}

if (command === "dev") await pinPort3000();
const isBlocked = isNativeSwcBlocked();
if (command === "dev") prepareDev(isBlocked ? "webpack" : "turbopack");

if (isBlocked) {
  console.log("Нативный SWC недоступен, используется WASM-компилятор и webpack.");
  // Переменная внутренняя, но обычный поиск пакета в Next 16.5.3 строит неверный путь.
  process.env.NEXT_TEST_WASM_DIR = dirname(require.resolve("@next/swc-wasm-nodejs/package.json"));
  if (command === "dev" || command === "build") process.argv.push("--webpack");
}

require("next/dist/bin/next");
