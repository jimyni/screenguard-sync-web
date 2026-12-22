import { SUPABASE_URL, SUPABASE_KEY } from "./config.js";
import { normalize, dayKey } from "./core.js";

const MESSAGES = {
  invalid_code: "That sync code isn't recognised. Check it and try again.",
  wrong_password: "Wrong password.",
  weak_password: "Use a password of at least 4 characters.",
  too_many_devices: "This account already has 50 devices.",
  busy: "The sync server is busy. Try again in a while.",
  offline: "Can't reach the sync server. Check your internet connection.",
  limit: "You've used all of today's unlocks for this.",
  blocked: "This is blocked right now.",
  unknown_item: "This was removed from your list on another device.",
};
export class SyncError extends Error {
  constructor(code, extra = {}) {
    super(code === "locked"
      ? `Too many wrong passwords. Try again in ${Math.max(1, Math.ceil((extra.retry_after || 60) / 60))} min.`
      : MESSAGES[code] || "Something went wrong: " + code);
    this.code = code; Object.assign(this, extra);
  }
}

export async function rpc(fn, args) {
  const headers = { "Content-Type": "application/json", apikey: SUPABASE_KEY };
  if (SUPABASE_KEY.startsWith("eyJ")) headers.Authorization = "Bearer " + SUPABASE_KEY;
  let resp, body;
  try {
    resp = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
      method: "POST", headers, body: JSON.stringify(args), signal: AbortSignal.timeout(10000),
    });
    body = await resp.json();
  } catch { throw new SyncError("offline"); }
  if (!resp.ok) throw new SyncError(body?.message || "error " + resp.status);
  if (body && body.ok === false) throw new SyncError(body.error, body);
  return body;
}

/**
 * One device's link to the shared settings.
 * store: { get(): Promise<object|null>, set(object): Promise<void> }
 */
export class Sync {
  constructor(store, { kind, name }) { this.store = store; this.kind = kind; this.name = name; this.state = null; }

  async load() {
    this.state = (await this.store.get()) || {};
    if (!this.state.deviceId) { this.state.deviceId = crypto.randomUUID(); await this.store.set(this.state); }
    if (this.state.doc) this.state.doc = normalize(this.state.doc);
    return this.state;
  }
  get connected() { return !!this.state?.code; }
  /** Merges onto the stored state: another page or the background worker may have written since we loaded. */
  async _put(patch) {
    const cur = (await this.store.get()) || this.state;
    this.state = { ...cur, ...patch, rev: (cur.rev || 0) + 1 };
    await this.store.set(this.state);
  }

  async create(password, doc) {
    const r = await rpc("sg_create", { p_password: password, p_doc: normalize(doc) });
    await this.connect(r.code);
    return r.code;
  }
  async connect(code, deviceId) {
    code = code.trim().toUpperCase();
    const id = deviceId || this.state.deviceId;
    const r = await this._pull(code, id);
    await this._put({ code, deviceId: id, ...r });
  }
  async _pull(code, deviceId) {
    const r = await rpc("sg_pull", {
      p_code: code, p_device: deviceId, p_name: this.state.name || this.name, p_kind: this.kind,
      p_tz: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
    });
    return {
      version: r.version, doc: normalize(r.doc), opens: r.opens, unlocks: r.unlocks, devices: r.devices,
      day: dayKey(), skew: r.now - Date.now(), lastSync: Date.now(),
    };
  }
  async pull() {
    const { rev, code, deviceId } = await this.load();
    const fresh = await this._pull(code, deviceId);
    // If something (say, an unlock) was stored while we waited, our answer is older than it: drop ours.
    const now = await this.store.get();
    if (now?.rev === rev) await this._put(fresh); else await this.load();
    return this.state;
  }

  verify(password) { return rpc("sg_verify", { p_code: this.state.code, p_password: password }); }
  /** baseVersion: the version the edit started from, so a background refresh can't hide a conflict. */
  async save(password, doc, baseVersion) {
    doc = normalize(doc);
    try {
      const r = await rpc("sg_save", { p_code: this.state.code, p_password: password, p_doc: doc, p_base_version: baseVersion });
      await this._put({ doc, version: r.version });
    } catch (e) {
      if (e.code === "conflict") await this._put({ doc: normalize(e.doc), version: e.version });
      throw e;
    }
  }
  changePassword(oldPw, newPw) { return rpc("sg_change_password", { p_code: this.state.code, p_old: oldPw, p_new: newPw }); }
  async forgetDevice(password, id) { await rpc("sg_forget_device", { p_code: this.state.code, p_password: password, p_device: id }); }
  async unlock(itemId) {
    const r = await rpc("sg_unlock", { p_code: this.state.code, p_device: this.state.deviceId, p_item: itemId });
    await this._put({
      unlocks: { ...this.state.unlocks, [itemId]: r.until }, opens: { ...this.state.opens, [itemId]: r.opens },
      day: dayKey(), skew: r.now - Date.now(),
    });
    return r;
  }
  /** totals: {name: seconds} for one of this device's days. Keeps the biggest 40 and folds the rest into "Other". */
  reportUsage(day, kind, totals) {
    const all = Object.entries(totals).map(([name, s]) => ({ kind, name, seconds: Math.round(s) })).filter((e) => e.seconds > 0).sort((a, b) => b.seconds - a.seconds);
    const rest = all.slice(40).reduce((n, e) => n + e.seconds, 0);
    return rpc("sg_report_usage", { p_code: this.state.code, p_device: this.state.deviceId, p_day: day,
      p_entries: all.slice(0, 40).concat(rest ? { kind, name: "Other", seconds: rest } : []) });
  }
  async readUsage(fromDay) { return (await rpc("sg_read_usage", { p_code: this.state.code, p_from: fromDay })).rows; }
  async disconnect() { const { deviceId, rev } = this.state; this.state = { deviceId, rev: (rev || 0) + 1 }; await this.store.set(this.state); }
}
