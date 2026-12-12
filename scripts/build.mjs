import { execSync } from "node:child_process";
import { cpSync } from "node:fs";

const BUILD_COMMANDS = [
    `npm exec -- vite build`,
    `npm exec -- tsc -p tsconfig.build.json`
];

for (const command of BUILD_COMMANDS) {
    execSync(command, { stdio: "inherit" });
}

cpSync("src/types", "dist/types", {
    recursive: true,
    filter: (src) => !src.endsWith(".ts") || src.endsWith(".d.ts")
});
