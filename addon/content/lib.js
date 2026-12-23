/**
 * What the plugin knows without Zotero: an item's identifier, OpenAlex's addresses, a work's figures, and how each is
 * written. Every function is pure, so test/lib.test.mjs runs them in Node.
 */
var FwciLib = (() => {
  const API = "https://api.openalex.org";
  /** Papers asked for in one call. OpenAlex takes up to 100 values in one filter; 80 keeps the address short. */
  const BATCH = 80;
  /** Days a figure is kept before it is read again: OpenAlex recounts citations over weeks. */
  const KEEP_DAYS = 30;
  const FIELDS = "id,doi,ids,publication_year,type,fwci,cited_by_count,citation_normalized_percentile,is_retracted";
  const PREPRINT_DOI = /^10\.(48550\/arxiv|1101\/(?:\d{4}\.\d{2}\.\d{2}|\d{5,6}$)|64898\/|21203\/rs\.|2139\/ssrn|26434\/chemrxiv|31234\/osf|31219\/osf|20944\/preprints|36227\/techrxiv)/;

  const cleanDoi = (raw) => {
    let s = String(raw || "").trim();
    try { s = decodeURIComponent(s); } catch (e) { /* a stray % is part of the text */ }
    const m = s.match(/10\.\d{4,9}\/\S+/);
    if (!m) return null;
    let doi = m[0].toLowerCase().replace(/[.,;]+$/, "");
    // A bracket is part of the DOI only when it closes one the DOI opened.
    while (/[)\]]$/.test(doi)) {
      const close = doi.slice(-1);
      const open = close === ")" ? "(" : "[";
      if (doi.split(open).length >= doi.split(close).length) break;
      doi = doi.slice(0, -1);
    }
    return doi;
  };

  const ARXIV = "(\\d{4}\\.\\d{4,5}|[a-z-]+(?:\\.[a-z]{2})?\\/\\d{7})(?:v\\d+)?";
  const arxivDoi = (id) => `10.48550/arxiv.${id.toLowerCase()}`;

  /**
   * The one identifier an item is looked up by: "doi:..." or "pmid:...". The DOI field first, then what the Extra field
   * states, then an arXiv number, then an address that is a DOI link.
   */
  const identify = ({ doi, url, extra, archiveID } = {}) => {
    const own = cleanDoi(doi);
    if (own) return `doi:${own}`;
    const x = String(extra || "");
    const said = x.match(/^\s*DOI\s*:\s*(\S+)/im);
    const saidDoi = said && cleanDoi(said[1]);
    if (saidDoi) return `doi:${saidDoi}`;
    const inArchive = String(archiveID || "").match(new RegExp(`^\\s*(?:arxiv\\s*:\\s*)${ARXIV}`, "i"));
    const inExtra = x.match(new RegExp(`^\\s*arxiv\\s*:\\s*${ARXIV}`, "im"));
    const inUrl = String(url || "").match(new RegExp(`arxiv\\.org\\/(?:abs|pdf|html)\\/${ARXIV}`, "i"));
    const arxiv = inArchive || inExtra || inUrl;
    if (arxiv) return `doi:${arxivDoi(arxiv[1])}`;
    const link = String(url || "").match(/^https?:\/\/(?:dx\.)?doi\.org\/(.+)$/i);
    const linkDoi = link && cleanDoi(link[1]);
    if (linkDoi) return `doi:${linkDoi}`;
    const pmid = x.match(/^\s*PMID\s*:\s*(\d{4,9})/im);
    if (pmid) return `pmid:${pmid[1]}`;
    return null;
  };

  /** A comma or an upright bar parts values in OpenAlex's filter, so an identifier holding one is read by itself. */
  const batchable = (key) => !/[,|]/.test(key);

  /** Identifiers in groups one call can hold: DOIs and PubMed numbers apart, since each has its own filter. */
  const batches = (keys, size = BATCH) => {
    const out = [];
    for (const kind of ["doi:", "pmid:"]) {
      const own = keys.filter((k) => k.startsWith(kind) && batchable(k));
      for (let i = 0; i < own.length; i += size) out.push(own.slice(i, i + size));
    }
    for (const k of keys) if (!batchable(k)) out.push([k]);
    return out;
  };

  const withKey = (address, apiKey) => (apiKey ? `${address}&api_key=${encodeURIComponent(apiKey)}` : address);

  const batchAddress = (keys, apiKey) => {
    const kind = keys[0].startsWith("pmid:") ? "pmid" : "doi";
    const values = keys.map((k) => encodeURIComponent(k.slice(kind.length + 1))).join("|");
    return withKey(`${API}/works?filter=${kind}:${values}&per_page=100&select=${FIELDS}`, apiKey);
  };

  const singleAddress = (key, apiKey, fields = FIELDS) => {
    const id = key.startsWith("pmid:") ? key : key.startsWith("doi:") ? `https://doi.org/${encodeURIComponent(key.slice(4))}` : key;
    return withKey(`${API}/works/${id}?select=${fields}`, apiKey);
  };

  const countAddress = (work, authors, apiKey) =>
    withKey(`${API}/works?filter=cites:${work}${authors ? `,authorships.author.id:${authors.join("|")}` : ""}&per_page=1&select=id`, apiKey);

  const tail = (address) => String(address || "").split("/").pop();
  const doiOf = (work) => (work.doi ? cleanDoi(work.doi) : null);

  /** A work's figures as the plugin keeps them: short names, since a library may hold tens of thousands. */
  const figures = (work, day) => {
    const p = work.citation_normalized_percentile;
    return {
      w: tail(work.id),
      f: typeof work.fwci === "number" ? work.fwci : null,
      p: p && typeof p.value === "number" ? p.value : null,
      t: p && p.is_in_top_1_percent ? 1 : p && p.is_in_top_10_percent ? 10 : 0,
      c: typeof work.cited_by_count === "number" ? work.cited_by_count : null,
      r: work.is_retracted ? 1 : 0,
      d: doiOf(work),
      at: day,
    };
  };

  /** Which asked-for identifier each returned work answers: its DOI, its arXiv number, or its PubMed number. */
  const match = (keys, works, day) => {
    const asked = new Set(keys);
    const found = new Map();
    for (const work of works) {
      const names = [];
      const doi = doiOf(work);
      if (doi) names.push(`doi:${doi}`);
      if (work.ids && work.ids.arxiv) names.push(`doi:${arxivDoi(String(work.ids.arxiv).replace(/^.*\/abs\//, ""))}`);
      if (work.ids && work.ids.pmid) names.push(`pmid:${tail(work.ids.pmid)}`);
      for (const name of names) if (asked.has(name) && !found.has(name)) found.set(name, figures(work, day));
    }
    return found;
  };

  const today = (now = Date.now()) => Math.floor(now / 86400000);
  const stale = (record, day = today()) => !record || day - (record.at || 0) >= KEEP_DAYS;

  /**
   * The text a column is sorted by. Zotero compares it as text and puts an empty one first when the largest are on top,
   * so a paper with no figure reads "0" and every figure starts with "1" and has the same length.
   */
  const sortable = (value) => (value == null ? "0" : (1e9 + Math.max(0, value)).toFixed(3));

  const fwciText = (f) => (f == null ? "" : f >= 100 ? String(Math.round(f)) : f.toFixed(2));
  const grouped = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

  /** The hour the allowance is back, on the reader's own clock ("14:20", or "Thu 14:20" when that is another day). */
  const hourOf = (ms, locale, now = Date.now()) => {
    const at = new Date(ms);
    const how = { hour: "2-digit", minute: "2-digit" };
    if (at.toDateString() !== new Date(now).toDateString()) how.weekday = "short";
    try { return at.toLocaleString(locale || undefined, how); } catch (e) { return at.toLocaleString(undefined, how); }
  };

  /** A published version of an item saved as a preprint: the DOI OpenAlex now files the same work under. */
  const publishedAs = (key, record) => {
    if (!record || !record.d || !key.startsWith("doi:")) return null;
    const own = key.slice(4);
    return record.d !== own && PREPRINT_DOI.test(own) && !PREPRINT_DOI.test(record.d) ? record.d : null;
  };

  const csvCell = (v) => {
    const s = v == null ? "" : String(v);
    // A cell a spreadsheet would run as a formula is kept as text.
    const safe = /^[=+@\t\r]/.test(s) || /^-[^\d]/.test(s) ? `'${s}` : s;
    return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  const csv = (rows) => "\ufeff" + rows.map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";

  return {
    BATCH, KEEP_DAYS, cleanDoi, identify, batchable, batches, batchAddress, singleAddress, countAddress, figures, match,
    today, stale, sortable, fwciText, grouped, hourOf, publishedAs, csv, tail,
  };
})();
if (typeof module !== "undefined") module.exports = FwciLib;
