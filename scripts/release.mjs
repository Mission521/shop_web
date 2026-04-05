import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const mode = process.argv[2] || "patch";
const packageFiles = [
  path.join(root, "package.json"),
  path.join(root, "apps/web/package.json"),
  path.join(root, "apps/api/package.json")
];
const changelogFile = path.join(root, "docs/CHANGELOG.md");

const bump = (version, bumpMode) => {
  const [major, minor, patch] = version.split(".").map(Number);
  if (bumpMode === "minor") {
    return `${major}.${minor + 1}.0`;
  }
  if (bumpMode === "none") {
    return version;
  }
  return `${major}.${minor}.${patch + 1}`;
};

const date = new Date().toISOString().slice(0, 10);
const rootPackage = JSON.parse(fs.readFileSync(packageFiles[0], "utf8"));
const nextVersion = bump(rootPackage.version, mode);

for (const file of packageFiles) {
  const content = JSON.parse(fs.readFileSync(file, "utf8"));
  content.version = nextVersion;
  fs.writeFileSync(file, `${JSON.stringify(content, null, 2)}\n`);
}

const logEntry = [
  `## v${nextVersion} - ${date}`,
  "",
  `- 发布模式：${mode}`,
  "- 自动生成发布记录。",
  ""
].join("\n");

const changelog = fs.existsSync(changelogFile)
  ? fs.readFileSync(changelogFile, "utf8")
  : "# 变更记录\n\n";

const updated = changelog.replace(
  "# 变更记录\n\n",
  `# 变更记录\n\n${logEntry}`
);

fs.writeFileSync(changelogFile, updated);
console.log(`Version updated to v${nextVersion}`);
