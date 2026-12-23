import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const L = createRequire(import.meta.url)("../addon/content/lib.js");

test("an item's identifier", () => {
  const cases = [
    [{ doi: "https://doi.org/10.1038/S41586-021-03819-2" }, "doi:10.1038/s41586-021-03819-2"],
    [{ doi: "10.1016/S0140-6736(97)11096-0" }, "doi:10.1016/s0140-6736(97)11096-0"],
    [{ doi: "(10.1038/nature12373)." }, "doi:10.1038/nature12373"],
    [{ extra: "Citation Key: x\nDOI: 10.1000/abc" }, "doi:10.1000/abc"],
    [{ url: "https://arxiv.org/abs/1810.04805v2" }, "doi:10.48550/arxiv.1810.04805"],
    [{ url: "http://arxiv.org/pdf/hep-th/9711200" }, "doi:10.48550/arxiv.hep-th/9711200"],
    [{ extra: "arXiv:2203.02155 [cs.CL]" }, "doi:10.48550/arxiv.2203.02155"],
    [{ archiveID: "arXiv:2203.02155" }, "doi:10.48550/arxiv.2203.02155"],
    [{ url: "https://dx.doi.org/10.1000/xyz" }, "doi:10.1000/xyz"],
    [{ extra: "PMID: 31978945" }, "pmid:31978945"],
    [{ url: "https://example.org/10.1000/not-a-doi-link" }, null],
    [{}, null],
  ];
  for (const [fields, want] of cases) assert.equal(L.identify(fields), want, JSON.stringify(fields));
});

test("groups hold one kind and at most 80, and a DOI with a comma goes alone", () => {
  const keys = [...Array(170)].map((_, i) => `doi:10.1/${i}`).concat(["pmid:12345", "doi:10.1/a,b"]);
  const groups = L.batches(keys);
  assert.deepEqual(groups.map((g) => g.length), [80, 80, 10, 1, 1]);
  assert.equal(groups.flat().length, keys.length);
  assert.ok(groups.every((g) => new Set(g.map((k) => k.slice(0, 4))).size === 1));
});

test("sorting text: no figure is lowest, figures order by size", () => {
  const values = [null, 0, 0.4, 5.98, 29.46, 482, 2916.06, 162063];
  const text = values.map(L.sortable);
  assert.deepEqual([...text].sort(), text);
});

test("a preprint since published names its published DOI, a journal DOI never does", () => {
  assert.equal(L.publishedAs("doi:10.48550/arxiv.1810.04805", { d: "10.18653/v1/n19-1423" }), "10.18653/v1/n19-1423");
  assert.equal(L.publishedAs("doi:10.1101/2021.10.04.463034", { d: "10.1101/2021.10.04.463034" }), null);
  assert.equal(L.publishedAs("doi:10.1101/gr.107524.110", { d: "10.1000/other" }), null);
});

test("a table cell never runs as a formula", () => {
  assert.equal(L.csv([["=1+1", "-5", "-x", 'a "b", c', null]]), '\ufeff\'=1+1,-5,\'-x,"a ""b"", c",\r\n');
});

test("the hour the allowance is back is on the reader's clock, with the day when it is another one", () => {
  const now = new Date(2026, 11, 23, 9, 0).getTime();
  assert.equal(L.hourOf(new Date(2026, 11, 23, 14, 20).getTime(), "en-GB", now), "14:20");
  assert.match(L.hourOf(new Date(2026, 11, 24, 8, 5).getTime(), "en-GB", now), /^Thu.* 08:05$/);
  assert.match(L.hourOf(new Date(2026, 11, 24, 8, 5).getTime(), "zh-CN", now), /周四.*08:05/);
  assert.match(L.hourOf(new Date(2026, 11, 23, 14, 20).getTime(), "not a locale", now), /20/);
});
