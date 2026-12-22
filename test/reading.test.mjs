// The reading loop against a stand-in for Zotero: what is asked of OpenAlex, and what happens when it refuses.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
const src = (f) => readFileSync(new URL(`../addon/content/${f}`, import.meta.url), "utf8");

function world(answer) {
  const calls = [];
  const item = (id, doi) => ({ id, isRegularItem: () => true, getField: (n) => (n === "DOI" ? doi : ""), getDisplayTitle: () => `Paper ${id}`, getCreators: () => [] });
  const box = {
    setTimeout, clearTimeout, Services: {}, ChromeUtils: {}, PathUtils: { join: (...a) => a.join("/") },
    IOUtils: { exists: async () => false, writeJSON: async () => {} },
    Zotero: {
      locale: "en-US", DataDirectory: { dir: "/tmp" }, debug() {}, logError(e) { throw e; }, Prefs: { get: (k) => (k.endsWith("auto") ? true : "") },
      ItemTreeManager: { refreshColumns() {}, registerColumn: () => "k" }, ItemPaneManager: { registerSection: () => "p" },
      MenuManager: { registerMenu() {} }, PreferencePanes: { register: async () => {} }, Notifier: { registerObserver: () => 1, unregisterObserver() {} },
      Libraries: { getAll: () => [] }, getMainWindows: () => [],
      HTTP: { request: async (_m, url) => { calls.push(url); const r = answer(url, calls.length); return { status: r[0], response: r[1], getResponseHeader: (h) => (r[2] || {})[h] || null }; } },
    },
  };
  vm.createContext(box);
  vm.runInContext(src("lib.js"), box);
  vm.runInContext(src("plugin.js"), box);
  return { plugin: vm.runInContext("FwciPlugin", box), calls, item };
}
const work = (doi, n = 1) => ({ id: `https://openalex.org/W${n}`, doi: `https://doi.org/${doi}`, ids: {}, fwci: 2.5, cited_by_count: 10, citation_normalized_percentile: { value: 0.9, is_in_top_10_percent: true }, is_retracted: false, authorships: [] });

test("one refused value does not lose the rest of its group", async () => {
  const { plugin, item } = world((url) => {
    if (url.includes("filter=doi")) {
      if (url.includes("bad")) return [400, {}];
      const dois = decodeURIComponent(url.match(/filter=doi:([^&]+)/)[1]).split("|");
      return [200, { results: dois.map((d, i) => work(d, i + 1)) }];
    }
    return url.includes("bad") ? [404, {}] : [200, { ...work(decodeURIComponent(url.match(/doi\.org\/([^?]+)/)?.[1] || "10.1/x")), meta: { count: 0 } }];
  });
  await plugin.start({ version: "t", rootURI: "" });
  await plugin.tableOf([item(1, "10.1000/a"), item(2, "10.1000/bad"), item(3, "10.1000/c")]);
  const { known } = plugin.state();
  assert.equal(known.get("doi:10.1000/a").f, 2.5);
  assert.equal(known.get("doi:10.1000/c").f, 2.5);
  assert.equal(known.get("doi:10.1000/bad").n, 1);
  await plugin.stop();
});

test("a spent allowance stops the calls and keeps the papers waiting, never as unknown", async () => {
  const { plugin, calls, item } = world(() => [429, {}, { "retry-after": "3600" }]);
  await plugin.start({ version: "t", rootURI: "" });
  const csv = await plugin.tableOf([item(1, "10.1000/a"), item(2, "10.1000/b")]);
  await plugin.tableOf([item(1, "10.1000/a")]);
  assert.equal(calls.length, 1);
  assert.equal(plugin.state().known.size, 0);
  assert.ok(plugin.state().spentUntil > Date.now() + 3500e3);
  assert.equal(csv.trim().split("\r\n").length, 3);
  await plugin.stop();
});
