// Vercel Node serverless adapter for the TanStack Start SSR handler.
// Bridges Node IncomingMessage/ServerResponse to the Web fetch handler
// exported by dist/server/server.js.
import handler from "../dist/server/server.js";

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  }
  return Buffer.concat(chunks);
}

export default async function (req, res) {
  try {
    const host = req.headers["x-forwarded-host"] || req.headers.host || "localhost";
    const proto = req.headers["x-forwarded-proto"] || "https";
    const url = `${proto}://${host}${req.url}`;

    const init = {
      method: req.method,
      headers: req.headers,
    };
    if (req.method && req.method !== "GET" && req.method !== "HEAD") {
      init.body = await readBody(req);
      init.duplex = "half";
    }
    const request = new Request(url, init);

    const response = await handler.fetch(request, process.env, {});

    res.statusCode = response.status;
    response.headers.forEach((value, key) => {
      res.setHeader(key, value);
    });
    if (response.body) {
      const buf = Buffer.from(await response.arrayBuffer());
      res.end(buf);
    } else {
      res.end();
    }
  } catch (error) {
    console.error("SSR adapter error:", error);
    res.statusCode = 500;
    res.setHeader("content-type", "text/html; charset=utf-8");
    res.end("<h1>500</h1><p>Server error</p>");
  }
}
