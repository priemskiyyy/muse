import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { build } from "tsdown";
import ts from "typescript";
import { packages, workspace } from "./packages.mjs";
import { sizes } from "./sizes.mjs";

// Packs every package as npm would, installs it into an empty app, and lets the apps of `tests/consumer` use it. They are compiled on TypeScript 6 and 7 and run as they are. A file in `tests/consumer/slips` says in its first line which error it has to give.

const artifacts = path.join(workspace, ".artifacts");

const consumer = mkdtempSync(path.join(tmpdir(), "muse-consumer-"));
const apps = path.join(workspace, "tests/consumer");

const COMPILERS = [
  "node_modules/.bin/tsc",
  "tools/typescript-7/node_modules/.bin/tsc",
];

const FORBIDDEN = [ts.SyntaxKind.AnyKeyword, ts.SyntaxKind.ReadonlyKeyword];

const run = (command, args, cwd = consumer) => {
  try {
    return execFileSync(command, args, {
      cwd,
      encoding: "utf8",
      stdio: "pipe",
      timeout: 120_000,
    });
  } catch (error) {
    throw new Error(
      `${command} ${args.join(" ")} failed:\n${error.stdout}\n${error.stderr}`,
      { cause: error },
    );
  }
};

/** Puts a package that passed next to its checksum, where publish.yml finds it. */
const stage = ({ name }, tarball) => {
  const directory = path.join(artifacts, "release", name);
  const file = path.basename(tarball);
  const hash = createHash("sha256").update(readFileSync(tarball)).digest("hex");

  mkdirSync(directory, { recursive: true });
  copyFileSync(tarball, path.join(directory, file));
  writeFileSync(path.join(directory, "SHA256SUMS"), `${hash}  ${file}\n`);
};

const listEntries = ({ exports = {}, bin = {} }) =>
  [
    ...Object.values(exports).flatMap(({ types, import: source }) => [
      types,
      source,
    ]),
    ...Object.values(bin),
  ].map((file) => path.normalize(file));

const listPeers = ({ peerDependencies = {} }) => Object.keys(peerDependencies);

/** What an app downloads for this, in bytes, minified and with gzip. Peers do not count, because the app has them anyway. */
const measure = async (code) => {
  const entry = path.join(consumer, "measured.js");
  const peers = packages.flatMap(({ manifest }) => listPeers(manifest));

  writeFileSync(entry, code);

  const { bundles } = await build({
    config: false,
    cwd: consumer,
    entry: { measured: entry },
    platform: "neutral",
    minify: true,
    dts: false,
    write: false,
    clean: false,
    logLevel: "error",
    deps: {
      alwaysBundle: [/^@priemskiyyy\/muse/],
      neverBundle: peers
        .filter((peer) => !peer.startsWith("@priemskiyyy/muse"))
        .map((peer) => new RegExp(`^${peer}(?:/|$)`)),
    },
  });

  return gzipSync(
    bundles
      .flatMap(({ chunks }) => chunks.map((chunk) => chunk.code ?? ""))
      .join(""),
  ).byteLength;
};

const verifyDeclaration = (file) => {
  const source = ts.createSourceFile(
    file,
    readFileSync(file, "utf8"),
    ts.ScriptTarget.Latest,
  );

  const visit = (node) => {
    // `-readonly` takes one away.
    if (ts.isMappedTypeNode(node)) {
      assert(
        node.readonlyToken === undefined ||
          node.readonlyToken.kind === ts.SyntaxKind.MinusToken,
        `${file} adds readonly`,
      );
    }

    assert(
      !FORBIDDEN.includes(node.kind),
      `${file} exposes ${ts.SyntaxKind[node.kind]}`,
    );
    ts.forEachChild(node, visit);
  };

  visit(source);
};

/** With pnpm, because npm would publish `workspace:` as it is. */
const makeTarball = (root) => {
  const { filename, files } = JSON.parse(
    run("pnpm", ["pack", "--json", "--pack-destination", artifacts], root),
  );

  return { files, tarball: path.resolve(artifacts, filename) };
};

