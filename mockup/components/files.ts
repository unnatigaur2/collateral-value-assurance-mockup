// The uploaded PDFs of this browser tab. They stay in the browser: nothing is sent to a server.
import type { PDFDocumentProxy } from "pdfjs-dist";

const memory = new Map<string, Uint8Array>();
const open = new Map<string, Promise<PDFDocumentProxy>>();

/** The tab's own key. sessionStorage keeps it when the page is refreshed and drops it when the tab is closed. */
function tabKey(): string {
  let key = sessionStorage.getItem("cva-tab");
  if (!key) sessionStorage.setItem("cva-tab", (key = `tab-${Date.now()}-${Math.random().toString(36).slice(2)}`));
  return key;
}

/** One request to the browser's store. Without a store (some private windows) the files live until a refresh. */
async function store<T>(mode: IDBTransactionMode, run: (files: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
  try {
    const db = await new Promise<IDBDatabase>((done, fail) => {
      const request = indexedDB.open("cva-uploads", 1);
      request.onupgradeneeded = () => { request.result.createObjectStore("files"); };
      request.onsuccess = () => { done(request.result); };
      request.onerror = () => { fail(request.error ?? new Error("No store")); };
    });
    try {
      return await new Promise<T>((done, fail) => {
        const transaction = db.transaction("files", mode), request = run(transaction.objectStore("files"));
        transaction.oncomplete = () => { done(request.result); };
        transaction.onabort = transaction.onerror = () => { fail(transaction.error ?? new Error("Not stored")); };
      });
    } finally { db.close(); }
  } catch { return undefined; }
}
const only = (prefix: string): IDBKeyRange => IDBKeyRange.bound(prefix, `${prefix}\uffff`);

/** Marks this tab as open, and removes the files that closed tabs left behind. */
export async function cleanFiles(): Promise<void> {
  const own = tabKey();
  if (!("locks" in navigator)) return;
  void navigator.locks.request(`cva-${own}`, { mode: "shared" }, () => new Promise(() => undefined));
  const held = new Set((await navigator.locks.query()).held?.map((lock) => lock.name));
  for (const key of (await store("readonly", (s) => s.getAllKeys())) ?? []) {
    const tab = String(key).split("/")[0] ?? "";
    if (tab !== own && !held.has(`cva-${tab}`)) await store("readwrite", (s) => s.delete(key));
  }
}
export async function saveFile(id: string, bytes: Uint8Array): Promise<void> {
  memory.set(id, bytes);
  await store("readwrite", (s) => s.put(bytes, `${tabKey()}/${id}`));
}
export async function forgetFiles(): Promise<void> {
  memory.clear();
  open.clear();
  await store("readwrite", (s) => s.delete(only(`${tabKey()}/`)));
}

export async function openPdf(bytes: Uint8Array): Promise<PDFDocumentProxy> {
  const pdf = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const base = `/pdfjs/${pdf.version}`;
  pdf.GlobalWorkerOptions.workerSrc = `${base}/pdf.worker.min.mjs`;
  // PDF.js hands the bytes over to its worker, so it gets a copy.
  return pdf.getDocument({ data: bytes.slice(), cMapUrl: `${base}/cmaps/`, standardFontDataUrl: `${base}/standard_fonts/`, wasmUrl: `${base}/wasm/`, verbosity: 0 }).promise;
}
/** A file kept in this browser tab. */
export async function bytesOf(id: string): Promise<Uint8Array> {
  const bytes = memory.get(id) ?? (await store<Uint8Array>("readonly", (s) => s.get(`${tabKey()}/${id}`) as IDBRequest<Uint8Array>));
  if (!bytes) throw new Error("The file is no longer in this browser tab");
  return bytes;
}
/** The opened file of an uploaded report; opened once. */
export function pdfOf(id: string): Promise<PDFDocumentProxy> {
  let doc = open.get(id);
  if (!doc) {
    doc = bytesOf(id).then(openPdf);
    open.set(id, doc);
    doc.catch(() => { open.delete(id); });
  }
  return doc;
}
