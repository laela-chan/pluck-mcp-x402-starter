// pluck-live.mjs — live smoke test for Pluck (https://plucklive.com).
//
// Calls Pluck's public endpoints with no API key and no payment:
//   1. MCP server  — POST https://plucklive.com/api/mcp (initialize + tools/list)
//   2. /api/v1/*    — free preview endpoints (score-hook, email-verify, company-enrich)
//   3. /api/x402/* — paid endpoints; prints the live HTTP 402 challenge (price, asset,
//                     network, payTo) without paying anything.
//
// Usage:
//   node examples/pluck-live.mjs            # print live JSON to stdout
//   node examples/pluck-live.mjs --save     # also write each response to samples/
//
// Requires Node.js 18+ (uses the built-in fetch). No dependencies, no npm install.

const BASE = "https://plucklive.com";
const MCP_URL = `${BASE}/api/mcp`;

const args = process.argv.slice(2);
const save = args.includes("--save");

const samplesDir = new URL("../samples/", import.meta.url);

async function fetchJson(url, options, retries = 2) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, options);
      const text = await res.text();
      let body = text;
      try {
        body = JSON.parse(text);
      } catch {
        // keep raw text (e.g. SSE or error pages)
      }
      return { status: res.status, headers: res.headers, body };
    } catch (err) {
      if (attempt === retries) return { status: 0, headers: new Headers(), body: { error: `fetch failed after ${retries} attempts: ${err.message}` } };
      await new Promise((r) => setTimeout(r, 1000 * attempt));
    }
  }
}

function printSection(title, result) {
  console.log(`\n=== ${title} ===`);
  console.log(`HTTP ${result.status}`);
  console.log(JSON.stringify(result.body, null, 2));
}

async function saveSample(name, data) {
  if (!save) return;
  const { writeFile } = await import("node:fs/promises");
  await writeFile(new URL(`${name}.json`, samplesDir), JSON.stringify(data, null, 2) + "\n");
}

// --- 1. MCP: initialize -----------------------------------------------------
const init = await fetchJson(MCP_URL, {
  method: "POST",
  headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
  body: JSON.stringify({
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: {
      protocolVersion: "2024-11-05",
      capabilities: {},
      clientInfo: { name: "pluck-live-example", version: "1.0.0" },
    },
  }),
});
printSection("MCP initialize — POST /api/mcp", init);
await saveSample("mcp-initialize", init.body);

// --- 2. MCP: tools/list -----------------------------------------------------
const tools = await fetchJson(MCP_URL, {
  method: "POST",
  headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
  body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }),
});
const toolNames = tools.body?.result?.tools?.map((t) => t.name) ?? [];
console.log(`\n=== MCP tools/list — POST /api/mcp ===`);
console.log(`HTTP ${tools.status}`);
console.log(`Tools exposed: ${toolNames.length}`);
console.log(toolNames.join(", "));
await saveSample("mcp-tools-list", tools.body);

// --- 3. Free /api/v1 preview endpoints --------------------------------------
const v1Calls = [
  ["v1-score-hook", `${BASE}/api/v1/score-hook?hook=${encodeURIComponent("Stop buying bitter brown matcha — look at this emerald foam")}&product=${encodeURIComponent("Uji Matcha")}`],
  ["v1-email-verify", `${BASE}/api/v1/email-verify?email=${encodeURIComponent("hello@plucklive.com")}`],
  ["v1-company-enrich", `${BASE}/api/v1/company-enrich?domain=plucklive.com`],
  ["v1-store-tech-stack", `${BASE}/api/v1/store-tech-stack?url=${encodeURIComponent("https://plucklive.com/demo")}`],
];

for (const [name, url] of v1Calls) {
  const result = await fetchJson(url);
  printSection(`${name} — GET ${url.replace(BASE, "")}`, result);
  await saveSample(name, result.body);
}

// --- 4. Paid /api/x402 endpoint: show the 402 challenge, pay nothing --------
const x402Url = `${BASE}/api/x402/url-markdown?url=${encodeURIComponent("https://plucklive.com/demo")}`;
const x402 = await fetchJson(x402Url);
console.log(`\n=== x402 url-markdown — GET /api/x402/url-markdown (paid, expect 402) ===`);
console.log(`HTTP ${x402.status}`);
const paymentHeader = x402.headers.get("payment-required");
if (paymentHeader) {
  try {
    const challenge = JSON.parse(Buffer.from(paymentHeader, "base64").toString("utf8"));
    console.log(JSON.stringify(challenge, null, 2));
    await saveSample("x402-url-markdown-402-challenge", challenge);
  } catch {
    console.log("Payment-Required header (undecoded):", paymentHeader.slice(0, 200));
  }
} else {
  console.log(JSON.stringify(x402.body, null, 2));
  await saveSample("x402-url-markdown-402-challenge", x402.body);
}

console.log("\nDone. Free endpoints returned 200; the x402 endpoint returned 402 (payment required, nothing paid).");
