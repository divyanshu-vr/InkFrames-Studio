// Shared by every render tool of the film engine.
// 1. ONE GPU QUEUE: a lock directory under remotion-tmp that every still and clip takes before it touches the graphics
//    card, so parallel agents never render at once (two browsers on one card gave white or black frames before).
//      remotion-tmp/film-gpu.lock/  (mkdir is atomic: whoever creates it holds it; the holder touches it every 10 s;
//      a lock not touched for STALE_S is dead and the next waiter takes it over)
// 2. THE FAST GRAPHICS CARD: a laptop has two, and Chrome takes the slow one unless told otherwise when it starts.
// 3. A film-only copy of public/, so a bundle copies one film's files and not all of them.
import cp from "node:child_process";
import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import path from "node:path";

// Remotion has no option for extra browser switches, so this one is added where the browser is started
const spawn0 = cp.spawn;
cp.spawn = (file, args, opt) => spawn0(file, /chrom|headless/i.test(String(file)) && Array.isArray(args) ? [...args, "--force_high_performance_gpu"] : args, opt);
syncBuiltinESMExports();

export const TMP = decodeURIComponent(new URL("../remotion-tmp", import.meta.url).pathname).replace(/^\/(?=[A-Za-z]:)/, "");
export const LOCK = TMP + "/film-gpu.lock";
export const STALE_S = 120;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const age = () => { try { return (Date.now() - fs.statSync(LOCK).mtimeMs) / 1000; } catch { return null; } };
const owner = () => { try { return JSON.parse(fs.readFileSync(LOCK + "/owner.json", "utf-8")); } catch { return {}; } };

/** take the GPU queue (waits its turn; prints who holds it every 20 s). Returns release(). what = a short label. */
export const gpuLock = async (what, { quiet = false, maxWaitS = 3600 } = {}) => {
  fs.mkdirSync(TMP, { recursive: true });
  const t0 = Date.now();
  let told = 0;
  for (;;) {
    try { fs.mkdirSync(LOCK); break; } catch (e) {
      if (e.code !== "EEXIST") throw e;
      const a = age();
      if (a === null) continue;
      if (a > STALE_S) {
        // a dead holder: take it over (rename first, so two waiters cannot both remove it)
        const dead = `${LOCK}.dead-${process.pid}-${Date.now()}`;
        try { fs.renameSync(LOCK, dead); fs.rmSync(dead, { recursive: true, force: true }); if (!quiet) console.log(`[gpu queue] removed a stale lock (${Math.round(a)} s old, ${owner().what ?? "?"})`); } catch { /* someone else took it */ }
        continue;
      }
      if ((Date.now() - t0) / 1000 > maxWaitS) throw new Error(`[gpu queue] waited ${maxWaitS} s for ${LOCK} (held by ${JSON.stringify(owner())})`);
      if (!quiet && Date.now() - told > 20000) { told = Date.now(); const o = owner(); console.log(`[gpu queue] waiting: ${o.what ?? "another render"} (pid ${o.pid ?? "?"}) holds the GPU`); }
      await sleep(1500);
    }
  }
  fs.writeFileSync(LOCK + "/owner.json", JSON.stringify({ pid: process.pid, what, since: new Date().toISOString() }));
  const beat = setInterval(() => { try { const n = new Date(); fs.utimesSync(LOCK, n, n); } catch { /* released */ } }, 10000);
  beat.unref?.();
  let released = false;
  const release = () => {
    if (released) return;
    released = true; clearInterval(beat);
    try { if (owner().pid === process.pid) fs.rmSync(LOCK, { recursive: true, force: true }); } catch { /* gone */ }
  };
  process.on("exit", release);
  for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => { release(); process.exit(130); });
  if (!quiet && Date.now() - t0 > 3000) console.log(`[gpu queue] got the GPU after ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  return release;
};

/** mirror public/cine into remotion-tmp/cine-public/cine (new and changed files copied, removed ones deleted)
 *  and return the public dir a bundle of this film should use */
export const filmPublic = (root) => {
  const src = path.join(root, "public", "cine"), pub = TMP + "/cine-public", dst = pub + "/cine";
  const walk = (d, rel = "") => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name), rel + e.name + "/") : [rel + e.name]));
  fs.mkdirSync(dst, { recursive: true });
  const want = new Set(walk(src));
  for (const f of want) {
    const a = path.join(src, f), b = path.join(dst, f), sa = fs.statSync(a);
    let same = false;
    try { const sb = fs.statSync(b); same = sb.size === sa.size && sb.mtimeMs >= sa.mtimeMs; } catch { /* missing */ }
    if (!same) { fs.mkdirSync(path.dirname(b), { recursive: true }); fs.copyFileSync(a, b); }
  }
  for (const f of walk(dst)) if (!want.has(f)) fs.rmSync(path.join(dst, f), { force: true });
  return pub;
};
