// How every render tool starts its browser. On Linux only full Chrome with angle-egl reaches the NVIDIA card (Remotion
// docs, gl-options and chrome-mode); the default there renders on the processor, many times slower, without a word.
const linux = process.platform === "linux";
export const chromiumOptions = { gl: linux ? "angle-egl" : "angle" };
export const chromeMode = linux ? "chrome-for-testing" : "headless-shell";
