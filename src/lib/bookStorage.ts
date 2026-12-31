// حفظ الكتب في المتصفح
import type { BookItem, SavedBook } from "../types";

export function booksDb<T>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>
) {
  return new Promise<T>((resolve, reject) => {
    const open = indexedDB.open("timeless-books", 1);
    open.onupgradeneeded = () =>
      open.result.createObjectStore("books", { keyPath: "id" });
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const tx = open.result.transaction("books", mode);
      const request = action(tx.objectStore("books"));
      tx.oncomplete = () => {
        open.result.close();
        resolve(request.result);
      };
      tx.onabort = () => reject(tx.error);
    };
  });
}

export function toBookItem(saved: SavedBook): BookItem {
  let progress = 0;
  try {
    progress =
      Number(localStorage.getItem(`timeless:${saved.title}:progress`)) || 0;
  } catch {}
  return {
    id: saved.id,
    title: saved.title,
    author: saved.author,
    color: "#4b3325",
    accent: "#d4b779",
    ribbon: "#9b2c2c",
    coverUrl: saved.cover ? URL.createObjectURL(saved.cover) : undefined,
    fileUrl: URL.createObjectURL(saved.file),
    fileType: saved.fileType,
    progress,
  };
}

// البحث يتجاهل التشكيل وأشكال الهمزة
export const normalize = (value: string) =>
  value
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي");

// بصمة الملف لكشف المكرر
export const fileHash = async (blob: Blob) =>
  Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", await blob.arrayBuffer()))
  ).join();
