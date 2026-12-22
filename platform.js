import { Sync } from "./shared/api.js";

const KEY = "screenguard-sync";
const store = {
  get: async () => JSON.parse(localStorage.getItem(KEY) || "null"),
  set: async (s) => localStorage.setItem(KEY, JSON.stringify(s)),
};
export const isIPhone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
export const makeSync = () => new Sync(store, { kind: "web", name: isIPhone ? "iPhone" : "Web page" });
