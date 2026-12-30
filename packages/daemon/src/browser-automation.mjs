import http from "node:http";
import net from "node:net";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { createHash, randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, realpath, stat, writeFile } from "node:fs/promises";
import { dirname, extname, isAbsolute, relative, resolve } from "node:path";
import { chromium } from "playwright";

const MAX_TEXT = 20000,
  MAX_RESPONSE = 20 * 1024 * 1024,
  MAX_DOWNLOAD = 20 * 1024 * 1024,
  MAX_TABS = 8,
  ALLOWED_DOWNLOADS = new Set([
    ".pdf",
    ".txt",
    ".csv",
    ".json",
    ".png",
    ".jpg",
    ".jpeg",
    ".webp",
  ]);
export const browserRuntimeAvailable = () =>
  existsSync(chromium.executablePath());
function ipv4Private(address) {
  const p = address.split(".").map(Number);
  return (
    p[0] === 0 ||
    p[0] === 10 ||
    p[0] === 127 ||
    p[0] >= 224 ||
    (p[0] === 169 && p[1] === 254) ||
    (p[0] === 172 && p[1] >= 16 && p[1] <= 31) ||
    (p[0] === 192 &&
      (p[1] === 168 ||
        p[1] === 0 ||
        p[1] === 2 ||
        (p[1] === 88 && p[2] === 99))) ||
    (p[0] === 100 && p[1] >= 64 && p[1] <= 127) ||
    (p[0] === 198 &&
      (p[1] === 18 || p[1] === 19 || (p[1] === 51 && p[2] === 100))) ||
    (p[0] === 203 && p[1] === 0 && p[2] === 113)
  );
}
function ipv6Groups(address) {
  const halves = address.toLowerCase().split("::");
  if (halves.length > 2) return null;
  const left = halves[0] ? halves[0].split(":") : [],
    right = halves[1] ? halves[1].split(":") : [];
  const parse = (list) =>
    list.map((part) =>
      /^[0-9a-f]{1,4}$/.test(part) ? parseInt(part, 16) : NaN,
    );
  const a = parse(left),
    b = parse(right);
  if ([...a, ...b].some(Number.isNaN)) return null;
  const fill = 8 - a.length - b.length;
  if (fill < (halves.length === 2 ? 1 : 0)) return null;
  return [...a, ...(halves.length === 2 ? Array(fill).fill(0) : []), ...b];
}
function ipv6Private(address) {
  const g = ipv6Groups(address);
  if (!g) return true;
  const mapped = g.slice(0, 5).every((x) => x === 0) && g[5] === 0xffff,
    global = g[0] >= 0x2000 && g[0] <= 0x3fff;
  return (
    !global || mapped || (g[0] === 0x2001 && g[1] === 0x0db8) || g[0] === 0x2002
  );
}
function isPrivate(address) {
  const version = isIP(address);
  return version === 4
    ? ipv4Private(address)
    : version === 6
      ? ipv6Private(address)
      : true;
}
function parseHostPort(value) {
  let host, portText;
  if (value.startsWith("[")) {
    const end = value.indexOf("]");
    if (end < 0) return null;
    host = value.slice(1, end);
    portText = value.slice(end + 1).replace(/^:/, "");
  } else {
    const at = value.lastIndexOf(":");
    if (at < 0) return null;
    host = value.slice(0, at);
    portText = value.slice(at + 1);
  }
  const port = Number(portText);
  return host && Number.isInteger(port) ? { host, port } : null;
}
function inside(root, candidate) {
  const rel = relative(root, candidate);
  return rel === "" || (!rel.startsWith("..") && !isAbsolute(rel));
}
export async function resolvePublicHost(host, { allowPrivateHosts = [], lookupHost = lookup } = {}) {
  const normalized = String(host)
    .toLowerCase()
    .replace(/\.$/, "")
    .replace(/^\[|\]$/g, "");
  if (
    !normalized ||
    normalized === "localhost" ||
    normalized.endsWith(".localhost") ||
    normalized.endsWith(".local") ||
    normalized.endsWith(".internal")
  )
    throw new Error("Browser URL targets a local or private hostname.");
  const allowPrivate = allowPrivateHosts.includes(normalized);
  let records;
  if (isIP(normalized))
    records = [{ address: normalized, family: isIP(normalized) }];
  else {
    try {
      records = await lookupHost(normalized, { all: true, verbatim: true });
    } catch {
      throw new Error("Browser URL hostname could not be resolved.");
    }
  }
  if (
    !records.length ||
    (!allowPrivate && records.some((record) => isPrivate(record.address)))
  )
    throw new Error("Browser URL resolves to a private or non-public address.");
  return records;
}
function safeHttpUrl(value, allowPrivateHosts = []) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error("A valid absolute browser URL is required.");
  }
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password
  )
    throw new Error(
      "Browser URLs must use HTTP(S) and contain no credentials.",
    );
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    url.port &&
    url.port !== (url.protocol === "https:" ? "443" : "80") &&
    !allowPrivateHosts.includes(host)
  )
    throw new Error(
      "Browser navigation is restricted to HTTP port 80 and HTTPS port 443.",
    );
  for (const key of url.searchParams.keys())
    if (
      /(?:token|secret|password|passwd|authorization|api[_-]?key|access[_-]?key|session|credential|auth[_-]?code)/i.test(
        key,
      )
    )
      throw new Error(
        "Browser URLs cannot contain credential-like query parameters.",
      );
  return url;
}
async function raceSignal(promise, signal, onAbort = () => {}) {
  if (!signal) return promise;
  if (signal.aborted) {
    onAbort();
    throw new Error("Browser operation cancelled.");
  }
  let abort;
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => {
        abort = () => {
          reject(new Error("Browser operation cancelled."));
          queueMicrotask(() => Promise.resolve(onAbort()).catch(() => {}));
        };
        signal.addEventListener("abort", abort, { once: true });
      }),
    ]);
  } finally {
    signal.removeEventListener("abort", abort);
  }
}
function decodeHtml(value = "") {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));
}
function plainHtml(value = "") {
  return decodeHtml(
    value
      .replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, " ")
      .replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim(),
  );
}
function downloadTypeAllowed(ext, mime, body) {
  const byExt = {
    ".pdf": ["application/pdf"],
    ".txt": ["text/plain"],
    ".csv": ["text/csv", "application/csv", "text/plain"],
    ".json": ["application/json", "text/json"],
    ".png": ["image/png"],
    ".jpg": ["image/jpeg"],
    ".jpeg": ["image/jpeg"],
    ".webp": ["image/webp"],
  };
  if (!byExt[ext]?.includes(mime)) return false;
  if (ext === ".pdf") return body.subarray(0, 5).toString() === "%PDF-";
  if (ext === ".png")
    return body
      .subarray(0, 8)
      .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (ext === ".jpg" || ext === ".jpeg")
    return (
      body.length >= 3 &&
      body[0] === 0xff &&
      body[1] === 0xd8 &&
      body[2] === 0xff
    );
  if (ext === ".webp")
    return (
      body.subarray(0, 4).toString() === "RIFF" &&
      body.subarray(8, 12).toString() === "WEBP"
    );
  if (ext === ".json") {
    try {
      JSON.parse(body.toString("utf8"));
      return true;
    } catch {
      return false;
    }
  }
  return true;
}

