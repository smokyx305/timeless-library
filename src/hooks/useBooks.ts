// كل ما يخص الكتب: الاسترجاع، الرفع، الحذف
import { useEffect, useState } from "react";
import { extractCover } from "../lib/pdf";
import { booksDb, fileHash, normalize, toBookItem } from "../lib/storage";
import type { BookItem, SavedBook, Upload } from "../types";

export function useBooks(rtl: boolean, onAdded: (id: string, index: number) => void) {
  const [books, setBooks] = useState<BookItem[]>([]);
  const [uploads, setUploads] = useState<Upload[]>([]);

  // استرجاع الكتب المحفوظة
  useEffect(() => {
    async function load() {
      const saved = await booksDb<SavedBook[]>("readonly", (store) => store.getAll());
      setBooks((prev) => [
        ...prev,
        ...saved.filter((item) => !prev.some((b) => b.id === item.id)).map(toBookItem),
      ]);

      for (const item of saved) {
        if (item.cover || item.fileType !== "pdf") continue;
        const image = await extractCover(new File([item.file], `${item.title}.pdf`));
        if (!image) continue;
        const cover = await (await fetch(image)).blob();
        await booksDb("readwrite", (store) => store.put({ ...item, cover }));
        const coverUrl = URL.createObjectURL(cover);
        setBooks((prev) => prev.map((b) => (b.id === item.id ? { ...b, coverUrl } : b)));
      }
    }
    load().catch((e) => console.error("Load books error:", e));
  }, []);

  // رفع الكتب
  async function handleFiles(files?: FileList | null) {
    if (!files?.length) return;

    const supportedFiles = Array.from(files).filter((file) => /\.(pdf|epub)$/i.test(file.name));
    const queue: Upload[] = supportedFiles.map((file, i) => ({
      key: `${Date.now()}-${i}`,
      name: file.name.replace(/\.(pdf|epub)$/i, ""),
      status: "loading",
    }));
    setUploads(queue);
    const update = (key: string, patch: Partial<Upload>) =>
      setUploads((list) => list.map((u) => (u.key === key ? { ...u, ...patch } : u)));

    // نطلب من المتصفح ما يمسح الكتب لحاله
    void navigator.storage?.persist?.();

    let count = books.length;
    for (const [i, file] of supportedFiles.entries()) {
      const { key, name } = queue[i];
      try {
        // هل الكتاب موجود من قبل؟ بالاسم أو بنفس محتوى الملف
        const stored = await booksDb<SavedBook[]>("readonly", (s) => s.getAll()).catch(
          () => [] as SavedBook[]
        );
        let twin = stored.find((s) => normalize(s.title) === normalize(name));
        if (!twin) {
          for (const s of stored.filter((s) => s.file.size === file.size)) {
            if ((await fileHash(s.file)) === (await fileHash(file))) {
              twin = s;
              break;
            }
          }
        }
        if (twin) {
          update(key, {
            status: "exists",
            cover: twin.cover ? URL.createObjectURL(twin.cover) : undefined,
          });
          continue;
        }

        const coverUrl = await extractCover(file);
        const extension = file.name.split(".").pop()?.toLowerCase();

        const saved: SavedBook = {
          id: `${Date.now()}-` + Math.random().toString(36).slice(2, 8),
          title: name,
          author: rtl ? "مكتبتك" : "Your Library",
          fileType: extension as "pdf" | "epub",
          file,
          cover: coverUrl ? await (await fetch(coverUrl)).blob() : null,
        };

        try {
          await booksDb("readwrite", (store) => store.put(saved));
        } catch (e) {
          console.error(e);
          alert(
            rtl
              ? "ما قدرنا نحفظ الكتاب (ممكن المساحة ممتلئة)، بيختفي بعد التحديث."
              : "Could not save the book. It will disappear on reload."
          );
        }

        const item = toBookItem(saved);
        setBooks((prev) => [...prev, item]);
        onAdded(saved.id, count++);
        update(key, { status: "done", cover: item.coverUrl });
      } catch (error) {
        console.error("Upload error:", error);
        update(key, { status: "error" });
      }
    }
  }

  // حذف كتاب
  async function removeBook(id: string) {
    if (!confirm(rtl ? "تبي تحذف الكتاب؟" : "Delete this book?")) return false;
    try {
      await booksDb("readwrite", (store) => store.delete(id));
    } catch (e) {
      console.error(e);
      return false;
    }
    setBooks((prev) => prev.filter((b) => b.id !== id));
    return true;
  }

  const setProgress = (id: string, progress: number) =>
    setBooks((prev) => prev.map((b) => (b.id === id ? { ...b, progress } : b)));

  return { books, uploads, setUploads, handleFiles, removeBook, setProgress };
}
