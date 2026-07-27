"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { BookOpen, ImagePlus, Save, Trash2, X } from "lucide-react";
import { ChangeEvent, useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { getApiErrorMessage } from "@/lib/api";
import { getMediaUrl } from "@/lib/media-url";
import { bookService } from "@/services/book.service";
import type { Book } from "@/types/book";
import type { Category } from "@/types/category";

const acceptedCoverTypes = ["image/jpeg", "image/png", "image/webp"];
const maxCoverSize = 2 * 1024 * 1024;

const bookSchema = z.object({
  title: z.string().trim().min(1, "กรุณากรอกชื่อหนังสือ").max(255),
  author: z.string().trim().min(1, "กรุณากรอกชื่อผู้แต่ง").max(180),
  isbn: z
    .string()
    .trim()
    .regex(
      /^[0-9Xx-]{10,20}$/,
      "ISBN ต้องมี 10-20 ตัว และใช้ได้เฉพาะตัวเลข ขีด หรือ X",
    ),
  publisher: z.string().trim().max(180),
  description: z.string().trim().max(5_000),
  totalQuantity: z
    .number({ message: "กรุณากรอกจำนวนหนังสือ" })
    .int("จำนวนต้องเป็นจำนวนเต็ม")
    .min(0, "จำนวนต้องไม่น้อยกว่า 0")
    .max(100_000),
  categoryId: z
    .number({ message: "กรุณาเลือกหมวดหมู่" })
    .int()
    .min(1, "กรุณาเลือกหมวดหมู่"),
});

type BookFormValues = z.infer<typeof bookSchema>;

interface BookDialogProps {
  book: Book | null;
  categories: Category[];
  onClose: () => void;
  onSaved: () => Promise<void> | void;
}

export function BookDialog({
  book,
  categories,
  onClose,
  onSaved,
}: BookDialogProps) {
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState(
    getMediaUrl(book?.coverImage ?? null),
  );
  const [removeExistingCover, setRemoveExistingCover] = useState(false);
  const coverPreviewRef = useRef(coverPreview);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<BookFormValues>({
    resolver: zodResolver(bookSchema),
    defaultValues: {
      title: book?.title ?? "",
      author: book?.author ?? "",
      isbn: book?.isbn ?? "",
      publisher: book?.publisher ?? "",
      description: book?.description ?? "",
      totalQuantity: book?.totalQuantity ?? 1,
      categoryId: book?.categoryId ?? 0,
    },
  });

  useEffect(() => {
    const closeWithEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isSubmitting) onClose();
    };
    document.addEventListener("keydown", closeWithEscape);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", closeWithEscape);
      document.body.style.overflow = previousOverflow;
    };
  }, [isSubmitting, onClose]);

  useEffect(() => {
    coverPreviewRef.current = coverPreview;
  }, [coverPreview]);

  useEffect(
    () => () => {
      if (coverPreviewRef.current?.startsWith("blob:")) {
        URL.revokeObjectURL(coverPreviewRef.current);
      }
    },
    [],
  );

  const selectCover = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!acceptedCoverTypes.includes(file.type)) {
      toast.error("รองรับเฉพาะไฟล์ JPEG, PNG หรือ WebP");
      return;
    }
    if (file.size > maxCoverSize) {
      toast.error("รูปปกต้องมีขนาดไม่เกิน 2 MB");
      return;
    }
    if (coverPreview?.startsWith("blob:")) URL.revokeObjectURL(coverPreview);
    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
    setRemoveExistingCover(false);
  };

  const removeCover = () => {
    if (coverPreview?.startsWith("blob:")) URL.revokeObjectURL(coverPreview);
    setCoverFile(null);
    setCoverPreview(null);
    setRemoveExistingCover(Boolean(book?.coverImage));
  };

  const submit = async (values: BookFormValues) => {
    try {
      const payload = {
        ...values,
        publisher: values.publisher || undefined,
        description: values.description || undefined,
      };
      const savedBook = book
        ? await bookService.update(book.id, payload)
        : await bookService.create(payload);

      if (coverFile) {
        await bookService.uploadCover(savedBook.id, coverFile);
      } else if (book && removeExistingCover) {
        await bookService.removeCover(savedBook.id);
      }

      toast.success(book ? "แก้ไขหนังสือเรียบร้อยแล้ว" : "เพิ่มหนังสือเรียบร้อยแล้ว");
      await onSaved();
    } catch (error: unknown) {
      toast.error(
        getApiErrorMessage(
          error,
          book ? "ไม่สามารถแก้ไขหนังสือได้" : "ไม่สามารถเพิ่มหนังสือได้",
        ),
      );
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-6">
      <button
        type="button"
        aria-label="ปิดหน้าต่าง"
        className="absolute inset-0 bg-slate-950/55 backdrop-blur-[2px]"
        onClick={() => {
          if (!isSubmitting) onClose();
        }}
      />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="book-dialog-title"
        className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between border-b border-slate-200 px-5 py-4 sm:px-6">
          <div>
            <h2
              id="book-dialog-title"
              className="text-xl font-bold text-slate-950"
            >
              {book ? "แก้ไขหนังสือ" : "เพิ่มหนังสือ"}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              กรอกข้อมูลหนังสือและเลือกรูปปกได้ในหน้าต่างนี้
            </p>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"
            aria-label="ปิด"
          >
            <X size={21} />
          </button>
        </header>

        <form
          onSubmit={handleSubmit(submit)}
          noValidate
          className="overflow-y-auto"
        >
          <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[180px_1fr]">
            <div>
              <p className="mb-2 text-sm font-medium text-slate-800">รูปปก</p>
              <div className="flex aspect-[3/4] w-full items-center justify-center overflow-hidden rounded-xl border border-dashed border-slate-300 bg-slate-50">
                {coverPreview ? (
                  <span
                    role="img"
                    aria-label="ตัวอย่างรูปปก"
                    className="h-full w-full bg-cover bg-center"
                    style={{ backgroundImage: `url("${coverPreview}")` }}
                  />
                ) : (
                  <BookOpen className="text-slate-300" size={42} />
                )}
              </div>
              <label className="mt-3 flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg border border-blue-200 text-sm font-semibold text-blue-700 hover:bg-blue-50">
                <ImagePlus size={16} />
                เลือกรูปปก
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={selectCover}
                />
              </label>
              {coverPreview ? (
                <button
                  type="button"
                  onClick={removeCover}
                  className="mt-2 flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-red-200 text-sm font-medium text-red-600 hover:bg-red-50"
                >
                  <Trash2 size={15} />
                  ลบรูปปก
                </button>
              ) : null}
              <p className="mt-2 text-center text-[11px] text-slate-500">
                JPEG, PNG หรือ WebP ไม่เกิน 2 MB
              </p>
            </div>

            <div className="grid content-start gap-4 sm:grid-cols-2">
              <FormField label="ชื่อหนังสือ" error={errors.title?.message}>
                <input className={inputClass(Boolean(errors.title))} {...register("title")} />
              </FormField>
              <FormField label="ชื่อผู้แต่ง" error={errors.author?.message}>
                <input className={inputClass(Boolean(errors.author))} {...register("author")} />
              </FormField>
              <FormField label="ISBN" error={errors.isbn?.message}>
                <input
                  className={inputClass(Boolean(errors.isbn))}
                  placeholder="เช่น 9781234567890"
                  {...register("isbn")}
                />
              </FormField>
              <FormField label="สำนักพิมพ์" error={errors.publisher?.message}>
                <input className={inputClass(Boolean(errors.publisher))} {...register("publisher")} />
              </FormField>
              <FormField label="หมวดหมู่" error={errors.categoryId?.message}>
                <select
                  className={inputClass(Boolean(errors.categoryId))}
                  {...register("categoryId", { valueAsNumber: true })}
                >
                  <option value={0}>เลือกหมวดหมู่</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField
                label="จำนวนทั้งหมด"
                error={errors.totalQuantity?.message}
                hint={
                  book
                    ? `ปัจจุบันว่าง ${book.availableQuantity} จาก ${book.totalQuantity} เล่ม`
                    : undefined
                }
              >
                <input
                  type="number"
                  min={0}
                  className={inputClass(Boolean(errors.totalQuantity))}
                  {...register("totalQuantity", { valueAsNumber: true })}
                />
              </FormField>
              <div className="sm:col-span-2">
                <FormField label="รายละเอียด" error={errors.description?.message}>
                  <textarea
                    rows={4}
                    className={`${inputClass(Boolean(errors.description))} h-auto py-3`}
                    {...register("description")}
                  />
                </FormField>
              </div>
            </div>
          </div>

          <footer className="flex flex-col-reverse gap-3 border-t border-slate-200 bg-slate-50 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="h-11 rounded-lg border border-slate-300 bg-white px-5 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={isSubmitting || categories.length === 0}
              className="flex h-11 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Save size={17} />
              {isSubmitting ? "กำลังบันทึก..." : "บันทึกข้อมูล"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}

function FormField({
  label,
  error,
  hint,
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-800">
        {label}
      </span>
      {children}
      {error ? (
        <span className="mt-1 block text-xs text-red-600">{error}</span>
      ) : hint ? (
        <span className="mt-1 block text-xs text-slate-500">{hint}</span>
      ) : null}
    </label>
  );
}

function inputClass(hasError: boolean) {
  return `h-11 w-full rounded-lg border bg-white px-3 text-sm text-slate-950 outline-none focus:border-blue-500 focus:ring-3 focus:ring-blue-100 ${
    hasError ? "border-red-400" : "border-slate-300"
  }`;
}