const pack = ({ directory, manifest }) => {
  const root = path.join(workspace, directory);

  run("pnpm", ["exec", "publint", "--strict", directory], workspace);

  const { files: packed, tarball } = makeTarball(root);

  const files = packed.map((file) => path.normalize(file.path));

  for (const required of ["README.md", "LICENSE", ...listEntries(manifest)]) {
    assert(files.includes(required), `${manifest.name} ships no ${required}`);
  }

  assert.equal(
    files.includes("dist/noon/LICENSE"),
    files.some((file) => /^dist\/noon\/.+\.js$/.test(file)),
    `${manifest.name} ships Noon without its license`,
  );

  assert.deepEqual(
    files.filter((file) =>
      /^src\/|\.(?:test|fixture|contracts)\.|\/contracts\//.test(file),
    ),
    [],
    `${manifest.name} ships files that nobody needs`,
  );

  for (const field of ["dependencies", "optionalDependencies"]) {
    assert.equal(manifest[field], undefined, `${manifest.name} has ${field}`);
  }

  assert(
    manifest.scripts?.["lint:typescript"] !== undefined,
    `${manifest.name} has no lint:typescript, so nobody checks its types`,
  );

  for (const file of readdirSync(path.join(root, "dist"), {
    recursive: true,
  })) {
    const source = path.join(root, "dist", file);

    if (!/\.(?:js|d\.ts)$/.test(file)) {
      continue;
    }

    assert(
      !/from\s+["']src\//.test(readFileSync(source, "utf8")),
      `${file} kept the src alias`,
    );

    if (file.endsWith(".d.ts")) {
      verifyDeclaration(source);
    }
  }

  return tarball;
};

/** An app has the peers itself. This one borrows them from the package that needs them. */
const lend = (names, from) => {
  for (const name of names) {
    const target = path.join(consumer, "node_modules", name);

    if (!existsSync(target)) {
      mkdirSync(path.dirname(target), { recursive: true });
      symlinkSync(path.join(from, "node_modules", name), target);
    }
  }
};

/** A slip begins with the code of its error and what is wrong with it. Two compilers may find two codes for one mistake. */
const refuseSlip = (slip, compiler) => {
  const [, code, about] = readFileSync(
    path.join(consumer, "slips", slip),
    "utf8",
  ).match(/^\/\/ (TS[\d|TS]+) (.+)/);

  writeFileSync(
    path.join(consumer, "tsconfig.slip.json"),
    JSON.stringify({
      extends: "./tsconfig.json",
      compilerOptions: { rootDir: "." },
      include: [`slips/${slip}`],
      exclude: [],
    }),
  );
  assert.throws(
    () => run(path.join(workspace, compiler), ["-p", "tsconfig.slip.json"]),
    new RegExp(String.raw`slips/${slip}\(\d+,\d+\): error (?:${code}):`),
    `${slip} compiles on ${compiler}, but ${about}`,
  );
};

/** Compiles the apps with every declaration that they reach. The ones of an SDK may be wrong for these settings, and only its authors can change that. */
const compileApps = (compiler) => {
  const { status, stdout } = spawnSync(
    path.join(workspace, compiler),
    ["-p", "."],
    {
      cwd: consumer,
      encoding: "utf8",
      timeout: 240_000,
      maxBuffer: 64_000_000,
    },
  );

  const errors = stdout
    .split("\n")
    .filter((line) => /^\S.*: error TS/.test(line));

  assert(status === 0 || errors.length > 0, `${compiler} did not run`);

  const own = errors.filter((line) => {
    const [, foreign] = line.match(/node_modules\/(?:\.pnpm\/)?([^(]+)/) ?? [];

    return foreign === undefined || foreign.startsWith("@priemskiyyy");
  });

  assert.deepEqual(own, [], `The apps do not compile on ${compiler}`);
};

const compile = () => {
  const slips = readdirSync(path.join(consumer, "slips"));

  for (const compiler of COMPILERS) {
    compileApps(compiler);
    slips.forEach((slip) => refuseSlip(slip, compiler));

    const declarations = readdirSync(path.join(consumer, "out")).filter(
      (file) => file.endsWith(".d.ts"),
    );

    for (const file of declarations) {
      // What a library publishes must not name a file inside of Muse.
      assert.doesNotMatch(
        readFileSync(path.join(consumer, "out", file), "utf8"),
        /muse[\w-]*\/dist/,
        file,
      );
    }
  }

  return slips.length;
};

try {
  mkdirSync(artifacts, { recursive: true });
  rmSync(path.join(artifacts, "release"), { recursive: true, force: true });

  const tarballs = packages.map(pack);

  writeFileSync(
    path.join(consumer, "package.json"),
    JSON.stringify({ name: "consumer", private: true, type: "module" }),
  );
  run("npm", [
    "install",
    "--offline",
    "--legacy-peer-deps",
    "--no-audit",
    "--no-fund",
    ...tarballs,
  ]);
  lend(["zod", "@types/node"], workspace);
  lend(["miniflare"], path.join(workspace, "packages/d1"));

  for (const { directory, manifest } of packages) {
    // React has no types of its own.
    const types = Object.keys(manifest.devDependencies ?? {}).filter((name) =>
      name.startsWith("@types/"),
    );

    lend([...listPeers(manifest), ...types], path.join(workspace, directory));
  }

  cpSync(apps, consumer, { recursive: true });
  writeFileSync(
    path.join(consumer, "tsconfig.json"),
    JSON.stringify({
      compilerOptions: {
        strict: true,
        exactOptionalPropertyTypes: true,
        skipLibCheck: false,
        declaration: true,
        emitDeclarationOnly: true,
        outDir: "out",
        target: "es2022",
        module: "nodenext",
        lib: ["es2022", "dom", "dom.iterable"],
        jsx: "react-jsx",
        types: ["node"],
        allowImportingTsExtensions: true,
      },
      include: ["*.ts", "*.tsx"],
    }),
  );

  const slips = compile();

  // As they are, because Node takes the types away itself.
  const programs = readdirSync(apps).filter((file) => file.endsWith(".ts"));

  for (const program of programs) {
    run("node", ["--disable-warning=ExperimentalWarning", program]);
  }

  // As somebody types it, with the file that npm made for it.
  const muse = path.join(consumer, "node_modules/.bin/muse");

  assert.match(run(muse, ["--help"]), /^muse ask fact --topic space /);
  assert.match(
    run(muse, ["ask", "fact", "--topic", "space", "--most", "1"]),
    /"title": "Moon"[^]*done, for \$0\.0003/,
  );
  assert.match(
    run(muse, ["record", "--most", "1"]),
    /muse\.tape\.json has 2\./,
  );
  assert.match(run(muse, ["eval", "--tape"]), /^fact: 1 good, from the tape\./);
  assert.match(run(muse, ["attack"]), /nothing throws/);
  assert.match(run(muse, ["cost"]), /^\$0\.00 in 7d\./);

  const measured = [];

  for (const [name, { code, limit }] of Object.entries(sizes)) {
    const size = await measure(code);

    assert(size <= limit, `${name} has ${size} bytes, and ${limit} are enough`);
    measured.push(`${name} ${(size / 1000).toFixed(2)} KB`);
  }

  for (const [index, { manifest }] of packages.entries()) {
    stage(manifest, tarballs[index]);
  }

  console.log(
    `${packages.length} packages: packed, installed, compiled on TypeScript 6 and 7 with ${slips} slips, and used by ${programs.length} apps. ${measured.join(", ")}`,
  );
} finally {
  rmSync(consumer, { recursive: true, force: true });
}
