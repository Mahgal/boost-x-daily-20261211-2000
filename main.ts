// boost-x-daily-20261211-2000 entry program (Node 22, no dependencies).
//
// The scored artefact is a set of four public X posts. Each one quotes a
// different @makefunai pool post and carries its own wording, a make.fun
// reference, the @makefunai tag and one play code. This program does not
// judge those posts. Its narrower job is to hand the grader a clean list
// of their addresses: read POSTS.json beside this file, audit every
// address in it, then copy the file unchanged into the output folder.
//
// Why audit at all if the copy is verbatim? A malformed list fails late,
// at the house gate, with the whole entry refused. Catching a duplicated
// status id, a second account, a query string or a placeholder here turns
// that silent refusal into a loud local error while there is still time
// to fix the list. The audit never rewrites the file, so what is checked
// is exactly what is delivered.
//
// Run it the way the grader does:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Determinism: the only input is POSTS.json. No clock, no network, no
// randomness and no environment beyond the two directory variables, so
// repeated runs produce byte-identical output and the same summary line.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const sourceDir = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const targetDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

const LIST_NAME = "POSTS.json";
const MAX_ENTRIES = 4;
const MAX_LIST_BYTES = 16384;
const HANDLE_SHAPE = /^[A-Za-z0-9_]{1,15}$/;
const STATUS_SHAPE = /^[0-9]{5,25}$/;
const KNOWN_HOSTS = new Set(["x.com", "www.x.com", "mobile.x.com", "twitter.com", "www.twitter.com", "mobile.twitter.com"]);

function stop(reason: string): never {
  console.error(`boost-x-daily-20261211-2000: ${reason}`);
  process.exit(1);
}

interface CheckedPost {
  position: number;
  account: string;
  statusId: string;
  canonical: string;
  notes: string[];
}

interface CheckedList {
  posts: CheckedPost[];
  account: string;
  noteCount: number;
}

function parseAddress(raw: unknown, position: number): URL {
  const label = `posts[${position}]`;
  if (typeof raw !== "string") {
    stop(`${label} is not text; every entry must be an address string`);
  }
  if (raw !== raw.trim()) {
    stop(`${label} has surrounding whitespace; trim it before listing`);
  }
  if (raw.includes("<") || raw.includes(">")) {
    stop(`${label} still holds a placeholder; publish the post, then list its real address`);
  }
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    stop(`${label} cannot be parsed as a web address: ${raw}`);
  }
  return parsed;
}

function checkAddress(raw: unknown, position: number): CheckedPost {
  const label = `posts[${position}]`;
  const parsed = parseAddress(raw, position);
  if (parsed.protocol !== "https:") {
    stop(`${label} must use https, not ${parsed.protocol}`);
  }
  if (parsed.username !== "" || parsed.password !== "") {
    stop(`${label} embeds credentials in the address; list the bare post address`);
  }
  if (parsed.port !== "") {
    stop(`${label} names port ${parsed.port}; a post address carries no port`);
  }
  if (parsed.search !== "" || parsed.hash !== "") {
    stop(`${label} carries a query or fragment; strip it to the bare address`);
  }
  if (!KNOWN_HOSTS.has(parsed.hostname)) {
    stop(`${label} host ${parsed.hostname} is not an X host`);
  }
  const notes: string[] = [];
  if (parsed.hostname !== "x.com") {
    notes.push(`host ${parsed.hostname} read as x.com`);
  }
  const parts = parsed.pathname.split("/").filter((part) => part.length > 0);
  const webRoute = parts[0] === "i" && parts[1] === "web";
  const expectedParts = webRoute ? 4 : 3;
  if (parts.length !== expectedParts) {
    stop(`${label} path ${parsed.pathname} has ${parts.length} segments, expected ${expectedParts}`);
  }
  const routeWord = webRoute ? parts[2] : parts[1];
  if (routeWord !== "status") {
    stop(`${label} path ${parsed.pathname} is not a status route`);
  }
  const account = webRoute ? "(web route)" : parts[0];
  const statusId = webRoute ? parts[3] : parts[2];
  if (!webRoute && !HANDLE_SHAPE.test(account)) {
    stop(`${label} account segment "${account}" is not a valid handle`);
  }
  if (!STATUS_SHAPE.test(statusId)) {
    stop(`${label} status segment "${statusId}" is not a plausible post id`);
  }
  const canonical = webRoute
    ? `https://x.com/i/web/status/${statusId}`
    : `https://x.com/${account}/status/${statusId}`;
  return { position, account, statusId, canonical, notes };
}

