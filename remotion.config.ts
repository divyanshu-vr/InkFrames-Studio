import { Config } from "@remotion/cli/config";
import { chromeMode, chromiumOptions } from "./scripts/browser.mjs";

Config.setVideoImageFormat("jpeg");
Config.setChromiumOpenGlRenderer(chromiumOptions.gl);
Config.setChromeMode(chromeMode);