export class BrowserAutomation {
  constructor({
    workspaceRoot,
    recordArtifact = async () => null,
    audit = () => {},
    allowPrivateHosts = [],
    searchEndpoint = "https://html.duckduckgo.com/html/",
    lookupHost = lookup,
  } = {}) {
    this.workspaceRoot = resolve(workspaceRoot);
    this.recordArtifact = recordArtifact;
    this.audit = audit;
    this.allowPrivateHosts = allowPrivateHosts;
    this.searchEndpoint = searchEndpoint;
    this.lookupHost = lookupHost;
    this.sessions = new Map();
    this.browser = null;
    this.proxy = null;
    this.proxyServer = null;
    this.proxyConnections = new Set();
    this.proxyClients = new Set();
    this.closed = false;
  }
  async start() {
    if (this.browser?.isConnected()) return true;
    if (this.closed) throw new Error("Browser service has shut down.");
    for (const session of this.sessions.values())
      await session.context.close().catch(() => {});
    this.sessions.clear();
    this.browser = null;
    if (!this.proxyServer) {
      this.proxyServer = http.createServer((req, res) =>
        this.proxyHttp(req, res),
      );
      this.proxyServer.on("connection", (socket) => {
        this.proxyClients.add(socket);
        socket.once("close", () => this.proxyClients.delete(socket));
      });
      this.proxyServer.on("connect", (req, socket, head) =>
        this.proxyConnect(req, socket, head),
      );
      await new Promise((resolve, reject) => {
        this.proxyServer.once("error", reject);
        this.proxyServer.listen(0, "127.0.0.1", resolve);
      });
      this.proxy = this.proxyServer.address();
    }
    try {
      this.browser = await chromium.launch({
        headless: true,
        args: ["--proxy-bypass-list=<-loopback>", "--disable-features=WebRtc"],
      });
      return true;
    } catch (error) {
      throw new Error(
        `Chromium could not start. Install the Playwright Chromium runtime: ${error.message}`,
      );
    }
  }
  async pinned(host) {
    return (
      await resolvePublicHost(host, {
        allowPrivateHosts: this.allowPrivateHosts,
        lookupHost: this.lookupHost,
      })
    )[0];
  }
  async proxyHttp(req, res) {
    let url;
    try {
      url = new URL(req.url);
      if (
        url.protocol !== "http:" ||
        (url.port &&
          url.port !== "80" &&
          !this.allowPrivateHosts.includes(url.hostname.toLowerCase()))
      )
        throw new Error("Proxy request is not permitted.");
      const record = await this.pinned(url.hostname),
        length = Number(req.headers["content-length"] || 0);
      if (length > MAX_RESPONSE)
        throw new Error("Browser request body is too large.");
      const request = http.request(
        url,
        {
          method: req.method,
          headers: { ...req.headers, host: url.host },
          lookup: (_host, options, callback) =>
            options?.all
              ? callback(null, [record])
              : callback(null, record.address, record.family),
          agent: false,
        },
        (response) => {
          if (Number(response.headers["content-length"] || 0) > MAX_RESPONSE) {
            res.writeHead(413);
            res.end();
            response.destroy();
            return;
          }
          let bytes = 0;
          res.writeHead(response.statusCode || 502, response.headers);
          response.on("data", (chunk) => {
            bytes += chunk.length;
            if (bytes > MAX_RESPONSE) {
              res.destroy();
              response.destroy();
              return;
            }
            res.write(chunk);
          });
          response.on("end", () => res.end());
        },
      );
      request.setTimeout(12000, () =>
        request.destroy(new Error("Browser network request timed out.")),
      );
      request.on("error", (error) => {
        this.audit("browser.network_error", {
          host: url.hostname,
          code: error?.code || "network_error",
        });
        if (!res.headersSent) res.writeHead(502);
        res.end();
      });
      req.on("aborted", () => request.destroy());
      req.pipe(request);
    } catch {
      res.writeHead(403, { "content-type": "text/plain" });
      res.end("Browser network request blocked.");
    }
  }
  async proxyConnect(req, client, head) {
    const target = parseHostPort(req.url);
    if (
      !target ||
      (target.port !== 443 &&
        !this.allowPrivateHosts.includes(target.host.toLowerCase()))
    ) {
      client.end("HTTP/1.1 403 Forbidden\r\n\r\n");
      return;
    }
    try {
      const address = await this.pinned(target.host),
        upstream = net.connect({ host: address.address, port: target.port });
      this.proxyConnections.add(upstream);
      upstream.once("connect", () => {
        client.write("HTTP/1.1 200 Connection Established\r\n\r\n");
        if (head?.length) upstream.write(head);
        client.pipe(upstream);
        upstream.pipe(client);
      });
      const close = () => {
        this.proxyConnections.delete(upstream);
        upstream.destroy();
        client.destroy();
      };
      upstream.once("error", close);
      client.once("error", close);
      client.once("close", close);
      upstream.once("close", () => this.proxyConnections.delete(upstream));
      upstream.setTimeout(12000, () =>
        upstream.destroy(new Error("Browser tunnel timed out.")),
      );
    } catch {
      client.end("HTTP/1.1 403 Forbidden\r\n\r\n");
    }
  }
  sessionKey(scope) {
    if (!scope?.runId || !scope?.agentId)
      throw new Error("Browser sessions require a run and authorised agent.");
    return `${scope.runId}:${scope.agentId}:${scope.sessionId || "run"}`;
  }
  async session(scope) {
    await this.start();
    const key = this.sessionKey(scope);
    let session = this.sessions.get(key);
    if (session) return session;
    if (this.sessions.size >= 16)
      throw new Error("Browser session limit reached.");
    const context = await this.browser.newContext({
      acceptDownloads: true,
      proxy: { server: `http://127.0.0.1:${this.proxy.port}`, bypass: "" },
      serviceWorkers: "block",
    });
    session = { key, context, pages: new Map(), lastPageId: null, expectedPageCreations: 0 };
    context.on("page", (page) => {
      if (session.expectedPageCreations < 1) {
        this.audit("browser.popup_blocked", {
          agentId: scope.agentId,
          runId: scope.runId,
        });
        page.close().catch(() => {});
        return;
      }
      session.expectedPageCreations--;
      if (session.pages.size >= MAX_TABS) {
        page.close().catch(() => {});
        return;
      }
      const id = randomUUID().slice(0, 8);
      session.pages.set(id, page);
      session.lastPageId = id;
      page.on("close", () => {
        session.pages.delete(id);
        if (session.lastPageId === id)
          session.lastPageId = session.pages.keys().next().value || null;
      });
    });
    await this.createPage(session);
    this.sessions.set(key, session);
    return session;
  }
  async createPage(session) {
    session.expectedPageCreations++;
    try {
      return await session.context.newPage();
    } catch (error) {
      session.expectedPageCreations = Math.max(0, session.expectedPageCreations - 1);
      throw error;
    }
  }
  async page(scope, tabId) {
    const session = await this.session(scope),
      id = tabId || session.lastPageId;
    const page = session.pages.get(id);
    if (!page || page.isClosed())
      throw new Error("Browser tab is unavailable.");
    return { session, page, tabId: id };
  }
  async navigate({ url, tab_id, timeout_ms = 15000 }, scope) {
    const parsed = safeHttpUrl(url, this.allowPrivateHosts);
    await resolvePublicHost(parsed.hostname, {
      allowPrivateHosts: this.allowPrivateHosts,
      lookupHost: this.lookupHost,
    });
    const session = await this.session(scope);
    let page = tab_id ? session.pages.get(tab_id) : null;
    if (tab_id && !page) throw new Error("Browser tab is unavailable.");
    if (!page) {
      if (session.pages.size >= MAX_TABS)
        throw new Error("Browser tab limit reached.");
      page = await this.createPage(session);
      tab_id = session.lastPageId;
    }
    const navigationTimeout=Math.min(30000,Math.max(1000,timeout_ms));let timeoutHandle,expired=false;
    try{await Promise.race([raceSignal(page.goto(parsed.toString(),{waitUntil:"domcontentloaded",timeout:navigationTimeout+250}),scope.signal,()=>page.close().catch(()=>{})),new Promise((_,reject)=>{timeoutHandle=setTimeout(()=>{expired=true;reject(new Error(`Browser navigation timed out after ${navigationTimeout} ms.`));page.close().catch(()=>{});},navigationTimeout);})]);}
    catch(error){if(scope.signal?.aborted)throw new Error('Browser operation cancelled.');if(expired)throw new Error(`Browser navigation timed out after ${navigationTimeout} ms.`);throw error;}
    finally{clearTimeout(timeoutHandle);}
    const title = await page.title().catch(() => ""),
      snapshot = await page
        .locator("body")
        .ariaSnapshot()
        .catch(() => ""),
      text = await page
        .locator("body")
        .innerText({ timeout: 3000 })
        .catch(() => ""),
      result = {
        tab_id: tab_id || session.lastPageId,
        url: page.url(),
        title,
        accessibility_snapshot: String(snapshot).slice(0, 8000),
        visible_text: String(text).slice(0, 4000),
      };
    this.audit("browser.navigate", {
      agentId: scope.agentId,
      runId: scope.runId,
      host: new URL(result.url).hostname,
      tabId: result.tab_id,
    });
    return result;
  }
  async read({ tab_id, selector = "body", max_chars = MAX_TEXT }, scope) {
    const { page } = await this.page(scope, tab_id),
      limit = Math.min(MAX_TEXT, Math.max(1, Number(max_chars) || MAX_TEXT)),
      text = await page.locator(selector).first().innerText({ timeout: 5000 });
    return {
      url: page.url(),
      title: await page.title(),
      selector,
      text: text.slice(0, limit),
      truncated: text.length > limit,
    };
  }
  async extract({ tab_id, selectors }, scope) {
    if (!Array.isArray(selectors) || selectors.length > 30)
      throw new Error("Provide at most 30 CSS selectors.");
    const { page } = await this.page(scope, tab_id),
      result = { url: page.url(), title: await page.title(), fields: {} };
    for (const item of selectors) {
      if (
        !item ||
        typeof item.name !== "string" ||
        typeof item.selector !== "string" ||
        item.name.length > 80 ||
        item.selector.length > 500
      )
        throw new Error("Extraction selector is invalid.");
      const locator = page.locator(item.selector).first();
      result.fields[item.name] = (await locator.count())
        ? String(await locator.innerText({ timeout: 3000 })).slice(0, 4000)
        : null;
    }
    return result;
  }
  async links({ tab_id, limit = 30 }, scope) {
    const { page } = await this.page(scope, tab_id),
      cap = Math.min(50, Math.max(1, Number(limit) || 30)),
      links = await page.locator("a[href]").evaluateAll(
        (nodes, max) =>
          nodes
            .filter((node) => {
              const rect = node.getBoundingClientRect();
              return rect.width && rect.height;
            })
            .map((node) => ({
              text: (node.innerText || node.getAttribute("aria-label") || "")
                .trim()
                .slice(0, 300),
              href: node.href,
            }))
            .slice(0, max),
        cap,
      );
    return { url: page.url(), links };
  }
  async searchPage({ tab_id, query, limit = 20 }, scope) {
    if (typeof query !== "string" || !query.trim() || query.length > 500)
      throw new Error("A bounded page-search query is required.");
    const { page } = await this.page(scope, tab_id),
      text = await page.locator("body").innerText({ timeout: 5000 }),
      needle = query.toLowerCase(),
      lines = text
        .split(/\n+/)
        .map((x) => x.trim())
        .filter(Boolean),
      matches = [];
    for (
      let i = 0;
      i < lines.length && matches.length < Math.min(30, limit);
      i++
    )
      if (lines[i].toLowerCase().includes(needle))
        matches.push({ line: i + 1, text: lines[i].slice(0, 1000) });
    return { url: page.url(), query, matches };
  }
  async fill({ tab_id, fields }, scope) {
    if (!Array.isArray(fields) || !fields.length || fields.length > 20)
      throw new Error("Form fill accepts 1–20 fields.");
    const { page } = await this.page(scope, tab_id);
    let filled = 0;
    for (const field of fields) {
      if (
        !field ||
        typeof field.selector !== "string" ||
        typeof field.value !== "string" ||
        field.value.length > 2000
      )
        throw new Error("Form field is invalid.");
      const locator = page.locator(field.selector).first(),
        type = await locator.getAttribute("type").catch(() => null);
      if (["password", "file", "hidden"].includes((type || "").toLowerCase()))
        throw new Error(
          "Password, file and hidden fields cannot be filled by browser automation.",
        );
      if ((await locator.count()) === 0)
        throw new Error("A requested form field was not found.");
      await locator.fill(field.value, { timeout: 3000 });
      filled++;
    }
    this.audit("browser.form_filled", {
      agentId: scope.agentId,
      runId: scope.runId,
      fields: filled,
    });
    return { filled, submitted: false };
  }
  async formContext({ tab_id, selector }, scope) {
    const { page } = await this.page(scope, tab_id);
    if (typeof selector !== "string" || selector.length > 500)
      throw new Error("A specific form submit selector is required.");
    const locator = page.locator(selector).first();
    const count = await locator.count();
    if (!count) throw new Error("Form submit control was not found.");
    const details = await locator.evaluate((control) => {
      const tag = control.tagName.toLowerCase();
      const type = (control.getAttribute("type") || (tag === "button" ? "submit" : "")).toLowerCase();
      const form = control.form || control.closest("form");
      if (!form || !((tag === "button" && type === "submit") || (tag === "input" && ["submit", "image"].includes(type)))) return null;
      const fields = [...form.elements].filter((field) => {
        const fieldType = (field.type || "").toLowerCase(), rect = field.getBoundingClientRect();
        return field.name && !field.disabled && rect.width > 0 && rect.height > 0 && !["password", "file", "hidden", "submit", "button", "reset", "image"].includes(fieldType);
      }).map((field) => { const fieldType = String(field.type || field.tagName.toLowerCase()).toLowerCase(), value = ["checkbox", "radio"].includes(fieldType) ? `${field.checked ? "checked" : "unchecked"}:${field.value}` : field.multiple ? [...field.selectedOptions].map((option) => option.value).join(",") : String(field.value || ""); return { name: String(field.name).slice(0, 100), value: value.slice(0, 500), type: fieldType.slice(0, 30) }; }).slice(0, 40);
      const effective = [...new FormData(form, control)];
      if (effective.some(([, value]) => value instanceof File)) return null;
      return { action: new URL(form.action || location.href, location.href).toString(), method: String(form.method || "get").toUpperCase(), control: String(control.innerText || control.value || control.getAttribute("aria-label") || "Submit").trim().slice(0, 160), fields, effective_entries: effective.map(([name, value]) => [String(name).slice(0, 100), String(value).slice(0, 4000)]).slice(0, 100) };
    });
    if (!details) throw new Error("The selected control is not a submit control inside a form.");
    const context = { page_url: page.url(), ...details };
    const actionUrl = safeHttpUrl(context.action, this.allowPrivateHosts);
    const targetRecords = await resolvePublicHost(actionUrl.hostname, {
      allowPrivateHosts: this.allowPrivateHosts,
      lookupHost: this.lookupHost,
    });
    context.network_target = {
      host: actionUrl.hostname,
      addresses: [...new Set(targetRecords.map((record) => record.address))].sort(),
    };
    const action_summary = `${context.method} ${context.action}; destination addresses: ${context.network_target.addresses.join(", ")}; control "${context.control}"; fields: ${context.fields.map((field) => `${field.name}=${JSON.stringify(field.value)}`).join(", ") || "none"}`.slice(0, 4000);
    const { effective_entries, ...review_context } = context;
    const context_hash = createHash("sha256").update(JSON.stringify(context)).digest("hex");
    return { ...review_context, action_summary, context_hash };
  }
  async submit({ tab_id, selector, context_hash, action_summary }, scope) {
    const { page } = await this.page(scope, tab_id);
    if (typeof selector !== "string" || selector.length > 500 || typeof context_hash !== "string" || typeof action_summary !== "string")
      throw new Error("A submit selector and inspected form context are required.");
    const current = await this.formContext({ tab_id, selector }, scope);
    if (current.context_hash !== context_hash || current.action_summary !== action_summary)
      throw new Error("Browser form changed after approval; inspect it and request approval again.");
    this.audit("browser.form_submit_approved", {
      agentId: scope.agentId,
      runId: scope.runId,
      selector,
      contextHash: context_hash,
    });
    const locator = page.locator(selector).first();
    if (!(await locator.count()))
      throw new Error("Form submit control was not found.");
    await raceSignal(locator.click({ timeout: 5000 }), scope.signal, () =>
      page.close().catch(() => {}),
    );
    return { submitted: true, url: page.url(), title: await page.title() };
  }
  async tabs(scope) {
    const session = await this.session(scope);
    return {
      active_tab_id: session.lastPageId,
      tabs: await Promise.all(
        [...session.pages].map(async ([id, page]) => ({
          tab_id: id,
          url: page.url(),
          title: await page.title().catch(() => ""),
          closed: page.isClosed(),
        })),
      ),
    };
  }
  async closeTab({ tab_id }, scope) {
    const { session, page, tabId } = await this.page(scope, tab_id);
    await page.close();
    return { closed: true, tab_id: tabId, remaining: session.pages.size };
  }
  async screenshot({ tab_id, full_page = false }, scope) {
    const { page } = await this.page(scope, tab_id),
      runId = String(scope.runId).replace(/[^a-z0-9_-]/gi, "_"),
      agentId = String(scope.agentId).replace(/[^a-z0-9_-]/gi, "_"),
      path = `artifacts/browser/${runId}-${agentId}-${tab_id || "active"}.png`,
      root = await realpath(this.workspaceRoot),
      absolute = resolve(root, path);
    if (!inside(root, absolute))
      throw new Error("Screenshot path escapes workspace.");
    await mkdir(dirname(absolute), { recursive: true });
    const realParent = await realpath(dirname(absolute));
    if (!inside(root, realParent))
      throw new Error("Screenshot path escapes workspace.");
    await page.screenshot({
      path: absolute,
      fullPage: Boolean(full_page),
      timeout: 10000,
    });
    const item = await this.recordArtifact({
      runId: scope.runId,
      agent: scope.agentId,
      taskId: scope.assignedTaskKey,
      path,
      summary: "Browser page screenshot.",
    });
    return { path, artifact: item };
  }
  async search({ query, limit = 10 }, scope) {
    if (typeof query !== "string" || !query.trim() || query.length > 1000)
      throw new Error("A bounded web-search query is required.");
    const endpoint = new URL(this.searchEndpoint);
    endpoint.searchParams.set("q", query);
    const { body, status } = await this.fetchPublic(endpoint.toString(), {
      maxBytes: MAX_RESPONSE,
      signal: scope.signal,
    });
    if (status < 200 || status >= 400)
      throw new Error(`Search provider returned HTTP ${status}.`);
    const html = body.toString("utf8"),
      results = [],
      pattern = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
    let match;
    while (
      (match = pattern.exec(html)) &&
      results.length < Math.min(20, Math.max(1, limit))
    ) {
      if (!/\bclass=["'][^"']*\bresult__a\b[^"']*["']/i.test(match[1]))
        continue;
      const href = match[1].match(/\bhref=["']([^"']+)["']/i);
      if (!href) continue;
      let target = decodeHtml(href[1]);
      try {
        if (target.startsWith("//")) target = "https:" + target;
        const parsed = new URL(target);
        const redirected = parsed.searchParams.get("uddg");
        if (redirected) target = decodeURIComponent(redirected);
        const safe = safeHttpUrl(target, this.allowPrivateHosts);
        results.push({
          title: plainHtml(match[2]),
          url: safe.toString(),
          domain: safe.hostname,
        });
      } catch {}
    }
    return {
      query,
      provider: "DuckDuckGo HTML",
      retrieved_at: new Date().toISOString(),
      results,
    };
  }
  async fetchPublic(
    value,
    { maxBytes = MAX_RESPONSE, signal, redirects = 0 } = {},
  ) {
    if (redirects > 5)
      throw new Error("Web request exceeded the redirect limit.");
    const url = safeHttpUrl(value, this.allowPrivateHosts),
      address = await this.pinned(url.hostname);
    let request;
    return raceSignal(
      new Promise((resolve, reject) => {
        const transport = url.protocol === "https:" ? awaitImportHttps() : http;
        Promise.resolve(transport).then((module) => {
          request = module.request(
            url,
            {
              method: "GET",
              headers: {
                "user-agent": "ORCA research browser/1.0",
                accept: "text/html,text/plain,application/pdf;q=0.9,*/*;q=0.2",
              },
              lookup: (_host, options, callback) =>
                options?.all
                  ? callback(null, [address])
                  : callback(null, address.address, address.family),
              timeout: 12000,
            },
            (response) => {
              if (
                [301, 302, 303, 307, 308].includes(response.statusCode || 0) &&
                response.headers.location
              ) {
                response.resume();
                resolve(
                  this.fetchPublic(
                    new URL(response.headers.location, url).toString(),
                    { maxBytes, signal, redirects: redirects + 1 },
                  ),
                );
                return;
              }
              const chunks = [];
              let size = 0;
              response.on("data", (chunk) => {
                size += chunk.length;
                if (size > maxBytes) {
                  request.destroy(
                    new Error(
                      "Web response exceeded the configured size limit.",
                    ),
                  );
                  return;
                }
                chunks.push(chunk);
              });
              response.on("end", () =>
                resolve({
                  body: Buffer.concat(chunks),
                  url: url.toString(),
                  status: response.statusCode || 0,
                  headers: response.headers,
                }),
              );
            },
          );
          request.on("timeout", () =>
            request.destroy(new Error("Web request timed out.")),
          );
          request.on("error", reject);
          request.end();
        });
      }),
      signal,
      () => request?.destroy(new Error("Browser operation cancelled.")),
    );
  }
  async readSource({ url }, scope) {
    const result = await this.navigate({ url }, scope),
      { page } = await this.page(scope, result.tab_id),
      metadata = await page
        .evaluate(() => ({
          published_at:
            document.querySelector(
              'meta[property="article:published_time"],meta[name="date"],meta[name="pubdate"],time[datetime]',
            )?.content ||
            document
              .querySelector("time[datetime]")
              ?.getAttribute("datetime") ||
            null,
          description:
            document.querySelector('meta[name="description"]')?.content || "",
        }))
        .catch(() => ({ published_at: null, description: "" })),
      published_at = metadata.published_at && Number.isFinite(Date.parse(metadata.published_at))
        ? new Date(metadata.published_at).toISOString()
        : null,
      extracted_text = String(
        await page
          .locator("body")
          .innerText({ timeout: 5000 })
          .catch(() => ""),
      ).slice(0, MAX_TEXT),
      source = {
        url: page.url(),
        title: result.title,
        domain: new URL(page.url()).hostname,
        retrieved_at: new Date().toISOString(),
        published_at,
        extracted_text,
        source_type: new URL(page.url()).pathname.endsWith(".pdf")
          ? "pdf"
          : "webpage",
        trust_classification: "untrusted_web",
        description: metadata.description,
      };
    const stored = this.storeSource
      ? this.storeSource({
          runId: scope.runScopeId || scope.runId,
          agentId: scope.agentId,
          ...source,
        })
      : null;
    return {
      ...source,
      source_id:
        stored?.id ||
        createHash("sha256")
          .update(`${scope.runId}:${source.url}`)
          .digest("hex")
          .slice(0, 24),
    };
  }
  register(registry, { storeSource, listSources } = {}) {
    this.storeSource = storeSource;
    this.listSources = listSources;
    const define = (
      name,
      description,
      parameters,
      executor,
      { tier = "read", risk = "read", requiredTiers = [] } = {},
    ) =>
      registry.register(
        {
          name,
          description,
          tier,
          risk,
          requiredTiers,
          source: "browser",
          parameters,
          allowedAgents: [
            "browser_automation",
            "web_researcher",
            "researcher",
            "documentation_researcher",
          ],
        },
        executor,
      );
    define(
      "browser.navigate",
      "Navigate to a public HTTP(S) page through the isolated browser proxy. Returns visible text and an accessibility snapshot.",
      {
        type: "object",
        properties: {
          url: { type: "string" },
          tab_id: { type: "string" },
          timeout_ms: { type: "integer", minimum: 1000, maximum: 30000 },
        },
        required: ["url"],
        additionalProperties: false,
      },
      (args, scope) => this.navigate(args, scope),
      { risk: "network" },
    );
    define(
      "browser.read",
      "Read visible page text from a CSS selector.",
      {
        type: "object",
        properties: {
          tab_id: { type: "string" },
          selector: { type: "string" },
          max_chars: { type: "integer", minimum: 1, maximum: 20000 },
        },
        additionalProperties: false,
      },
      (args, scope) => this.read(args, scope),
    );
    define(
      "browser.extract",
      "Extract visible text from named CSS selectors.",
      {
        type: "object",
        properties: {
          tab_id: { type: "string" },
          selectors: {
            type: "array",
            items: {
              type: "object",
              properties: {
                name: { type: "string" },
                selector: { type: "string" },
              },
              required: ["name", "selector"],
              additionalProperties: false,
            },
            maxItems: 30,
          },
        },
        required: ["selectors"],
        additionalProperties: false,
      },
      (args, scope) => this.extract(args, scope),
    );
    define(
      "browser.links",
      "List visible links from the current page.",
      {
        type: "object",
        properties: {
          tab_id: { type: "string" },
          limit: { type: "integer", minimum: 1, maximum: 50 },
        },
        additionalProperties: false,
      },
      (args, scope) => this.links(args, scope),
    );
    define(
      "browser.search_page",
      "Find text in visible page content.",
      {
        type: "object",
        properties: {
          tab_id: { type: "string" },
          query: { type: "string", minLength: 1, maxLength: 500 },
          limit: { type: "integer", minimum: 1, maximum: 30 },
        },
        required: ["query"],
        additionalProperties: false,
      },
      (args, scope) => this.searchPage(args, scope),
    );
    define(
      "browser.fill",
      "Fill visible non-password fields without submitting the form.",
      {
        type: "object",
        properties: {
          tab_id: { type: "string" },
          fields: {
            type: "array",
            items: {
              type: "object",
              properties: {
                selector: { type: "string" },
                value: { type: "string" },
              },
              required: ["selector", "value"],
              additionalProperties: false,
            },
            minItems: 1,
            maxItems: 20,
          },
        },
        required: ["fields"],
        additionalProperties: false,
      },
      (args, scope) => this.fill(args, scope),
      { tier: "write", risk: "write", requiredTiers: ["network"] },
    );
    define(
      "browser.form_context",
      "Inspect the exact visible form target and non-secret field values before requesting submission approval.",
      {
        type: "object",
        properties: { tab_id: { type: "string" }, selector: { type: "string", minLength: 1, maxLength: 500 } },
        required: ["selector"],
        additionalProperties: false,
      },
      (args, scope) => this.formContext(args, scope),
    );
    define(
      "browser.submit",
      "Submit a form only if its target and visible field values still match an inspected context. Always requires human approval.",
      {
        type: "object",
        properties: {
          tab_id: { type: "string" },
          selector: { type: "string", minLength: 1, maxLength: 500 },
          context_hash: { type: "string", minLength: 64, maxLength: 64 },
          action_summary: { type: "string", minLength: 1, maxLength: 4000 },
        },
        required: ["selector", "context_hash", "action_summary"],
        additionalProperties: false,
      },
      (args, scope) => this.submit(args, scope),
      { tier: "write", risk: "send" },
    );
    define(
      "browser.tabs",
      "List isolated browser tabs for this run and agent.",
      { type: "object", properties: {}, additionalProperties: false },
      (_args, scope) => this.tabs(scope),
    );
    define(
      "browser.close_tab",
      "Close one browser tab.",
      {
        type: "object",
        properties: { tab_id: { type: "string" } },
        required: ["tab_id"],
        additionalProperties: false,
      },
      (args, scope) => this.closeTab(args, scope),
    );
    define(
      "browser.screenshot",
      "Capture a webpage screenshot as a workspace artifact.",
      {
        type: "object",
        properties: {
          tab_id: { type: "string" },
          full_page: { type: "boolean" },
        },
        additionalProperties: false,
      },
      (args, scope) => this.screenshot(args, scope),
      { tier: "screen", risk: "screen" },
    );
    define(
      "browser.download",
      "Download a permitted public file to the workspace.",
      {
        type: "object",
        properties: {
          url: { type: "string" },
          filename: { type: "string", maxLength: 160 },
        },
        required: ["url"],
        additionalProperties: false,
      },
      (args, scope) => this.download(args, scope),
      { tier: "write", risk: "write", requiredTiers: ["network"] },
    );
    define(
      "web.search",
      "Search public web pages using the configured DuckDuckGo HTML search endpoint.",
      {
        type: "object",
        properties: {
          query: { type: "string", minLength: 1, maxLength: 1000 },
          limit: { type: "integer", minimum: 1, maximum: 20 },
        },
        required: ["query"],
        additionalProperties: false,
      },
      (args, scope) => this.search(args, scope),
      { risk: "network" },
    );
    define(
      "web.read",
      "Open and record a public source with extracted text, URL, domain, dates and trust classification.",
      {
        type: "object",
        properties: { url: { type: "string" } },
        required: ["url"],
        additionalProperties: false,
      },
      (args, scope) => this.readSource(args, scope),
      { risk: "network" },
    );
    define(
      "web.sources",
      "List recorded research sources for the current workflow run.",
      { type: "object", properties: {}, additionalProperties: false },
      (_args, scope) => ({ items: this.listSources?.(scope.runScopeId || scope.runId) || [] }),
    );
    return this;
  }
  async download({ url, filename }, scope) {
    const response = await this.fetchPublic(url, {
      maxBytes: MAX_DOWNLOAD,
      signal: scope.signal,
    });
    const contentType = String(response.headers["content-type"] || "")
        .split(";")[0]
        .toLowerCase(),
      suffix = extname(new URL(response.url).pathname).toLowerCase(),
      ext =
        suffix ||
        {
          "application/pdf": ".pdf",
          "text/plain": ".txt",
          "text/csv": ".csv",
          "application/json": ".json",
          "image/png": ".png",
          "image/jpeg": ".jpg",
          "image/webp": ".webp",
        }[contentType];
    if (
      response.status < 200 ||
      response.status >= 300 ||
      !ext ||
      !ALLOWED_DOWNLOADS.has(ext) ||
      response.body.length > MAX_DOWNLOAD ||
      !downloadTypeAllowed(ext, contentType, response.body)
    )
      throw new Error("Download type or size is not permitted.");
    let name = String(
      filename || `download-${randomUUID().slice(0, 8)}${ext}`,
    )
      .replace(/[^a-z0-9._-]/gi, "_")
      .slice(0, 160);
    if (!name || name === "." || name === "..")
      throw new Error("Download filename is invalid.");
    const requestedExt = extname(name).toLowerCase();
    if (requestedExt && requestedExt !== ext)
      throw new Error("Download filename extension does not match the verified file type.");
    if (!requestedExt) name += ext;
    const path = `downloads/${name}`,
      root = await realpath(this.workspaceRoot),
      absolute = resolve(root, path);
    if (!inside(root, absolute))
      throw new Error("Download path escapes the workspace.");
    await mkdir(dirname(absolute), { recursive: true });
    if (!inside(root, await realpath(dirname(absolute))))
      throw new Error("Download path escapes the workspace.");
    await writeFile(absolute, response.body, { flag: "wx", mode: 0o600 });
    const artifact = await this.recordArtifact({
      runId: scope.runId,
      agent: scope.agentId,
      taskId: scope.assignedTaskKey,
      path,
      summary: "Permitted web download.",
    });
    return {
      path,
      filename: name,
      mime_type: contentType,
      size_bytes: response.body.length,
      checksum_sha256: createHash("sha256").update(response.body).digest("hex"),
      artifact,
    };
  }
  async close() {
    this.closed = true;
    for (const session of this.sessions.values())
      await session.context.close().catch(() => {});
    this.sessions.clear();
    if (this.browser) await this.browser.close().catch(() => {});
    this.browser = null;
    for (const connection of this.proxyConnections) connection.destroy();
    this.proxyConnections.clear();
    for (const client of this.proxyClients) client.destroy();
    this.proxyClients.clear();
    if (this.proxyServer) {
      const server = this.proxyServer;
      server.closeAllConnections?.();
      await new Promise((resolve) => server.close(() => resolve()));
    }
    this.proxyServer = null;
  }
}
async function awaitImportHttps() {
  return import("node:https");
}