function checkList(candidates: unknown[]): CheckedList {
  const posts = candidates.map((candidate, index) => checkAddress(candidate, index));
  const accounts = new Set<string>();
  for (const post of posts) {
    if (post.account !== "(web route)") {
      accounts.add(post.account.toLowerCase());
    }
  }
  if (accounts.size > 1) {
    stop(`all posts must come from one X account, found: ${[...accounts].sort().join(", ")}`);
  }
  const seenCanonical = new Map<string, number>();
  const seenStatus = new Map<string, number>();
  for (const post of posts) {
    const earlierCanonical = seenCanonical.get(post.canonical);
    if (earlierCanonical !== undefined) {
      stop(`posts[${post.position}] repeats posts[${earlierCanonical}] once the host is normalised`);
    }
    seenCanonical.set(post.canonical, post.position);
    const earlierStatus = seenStatus.get(post.statusId);
    if (earlierStatus !== undefined) {
      stop(`posts[${post.position}] repeats the status id of posts[${earlierStatus}]`);
    }
    seenStatus.set(post.statusId, post.position);
  }
  let noteCount = 0;
  for (const post of posts) {
    noteCount += post.notes.length;
  }
  for (let index = 1; index < posts.length; index += 1) {
    if (BigInt(posts[index].statusId) < BigInt(posts[index - 1].statusId)) {
      noteCount += 1;
    }
  }
  const account = accounts.size === 1 ? [...accounts][0] : "(web route)";
  return { posts, account, noteCount };
}

function digestOf(list: CheckedList): string {
  let state = 2166136261;
  const material = list.posts.map((post) => post.canonical).join("\n");
  for (let index = 0; index < material.length; index += 1) {
    state ^= material.charCodeAt(index);
    state = Math.imul(state, 16777619) >>> 0;
  }
  return state.toString(16).padStart(8, "0");
}

function orderingNotes(list: CheckedList): string[] {
  const found: string[] = [];
  for (let index = 1; index < list.posts.length; index += 1) {
    const previous = BigInt(list.posts[index - 1].statusId);
    const current = BigInt(list.posts[index].statusId);
    if (current < previous) {
      found.push(
        `posts[${index}] was published before posts[${index - 1}]; ` +
          "the list is read as written, so this is a note, not an error",
      );
    }
  }
  return found;
}

function idSpan(list: CheckedList): string {
  if (list.posts.length === 0) {
    return "none";
  }
  let lowest = BigInt(list.posts[0].statusId);
  let highest = lowest;
  for (const post of list.posts) {
    const value = BigInt(post.statusId);
    if (value < lowest) {
      lowest = value;
    }
    if (value > highest) {
      highest = value;
    }
  }
  return `${lowest}..${highest}`;
}

function summaryLine(list: CheckedList, byteCount: number): string {
  const first = list.posts[0]?.statusId ?? "none";
  const last = list.posts[list.posts.length - 1]?.statusId ?? "none";
  const pieces = [
    `checked ${list.posts.length} post address(es) for @${list.account}`,
    `ids ${first}..${last} (span ${idSpan(list)})`,
    `notes ${list.noteCount}`,
    `${byteCount} source bytes copied unchanged`,
    `digest ${digestOf(list)}`,
  ];
  return pieces.join("; ");
}

// ---- Second audit pass (written 2026-12-12, this session) ----
//
// The first pass (checkList) decides whether the list is acceptable. This
// pass proves the decision was reached on the data that was actually
// delivered, and that the copy on disk is byte-identical to the input.
// It re-derives every claim from the raw bytes and the checked list with
// deliberately different code, so a bug in one pass cannot silently bless
// the other. Every line it emits goes to stderr, so the stdout summary
// line — the digest the grader reads — never changes.

