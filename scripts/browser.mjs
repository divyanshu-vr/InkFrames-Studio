// How every render tool starts its browser. On Linux only full Chrome reaches the NVIDIA card, through angle-egl or, on some
// drivers, vulkan (Remotion docs, gl-options, chrome-mode and cloud-gpu). A wrong choice renders on the processor, many
// times slower, without a word: setup.sh tries both and keeps the one that works in .studio-gl. STUDIO_GL overrides it.
import fs from "node:fs";
import path from "node:path";

const linux = process.platform === "linux", saved = path.resolve(".studio-gl");
export const chromiumOptions = { gl: process.env.STUDIO_GL || (fs.existsSync(saved) ? fs.readFileSync(saved, "utf-8").trim() : linux ? "angle-egl" : "angle") };
export const chromeMode = linux ? "chrome-for-testing" : "headless-shell";
