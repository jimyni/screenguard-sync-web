import { mountSettings } from "./shared/settings.js";
import { makeSync } from "./platform.js";
import { iphoneSetup } from "./iphone.js";

const sync = makeSync();
await sync.load();
mountSettings(document.getElementById("root"), sync, { kind: "web", extra: iphoneSetup, extraTab: "iPhone" });