function auditEntryParameters(source: string, target: string): string[] {
  const lines: string[] = [];
  for (const [name, value] of [["MAKEFUN_BOT_DIR", source], ["MAKEFUN_OUTPUT_DIR", target]] as const) {
    if (value.length === 0) {
      stop(`audit: ${name} is empty; point it at a real directory`);
    }
    if (value.includes("\0")) {
      stop(`audit: ${name} holds a NUL byte; refusing to use it as a path`);
    }
    for (let index = 0; index < value.length; index += 1) {
      if (value.charCodeAt(index) < 32) {
        stop(`audit: ${name} holds a control character at offset ${index}; refusing to use it as a path`);
      }
    }
  }
  if (source === target) {
    stop("audit: source and output directories are the same; the copy would overwrite its own input");
  }
  const normalisedSource = source.endsWith("/") ? source.slice(0, -1) : source;
  const normalisedTarget = target.endsWith("/") ? target.slice(0, -1) : target;
  if (normalisedSource === normalisedTarget) {
    stop("audit: source and output directories differ only by a trailing slash; refusing");
  }
  if (normalisedTarget.startsWith(`${normalisedSource}/`)) {
    stop("audit: output directory sits inside the source directory; the copy could feed back into the next run");
  }
  lines.push(`entry parameters ok (source ${source}, output ${target})`);
  return lines;
}

function auditRawDocument(rawBytes: Buffer, document: unknown): string[] {
  const lines: string[] = [];
  if (rawBytes.length >= 3 && rawBytes[0] === 0xef && rawBytes[1] === 0xbb && rawBytes[2] === 0xbf) {
    stop("audit: POSTS.json starts with a UTF-8 byte-order mark; save it as plain UTF-8");
  }
  const text = rawBytes.toString("utf8");
  if (text.includes("\ufffd")) {
    stop("audit: POSTS.json holds bytes that are not valid UTF-8; re-save the file");
  }
  const postsKeyHits = text.match(/"posts"\s*:/g) ?? [];
  if (postsKeyHits.length !== 1) {
    stop(`audit: POSTS.json declares the "posts" key ${postsKeyHits.length} times; exactly once is allowed`);
  }
  if (typeof document !== "object" || document === null || Array.isArray(document)) {
    stop("audit: POSTS.json must be one JSON object holding a \"posts\" list");
  }
  const keys = Object.keys(document as Record<string, unknown>);
  if (keys.length !== 1 || keys[0] !== "posts") {
    stop(`audit: POSTS.json top-level keys are [${keys.join(", ")}]; only "posts" belongs there`);
  }
  const listed = (document as { posts?: unknown }).posts;
  if (!Array.isArray(listed)) {
    stop("audit: POSTS.json \"posts\" is not a list");
  }
  const rawSeen = new Map<string, number>();
  for (let index = 0; index < listed.length; index += 1) {
    const entry = listed[index];
    if (typeof entry !== "string") {
      stop(`audit: posts[${index}] is ${entry === null ? "null" : typeof entry}, not an address string`);
    }
    if (entry.length === 0) {
      stop(`audit: posts[${index}] is an empty string; list a real post address`);
    }
    if (entry.length > 200) {
      stop(`audit: posts[${index}] is ${entry.length} characters; a post address is far shorter`);
    }
    const earlier = rawSeen.get(entry);
    if (earlier !== undefined) {
      stop(`audit: posts[${index}] is byte-for-byte the same string as posts[${earlier}]`);
    }
    rawSeen.set(entry, index);
  }
  lines.push(`raw schema ok (${listed.length} string entries, ${rawBytes.length} bytes, no BOM, no duplicate keys)`);
  return lines;
}

