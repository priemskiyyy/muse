import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitepress";

const repository = "https://github.com/priemskiyyy/muse";
const site = "https://priemskiyyy.github.io/muse/";

const description =
  "One typed question to a model, with a checked answer, a second model and a limit for the money.";

const sidebar = [
  { text: "What Muse is", link: "/" },
  { text: "Getting started", link: "/getting-started" },
  { text: "Real models", link: "/models" },
  { text: "Answers", link: "/answers" },
  { text: "Money", link: "/money" },
  { text: "Money that lasts", link: "/purse" },
  { text: "Paid once", link: "/paid-once" },
  { text: "Where answers are kept", link: "/stores" },
  { text: "Streams", link: "/streams" },
  { text: "Open it to a page", link: "/web" },
  { text: "React", link: "/react" },
  { text: "Effect", link: "/effect" },
  { text: "Tools", link: "/tools" },
  { text: "Text of others", link: "/untrusted" },
  { text: "Texts that say the same", link: "/vectors" },
  { text: "Testing", link: "/testing" },
  { text: "Is it still good?", link: "/evals" },
  { text: "The command", link: "/cli" },
  { text: "Watch it", link: "/devtools" },
  { text: "In your own library", link: "/in-a-library" },
  { text: "Your own adapter", link: "/adapters" },
  { text: "What was checked", link: "/verification" },
];

/** The whole documentation as text, for coding agents. */
const writeForAgents = async (from: string, to: string) => {
  const pages = await Promise.all(
    sidebar.map(async ({ link, text }) => {
      const file = link === "/" ? "/index" : link;
      const source = await readFile(path.join(from, `${file}.md`), "utf8");
      const [, summary = ""] = source.match(/^description: "(.+)"$/m) ?? [];

      return { text, summary, source, url: `${site}${link.slice(1)}` };
    }),
  );

  const list = pages.map(
    ({ summary, text, url }) => `- [${text}](${url}): ${summary}`,
  );

  await writeFile(
    path.join(to, "llms.txt"),
    ["# Muse", `> ${description}`, "## Docs", list.join("\n"), ""].join("\n\n"),
  );
  await writeFile(
    path.join(to, "llms-full.txt"),
    pages.map(({ source, url }) => `<!-- ${url} -->\n${source}`).join("\n\n"),
  );
};

export default defineConfig({
  // The site is served from a GitHub Pages project path, locally as well as deployed.
  base: "/muse/",
  lang: "en-US",
  title: "Muse",
  description,
  head: [
    ["link", { rel: "icon", type: "image/svg+xml", href: "/muse/favicon.svg" }],
    ["meta", { name: "theme-color", content: "#3b0764" }],
    ["meta", { property: "og:type", content: "website" }],
    ["meta", { property: "og:site_name", content: "Muse" }],
  ],
  sitemap: { hostname: site },
  vite: {
    resolve: {
      alias: { src: fileURLToPath(new URL(".", import.meta.url)) },
    },
  },
  transformHead: ({ pageData }) => {
    const page = pageData.relativePath
      .replace(/\.md$/, "")
      .replace(/^index$/, "");

    const url = `${site}${page}`;

    return [
      ["link", { rel: "canonical", href: url }],
      ["meta", { property: "og:url", content: url }],
      ["meta", { property: "og:title", content: pageData.title }],
      ["meta", { property: "og:description", content: pageData.description }],
    ];
  },
  buildEnd: async ({ outDir, srcDir }) => {
    await writeFile(
      path.join(outDir, "robots.txt"),
      `User-agent: *\nAllow: /\nSitemap: ${site}sitemap.xml\n`,
    );
    await writeForAgents(srcDir, outDir);
  },
  cleanUrls: true,
  themeConfig: {
    logo: { src: "/favicon.svg", alt: "" },
    socialLinks: [{ icon: "github", link: repository }],
    editLink: { pattern: `${repository}/edit/main/docs/:path` },
    sidebar,
    search: { provider: "local" },
    outline: { level: [2, 3] },
    footer: { message: "Released under the MIT License." },
  },
});
