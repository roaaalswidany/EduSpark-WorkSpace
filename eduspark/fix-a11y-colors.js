const fs = require("fs");
const path = require("path");

function walk(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === ".next" || entry.name === ".git") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else if (entry.name.endsWith(".tsx")) files.push(full);
  }
  return files;
}

const files = walk(process.cwd());
let changed = 0;

// Plain string replacements (no regex — no escaping issues)
const replacements = [
  ["text-amber-600", "text-amber-700"],
  ["text-muted-foreground/70", "text-muted-foreground"],
  ["text-muted-foreground/60", "text-muted-foreground"],
  ["text-muted-foreground/50", "text-muted-foreground"],
];

for (const file of files) {
  let content = fs.readFileSync(file, "utf8");
  const original = content;
  for (const [from, to] of replacements) {
    content = content.split(from).join(to);
  }
  if (content !== original) {
    fs.writeFileSync(file, content, "utf8");
    changed++;
    console.log("  " + path.basename(file));
  }
}

console.log("");
console.log("Modified " + changed + " files");