// node tools/check.mjs : before every push. Are all files in the offline copy, is the version new everywhere, is anything personal in here?
import {readFileSync, readdirSync, statSync, existsSync} from "node:fs";
import {join, relative} from "node:path";
import {execSync} from "node:child_process";
const root = new URL("..", import.meta.url).pathname, read = f => readFileSync(join(root, f), "utf8"), bad = [];
const walk = d => readdirSync(d).flatMap(f => f === ".git" || f === "node_modules" ? [] : statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [relative(root, join(d, f))]);
const files = walk(root), sw = read("sw.js"), listed = [...sw.matchAll(/"\.\/([^"]+)"/g)].map(m => m[1]).filter(f => f !== "index.html" || true);
for (const f of new Set(listed)) if (!existsSync(join(root, f))) bad.push(f + " is in sw.js but not here");
const needed = files.filter(f => !/^(tests|tools)\/|\.md$|^\.nojekyll$|LICENSE|^sw\.js$/.test(f));
for (const f of needed) if (!listed.includes(f)) bad.push(f + " is missing in FILES in sw.js, so it won't work without internet");
const used = [...read("index.html").matchAll(/(?:src|href)="([^"#:]+)"/g)].map(m => m[1]);
for (const f of used) if (!existsSync(join(root, f))) bad.push("index.html wants " + f);
const v1 = /VERSION = "bkt-([^"]+)"/.exec(sw)?.[1], v2 = /VERSION = "([^"]+)"/.exec(read("app.js"))?.[1];
if (v1 !== v2) bad.push("VERSION is " + v1 + " in sw.js and " + v2 + " in app.js");
try {
  const old = execSync("git show origin/main:sw.js", {cwd: root, stdio: ["ignore", "pipe", "ignore"]}).toString(), was = /VERSION = "bkt-([^"]+)"/.exec(old)?.[1];
  const changed = execSync("git diff --name-only origin/main", {cwd: root}).toString().split("\n").filter(f => needed.includes(f));
  if (was === v1 && changed.length) bad.push("these files changed, but VERSION is still " + v1 + ": " + changed.join(", "));
} catch (e) {}
/* the obvious slips. One word per line in ../private-words.txt (outside of the repository) is looked for as well */
const words = existsSync(join(root, "../private-words.txt")) ? readFileSync(join(root, "../private-words.txt"), "utf8").split("\n").map(w => w.trim()).filter(Boolean) : [];
for (const f of files.filter(f => /\.(js|mjs|md|html|css|webmanifest|json|svg)$/.test(f))) {
  const t = read(f);
  for (const m of t.matchAll(/[\w.+-]+@[\w-]+\.[a-z]{2,}|claude\.ai\/(?:chat|artifact)\/\S+|\b(?:\+49|0049|01[5-7]\d)[\d /-]{7,}/gi)) bad.push(f + " has " + m[0]);
  for (const w of words) if (new RegExp("(?<![A-Za-zÄÖÜäöüß])" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?![A-Za-zÄÖÜäöüß])", "i").test(t)) bad.push(f + " has the private word \"" + w + "\"");
}
console.log(bad.length ? bad.join("\n") : "fine: " + needed.length + " files, version " + v1); process.exit(bad.length ? 1 : 0);
