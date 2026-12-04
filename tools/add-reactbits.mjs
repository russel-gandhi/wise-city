// Copies React Bits components (TypeScript + plain CSS flavour) into src/components/reactbits/<Name>/.
// Usage: node tools/add-reactbits.mjs Balatro CountUp ...
// React Bits is MIT + Commons Clause: fine to use in this site, not to redistribute the components on their own.
import { mkdir, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";

const names = process.argv.slice(2);
if (names.length === 0) {
  console.error("Usage: node tools/add-reactbits.mjs <ComponentName> [...]");
  process.exit(1);
}

const NOTICE =
  "React Bits (https://reactbits.dev) by David Haz. MIT + Commons Clause, see https://github.com/DavidHDev/react-bits/blob/main/LICENSE.md";

for (const name of names) {
  if (!/^[A-Za-z0-9]+$/.test(name)) throw new Error(`Bad component name: ${name}`);
  const res = await fetch(`https://reactbits.dev/r/${name}-TS-CSS.json`);
  if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`);
  const entry = await res.json();
  const dir = join("src", "components", "reactbits", name);
  await mkdir(dir, { recursive: true });
  for (const file of entry.files ?? []) {
    const fileName = basename(file.path);
    const header = fileName.endsWith(".css") ? `/* ${NOTICE} */\n` : `// ${NOTICE}\n`;
    await writeFile(join(dir, fileName), header + file.content);
  }
  console.log(`${name}: ${(entry.files ?? []).map((f) => basename(f.path)).join(", ")}; deps: ${(entry.dependencies ?? []).join(", ") || "none"}`);
}
