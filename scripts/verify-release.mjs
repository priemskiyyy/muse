import assert from "node:assert/strict";
import { appendFileSync, existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { packages, workspace } from "./packages.mjs";

// What a release needs besides green checks. Without RELEASE_TAG it checks every package, and an entry in the changelog may still say Unreleased.

const {
  RELEASE_TAG: tag,
  RELEASE_PRERELEASE: prerelease,
  GITHUB_OUTPUT: output,
} = process.env;

const REPOSITORY = "https://github.com/priemskiyyy/muse";
const VERSION = /^\d+\.\d+\.\d+(?:-[\w.-]+)?$/;

const headings = readFileSync(path.join(workspace, "CHANGELOG.md"), "utf8")
  .split("\n")
  .filter((line) => line.startsWith("## "));

const versions = new Set(packages.map(({ manifest }) => manifest.version));

assert.equal(
  versions.size,
  1,
  `All packages have one version, and these are ${[...versions].join(", ")}`,
);

const [version] = versions;
const [major, minor] = version.split(".");
// npm leaves a beta out of a range that begins with the finished version.
const oldest = version.includes("-") ? version : `${major}.${minor}.0`;
const range = `>=${oldest} <${major}.${Number(minor) + 1}`;

const listSkills = (directory) => {
  const skills = path.join(workspace, directory, "skills");

  if (!existsSync(skills)) {
    return [];
  }

  return readdirSync(skills).map((name) => path.join(skills, name, "SKILL.md"));
};

const verify = ({ directory, manifest }) => {
  const { name, peerDependencies = {} } = manifest;

  assert.match(version, VERSION, `${name} has the version ${version}`);
  assert.equal(manifest.license, "MIT", `${name} has another license`);
  assert.equal(manifest.repository.url, `git+${REPOSITORY}.git`);
  assert.equal(manifest.repository.directory, directory);
  assert.equal(manifest.bugs.url, `${REPOSITORY}/issues`);
  assert.equal(manifest.publishConfig.access, "public");

  for (const [peer, wanted] of Object.entries(peerDependencies)) {
    assert(
      !peer.startsWith("@priemskiyyy/muse") || wanted === range,
      `${name} wants ${peer} ${wanted}, and this release is ${range}`,
    );
  }

  for (const skill of listSkills(directory)) {
    const text = readFileSync(skill, "utf8");

    assert(
      text.includes(`library_version: "${version}"`),
      `${skill} is for another version than ${version}`,
    );

    // What the skill was written from. When one of them is gone, somebody has to read the skill again.
    for (const [, page, source] of text.matchAll(
      /^ {2}- (?:priemskiyyy\/muse:(\S+)|(src\/\S+))$/gm,
    )) {
      const file = page ?? path.join(directory, source);

      assert(existsSync(path.join(workspace, file)), `${skill}: no ${file}`);
    }
  }

  const heading = headings.find((line) =>
    line.startsWith(`## ${name} ${version} - `),
  );

  assert(heading, `CHANGELOG.md has no "## ${name} ${version} - " and a date`);

  return heading;
};

const entries = new Map(
  packages.map((item) => [
    `${path.posix.basename(item.manifest.name)}-v${version}`,
    { name: item.manifest.name, heading: verify(item) },
  ]),
);

if (tag === undefined) {
  console.log(
    `${packages.length} packages are ready for ${version}, apart from the dates.`,
  );
  process.exit(0);
}

const release = entries.get(tag);

assert(release, `${tag} is none of ${[...entries.keys()].join(", ")}`);
assert.match(
  release.heading,
  / - \d{4}-\d{2}-\d{2}$/,
  `Write the date of the release: ${release.heading}`,
);
assert.equal(
  prerelease,
  `${version.includes("-")}`,
  `${version} and the prerelease box of the GitHub release do not agree`,
);

if (output !== undefined) {
  appendFileSync(output, `package=${release.name}\n`);
}

console.log(`${release.name} ${version} can be published.`);