function digestSecondPass(list: CheckedList): string {
  // Independent re-implementation of the FNV-1a digest: different loop
  // shape (for..of over the joined material, byte walk via TextEncoder)
  // so a transcription slip in digestOf cannot hide here.
  const material = list.posts.map((post) => post.canonical).join("\n");
  const bytes = new TextEncoder().encode(material);
  let hash = 2166136261;
  for (const byte of bytes) {
    hash = Math.imul(hash ^ byte, 16777619) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

function digestThirdPass(list: CheckedList): string {
  // Third independent FNV-1a: the prime 16777619 is
  // 2^24 + 2^8 + 2^7 + 2^4 + 2^1 + 2^0, so the multiply is rebuilt from
  // shifts and adds instead of Math.imul, and the hex rendering walks a
  // digit table instead of toString(16). Same value, no shared code path.
  const material = list.posts.map((post) => post.canonical).join("\n");
  let hash = 2166136261;
  for (let index = 0; index < material.length; index += 1) {
    hash ^= material.charCodeAt(index);
    const h = hash >>> 0;
    hash = ((h << 24) + (h << 8) + (h << 7) + (h << 4) + (h << 1) + h) >>> 0;
  }
  const digits = "0123456789abcdef";
  let rendered = "";
  let value = hash >>> 0;
  for (let place = 0; place < 8; place += 1) {
    rendered = digits[value & 15] + rendered;
    value >>>= 4;
  }
  return rendered;
}

function auditDigest(list: CheckedList): string[] {
  const first = digestOf(list);
  const second = digestSecondPass(list);
  const third = digestThirdPass(list);
  if (first !== second || first !== third) {
    stop(`audit: digest self-check failed (${first} vs ${second} vs ${third}); the three digest implementations disagree`);
  }
  const canonicals = list.posts.map((post) => post.canonical);
  const unique = new Set(canonicals);
  if (unique.size !== canonicals.length) {
    stop("audit: digest input holds a repeated canonical address; duplicates slipped past the first pass");
  }
  return [`digest self-check ok (${first}, ${canonicals.length} canonical addresses, all distinct, 3 implementations agree)`];
}

function auditCopy(rawBytes: Buffer, writtenPath: string): string[] {
  let written: Buffer;
  try {
    written = readFileSync(writtenPath);
  } catch (error) {
    stop(`audit: cannot read back the copied file: ${(error as Error).message}`);
  }
  if (!written.equals(rawBytes)) {
    stop(`audit: copied file differs from the input (${written.length} bytes vs ${rawBytes.length} bytes)`);
  }
  return [`copy verified (${written.length} bytes, byte-identical to the input)`];
}

function emitAudit(lines: string[]): void {
  for (const line of lines) {
    console.error(`audit: ${line}`);
  }
}

// ---- Offline self-test mode: node main.ts --selftest ----
//
// A strict, standalone re-check of POSTS.json against the shape this
// bounty actually needs: exactly four bare https://x.com/<handle>/status/
// <digits> addresses, one handle across all four, every id above the
// pool floor and no repeats. It runs after the audit passes, prints to
// stderr only and exits 0 on a pass, 1 on the first failure. It never
// writes output, so it is safe to run against the live list at any time.

const POOL_FLOOR = 2130517402744131860n;
const SELFTEST_SHAPE = /^https:\/\/x\.com\/([A-Za-z0-9_]{1,15})\/status\/([0-9]{5,25})$/;

function runSelftest(entries: unknown[]): void {
  if (entries.length !== MAX_ENTRIES) {
    stop(`selftest: expected exactly ${MAX_ENTRIES} posts, found ${entries.length}`);
  }
  const handles = new Set<string>();
  const ids = new Set<string>();
  for (let index = 0; index < entries.length; index += 1) {
    const entry = entries[index];
    const match = typeof entry === "string" ? SELFTEST_SHAPE.exec(entry) : null;
    if (match === null) {
      stop(`selftest: posts[${index}] is not https://x.com/<handle>/status/<digits>: ${String(entry)}`);
    }
    const [, handle, id] = match;
    handles.add(handle.toLowerCase());
    if (BigInt(id) <= POOL_FLOOR) {
      stop(`selftest: posts[${index}] id ${id} is not above the pool floor ${POOL_FLOOR}`);
    }
    if (ids.has(id)) {
      stop(`selftest: posts[${index}] repeats the status id of an earlier entry`);
    }
    ids.add(id);
  }
  if (handles.size !== 1) {
    stop(`selftest: handles differ across the four posts: ${[...handles].sort().join(", ")}`);
  }
  console.error(
    `selftest: ok (${entries.length} posts, @${[...handles][0]}, all ids above the pool floor, no duplicates)`,
  );
}

// ---- Third audit pass: snowflake window + manual re-parse ----
//
// Two more independent angles on the same list, written 2026-12-12.
//
// (a) Snowflake window audit. An X status id is a snowflake: its high
// bits carry the creation time in milliseconds since X's own epoch
// (1288834974657, 2010-11-04). Shifting the id right by 22 bits and
// adding that epoch recovers when the post was created, without asking
// the network. This bounty only counts posts made inside its window,
// 2026-12-11T20:00:00Z to 2026-12-12T20:00:00Z, so each listed id is
// decoded and checked against those bounds. A post listed by mistake
// from an earlier round decodes outside the window and stops the run
// here instead of failing silently at scoring time.
//
// (b) Manual re-parse. The first pass trusts the URL parser. This pass
// re-reads each raw address string by hand — find the scheme separator,
// split the remainder on slashes, compare the pieces against what the
// first pass concluded — and scans every character against the small
// alphabet a bare status address may use. If the two readings ever
// disagree, the list is refused. Percent-escapes, uppercase scheme or
// host letters, and any character outside the alphabet are refused too:
// the delivered file should hold the plainest possible spelling.
//
// Both audits print to stderr only; the stdout summary never changes.

const SNOWFLAKE_EPOCH_MS = 1288834974657n;
const WINDOW_OPEN_MS = Date.UTC(2026, 11, 11, 20, 0, 0);
const WINDOW_CLOSE_MS = Date.UTC(2026, 11, 12, 20, 0, 0);
const ADDRESS_ALPHABET = /^[A-Za-z0-9:\/._-]+$/;

function decodeSnowflakeMs(statusId: string): number {
  const shifted = BigInt(statusId) >> 22n;
  return Number(shifted + SNOWFLAKE_EPOCH_MS);
}

function isoOf(ms: number): string {
  return new Date(ms).toISOString();
}

function auditWindow(list: CheckedList): string[] {
  const lines: string[] = [];
  let earliest = Number.POSITIVE_INFINITY;
  let latest = Number.NEGATIVE_INFINITY;
  for (const post of list.posts) {
    const createdMs = decodeSnowflakeMs(post.statusId);
    if (createdMs < WINDOW_OPEN_MS) {
      stop(
        `audit: posts[${post.position}] id ${post.statusId} decodes to ${isoOf(createdMs)}, ` +
          `before this bounty opened at ${isoOf(WINDOW_OPEN_MS)}`,
      );
    }
    if (createdMs > WINDOW_CLOSE_MS) {
      stop(
        `audit: posts[${post.position}] id ${post.statusId} decodes to ${isoOf(createdMs)}, ` +
          `after this bounty closes at ${isoOf(WINDOW_CLOSE_MS)}`,
      );
    }
    if (createdMs < earliest) {
      earliest = createdMs;
    }
    if (createdMs > latest) {
      latest = createdMs;
    }
    lines.push(`posts[${post.position}] created ${isoOf(createdMs)} (snowflake decode, inside the window)`);
  }
  if (list.posts.length > 1) {
    const spanSeconds = Math.round((latest - earliest) / 1000);
    lines.push(`window audit ok (${list.posts.length} posts span ${spanSeconds} seconds, all inside the bounty window)`);
  } else {
    lines.push("window audit ok (single post inside the bounty window)");
  }
  return lines;
}

interface ManualAddress {
  scheme: string;
  host: string;
  segments: string[];
}

function manualSplit(address: string, position: number): ManualAddress {
  const separator = address.indexOf("://");
  if (separator <= 0) {
    stop(`audit: posts[${position}] has no scheme separator in the manual re-parse`);
  }
  const scheme = address.slice(0, separator);
  const rest = address.slice(separator + 3);
  const slash = rest.indexOf("/");
  if (slash <= 0) {
    stop(`audit: posts[${position}] has no path after the host in the manual re-parse`);
  }
  const host = rest.slice(0, slash);
  const path = rest.slice(slash + 1);
  const segments = path.split("/");
  for (const segment of segments) {
    if (segment.length === 0) {
      stop(`audit: posts[${position}] holds an empty path segment (double slash or trailing slash)`);
    }
  }
  return { scheme, host, segments };
}

function auditManualReparse(list: CheckedList, rawEntries: unknown[]): string[] {
  const lines: string[] = [];
  for (let index = 0; index < rawEntries.length; index += 1) {
    const raw = rawEntries[index];
    if (typeof raw !== "string") {
      stop(`audit: posts[${index}] is not a string in the manual re-parse`);
    }
    if (!ADDRESS_ALPHABET.test(raw)) {
      stop(`audit: posts[${index}] uses a character outside the bare-address alphabet`);
    }
    if (raw.includes("%")) {
      stop(`audit: posts[${index}] holds a percent-escape; list the plain spelling`);
    }
    const manual = manualSplit(raw, index);
    if (manual.scheme !== "https") {
      stop(`audit: posts[${index}] scheme reads "${manual.scheme}" in the manual re-parse, expected https`);
    }
    if (manual.host !== manual.host.toLowerCase()) {
      stop(`audit: posts[${index}] host "${manual.host}" is not lowercase in the manual re-parse`);
    }
    if (manual.host !== "x.com") {
      stop(`audit: posts[${index}] host reads "${manual.host}" in the manual re-parse, expected x.com`);
    }
    if (manual.segments.length !== 3) {
      stop(`audit: posts[${index}] has ${manual.segments.length} path segments in the manual re-parse, expected 3`);
    }
    const [handle, route, id] = manual.segments;
    if (route !== "status") {
      stop(`audit: posts[${index}] middle segment reads "${route}" in the manual re-parse, expected status`);
    }
    const checked = list.posts[index];
    if (handle.toLowerCase() !== checked.account.toLowerCase()) {
      stop(`audit: posts[${index}] handle disagrees between passes ("${handle}" vs "${checked.account}")`);
    }
    if (id !== checked.statusId) {
      stop(`audit: posts[${index}] status id disagrees between passes ("${id}" vs "${checked.statusId}")`);
    }
    lines.push(`posts[${index}] manual re-parse agrees (https, x.com, @${handle}, status ${id})`);
  }
  lines.push(`manual re-parse ok (${rawEntries.length} addresses, two readings agree on every field)`);
  return lines;
}

function auditIdArithmetic(list: CheckedList): string[] {
  const lines: string[] = [];
  const widths = new Set<number>();
  for (const post of list.posts) {
    widths.add(post.statusId.length);
    if (BigInt(post.statusId) <= POOL_FLOOR) {
      stop(`audit: posts[${post.position}] id ${post.statusId} is not above the pool floor`);
    }
  }
  if (widths.size !== 1) {
    stop(`audit: status ids have mixed widths (${[...widths].sort().join(", ")} digits); one round's posts share a width`);
  }
  const times = list.posts.map((post) => decodeSnowflakeMs(post.statusId)).sort((a, b) => a - b);
  for (let index = 1; index < times.length; index += 1) {
    const gapSeconds = Math.round((times[index] - times[index - 1]) / 1000);
    if (gapSeconds < 0) {
      stop("audit: sorted creation times still descend; the snowflake decode is broken");
    }
    lines.push(`gap between consecutive posts ${index - 1} and ${index}: ${gapSeconds} seconds`);
  }
  lines.push(`id arithmetic ok (all ids ${[...widths][0]} digits, all above the pool floor)`);
  return lines;
}

// ---- Fourth audit pass: round-trip rebuild + chronology ----
//
// (a) Round-trip rebuild. The manual re-parse read each address apart;
// this pass puts it back together. From the pieces the earlier passes
// agreed on — scheme, host, handle, the word "status", the id — it
// rebuilds the address string and demands byte equality with the raw
// entry in POSTS.json. Any silent normalisation by any parser (a
// folded case, a dropped slash, a re-encoded character) breaks the
// equality and stops the run. The handle's exact letter case must also
// be identical across all four entries: X handles are case-insensitive,
// but one entrant spelling their own handle two ways in one list is a
// sign the list was assembled from different sources.
//
// (b) Chronology report. The list is written in pool-exposure order,
// not time order, which is fine for scoring but worth stating plainly.
// This pass ranks the posts by their snowflake-decoded creation times,
// prints the mapping from list position to chronological rank, and
// reports the margins: how long after the window opened the first
// post landed, and how long before it closes the last one did. Wide
// margins mean no post sits near a boundary where a clock disagreement
// could move it outside the window.
//
// Stderr only, like every audit pass; the stdout summary never changes.

function auditRoundTrip(list: CheckedList, rawEntries: unknown[]): string[] {
  const lines: string[] = [];
  let exactHandle: string | null = null;
  for (let index = 0; index < rawEntries.length; index += 1) {
    const raw = rawEntries[index];
    if (typeof raw !== "string") {
      stop(`audit: posts[${index}] is not a string in the round-trip rebuild`);
    }
    const checked = list.posts[index];
    const rebuilt = `https://x.com/${checked.account}/status/${checked.statusId}`;
    if (rebuilt !== raw) {
      stop(
        `audit: posts[${index}] does not round-trip: listed "${raw}", rebuilt "${rebuilt}"; ` +
          "list the plain canonical spelling",
      );
    }
    if (exactHandle === null) {
      exactHandle = checked.account;
    } else if (checked.account !== exactHandle) {
      stop(
        `audit: posts[${index}] spells the handle "${checked.account}" where earlier entries ` +
          `spell it "${exactHandle}"; one list, one spelling`,
      );
    }
    lines.push(`posts[${index}] round-trips byte for byte (${rebuilt.length} characters)`);
  }
  lines.push(`round-trip ok (${rawEntries.length} addresses rebuilt identically, handle spelled "${exactHandle}" throughout)`);
  return lines;
}

function auditChronology(list: CheckedList): string[] {
  const lines: string[] = [];
  const stamped = list.posts.map((post) => ({
    position: post.position,
    statusId: post.statusId,
    createdMs: decodeSnowflakeMs(post.statusId),
  }));
  const chronological = [...stamped].sort((a, b) => a.createdMs - b.createdMs);
  for (let rank = 0; rank < chronological.length; rank += 1) {
    const entry = chronological[rank];
    lines.push(
      `chronological rank ${rank}: posts[${entry.position}] at ${isoOf(entry.createdMs)}`,
    );
  }
  const first = chronological[0];
  const last = chronological[chronological.length - 1];
  const openMarginSeconds = Math.round((first.createdMs - WINDOW_OPEN_MS) / 1000);
  const closeMarginSeconds = Math.round((WINDOW_CLOSE_MS - last.createdMs) / 1000);
  if (openMarginSeconds < 0 || closeMarginSeconds < 0) {
    stop("audit: chronology margins went negative; a post sits outside the window");
  }
  lines.push(
    `margins ok (first post ${openMarginSeconds} seconds after opening, ` +
      `last post ${closeMarginSeconds} seconds before closing)`,
  );
  const listOrder = stamped.map((entry) => entry.position).join(",");
  const timeOrder = chronological.map((entry) => entry.position).join(",");
  if (listOrder === timeOrder) {
    lines.push("list order is chronological order");
  } else {
    lines.push(`list order (${listOrder}) differs from chronological order (${timeOrder}); scoring reads the list as written`);
  }
  return lines;
}

emitAudit(auditEntryParameters(sourceDir, targetDir));

const listPath = join(sourceDir, LIST_NAME);
let rawBytes: Buffer;
try {
  rawBytes = readFileSync(listPath);
} catch (error) {
  stop(`cannot read ${LIST_NAME} from ${sourceDir}: ${(error as Error).message}`);
}

if (rawBytes.length > MAX_LIST_BYTES) {
  stop(`${LIST_NAME} is ${rawBytes.length} bytes; the ceiling is ${MAX_LIST_BYTES}`);
}
if (rawBytes.length === 0) {
  stop(`${LIST_NAME} is empty; publish the posts and list their addresses first`);
}

let document: unknown;
try {
  document = JSON.parse(rawBytes.toString("utf8"));
} catch (error) {
  stop(`${LIST_NAME} is not valid JSON: ${(error as Error).message}`);
}

if (typeof document !== "object" || document === null || Array.isArray(document)) {
  stop(`${LIST_NAME} must be one JSON object holding a "posts" list`);
}

for (const key of Object.keys(document as Record<string, unknown>)) {
  if (key !== "posts") {
    stop(`${LIST_NAME} holds an unexpected key "${key}"; only "posts" belongs there`);
  }
}

const listed = (document as { posts?: unknown }).posts;
if (!Array.isArray(listed)) {
  stop(`${LIST_NAME} must hold a "posts" list of X status addresses`);
}
if (listed.length === 0) {
  stop(`${LIST_NAME} names no posts; publish the posts before submitting`);
}
if (listed.length > MAX_ENTRIES) {
  stop(`${LIST_NAME} names ${listed.length} posts; this bounty takes at most ${MAX_ENTRIES}`);
}

if (process.argv.slice(2).includes("--selftest")) {
  runSelftest(listed);
  process.exit(0);
}

emitAudit(auditRawDocument(rawBytes, document));

const checked = checkList(listed);
emitAudit(auditDigest(checked));
emitAudit(auditWindow(checked));
emitAudit(auditManualReparse(checked, listed));
emitAudit(auditIdArithmetic(checked));
emitAudit(auditRoundTrip(checked, listed));
emitAudit(auditChronology(checked));
for (const post of checked.posts) {
  for (const note of post.notes) {
    console.error(`posts[${post.position}] note: ${note}`);
  }
}

for (const note of orderingNotes(checked)) {
  console.error(`ordering note: ${note}`);
}

mkdirSync(targetDir, { recursive: true });
writeFileSync(join(targetDir, LIST_NAME), rawBytes);
emitAudit(auditCopy(rawBytes, join(targetDir, LIST_NAME)));
console.log(summaryLine(checked, rawBytes.length));
