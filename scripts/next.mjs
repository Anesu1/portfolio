// Runs Next from the folder's real path. VS Code opens terminals in "c:\..." while pnpm links to
// "C:\...", and webpack then bundles Next's router twice ("expected layout router to be mounted").
import { spawn } from "node:child_process";
import { realpathSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const real = realpathSync.native(process.cwd());
const cwd = real[0].toUpperCase() + real.slice(1);
const bin = createRequire(path.join(cwd, "package.json")).resolve("next/dist/bin/next");
const child = spawn(process.execPath, [bin, ...process.argv.slice(2)], { cwd, stdio: "inherit" });
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => child.kill(signal));
child.on("exit", (code) => process.exit(code ?? 1));
