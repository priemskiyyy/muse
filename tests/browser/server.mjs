import { createServer as createHttpServer } from "node:http";
import { fileURLToPath, URL } from "node:url";
import { getRequestListener } from "@hono/node-server";
import { createServer } from "vite";

const root = fileURLToPath(new URL(".", import.meta.url));

const vite = await createServer({
  root,
  configFile: false,
  appType: "custom",
  // Nothing is edited while the tests run, and a reload would end one in the middle.
  server: { middlewareMode: true, hmr: false, watch: null },
  resolve: { alias: { src: `${root}src` } },
});

const { app } = await vite.ssrLoadModule("/src/server.tsx");

const PAGE = `<!doctype html>
<html lang="en">
  <head><title>Muse</title><link rel="icon" href="data:," /></head>
  <body>
    <div id="root">app</div>
    <script type="module" src="/src/client.tsx"></script>
  </body>
</html>`;

// Renders on the server for real, so that the page in the browser has something to match.
const answer = async (request, response) => {
  const { render } = await vite.ssrLoadModule("/src/render.tsx");
  const page = await vite.transformIndexHtml(request.url, PAGE);

  response.setHeader("content-type", "text/html");
  response.end(page.replace("app</div>", () => `${render()}</div>`));
};

const listen = getRequestListener(app.fetch);

createHttpServer((request, response) => {
  if (/^\/(?:muse|models|devtools)\//.test(request.url)) {
    return listen(request, response);
  }

  return vite.middlewares(request, response, () => {
    answer(request, response).catch((error) => {
      response.statusCode = 500;
      response.end(String(error));
    });
  });
}).listen(4174, "127.0.0.1");
