// localStorage wrapper. Keys are namespaced by environment (see build-info.js)
// so production and staging, which share one origin, never read each other's
// data. If storage is unavailable (private mode, quota, disabled cookies) the
// app keeps working in memory and reports that it can't save.
import { BUILD_INFO } from './build-info.js';

const memory = new Map();
let lastError = null;

function backend() {
  try {
    const s = window.localStorage;
    const probe = `${BUILD_INFO.storagePrefix}.__probe`;
    s.setItem(probe, '1');
    s.removeItem(probe);
    return s;
  } catch (e) {
    lastError = e;
    return null;
  }
}

let store = null;
let probed = false;
function get() {
  if (!probed) { store = backend(); probed = true; }
  return store;
}

export const key = (name) => `${BUILD_INFO.storagePrefix}.${name}`;

export function readJSON(name, fallback = null) {
  const k = key(name);
  let raw = null;
  try {
    raw = get() ? get().getItem(k) : memory.get(k) ?? null;
  } catch (e) {
    lastError = e;
    raw = memory.get(k) ?? null;
  }
  if (raw == null) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return { __malformed: raw };
  }
}

export function writeJSON(name, value) {
  const k = key(name);
  const raw = JSON.stringify(value);
  memory.set(k, raw);
  try {
    if (get()) get().setItem(k, raw);
    else return false;
    return true;
  } catch (e) {
    lastError = e;
    return false;
  }
}

export function remove(name) {
  const k = key(name);
  memory.delete(k);
  try { get()?.removeItem(k); } catch (e) { lastError = e; }
}

export const storageAvailable = () => Boolean(get());
export const storageError = () => lastError;
