// تعريف شكل البيانات المستخدمة في التطبيق

export interface BookItem {
  id: string;
  title: string;
  author: string;
  color: string;    // لون الغلاف
  accent: string;   // لون الزخرفة
  coverUrl?: string;
  ribbon: string;   // لون الشريط
  progress: number; // نسبة القراءة
  fileUrl?: string;
  fileType?: "pdf" | "epub";
}

export interface SavedBook {
  id: string;
  title: string;
  author: string;
  fileType: "pdf" | "epub";
  file: Blob;
  cover: Blob | null;
}

export type Rect = { x: number; y: number; w: number; h: number };
export type Crop = Rect;

export interface Mark {
  id: string;
  kind: "word" | "note";
  page: number;
  text: string;
  translation: string;
  note: string;
  rects: Rect[];
}

export type Picked = {
  text: string;
  x: number;
  y: number;
  page: number;
  rects: Rect[];
};

export type Upload = {
  key: string;
  name: string;
  status: "loading" | "done" | "exists" | "error";
  cover?: string;
};
