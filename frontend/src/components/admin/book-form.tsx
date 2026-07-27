"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Save } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { getApiErrorMessage } from "@/lib/api";
import { ImageUploader } from "@/components/forms/image-uploader";
import { bookService } from "@/services/book.service";
import { categoryService } from "@/services/category.service";
import type { Book } from "@/types/book";
import type { Category } from "@/types/category";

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

interface BookFormProps {
  book?: Book;
}

export function BookForm({ book }: BookFormProps) {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryError, setCategoryError] = useState("");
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
    categoryService
      .findAll()
      .then(setCategories)
      .catch((error: unknown) => {
        setCategoryError(
          getApiErrorMessage(error, "ไม่สามารถโหลดหมวดหมู่ได้"),
        );
      });
  }, []);

  const onSubmit = async (values: BookFormValues) => {
    try {
      const payload = {
        ...values,
        publisher: values.publisher || undefined,
        description: values.description || undefined,
      };

      if (book) {
        await bookService.update(book.id, payload);
        toast.success("แก้ไขหนังสือเรียบร้อยแล้ว");
        router.push("/admin/books");
      } else {
        const createdBook = await bookService.create(payload);
        toast.success("เพิ่มหนังสือแล้ว คุณสามารถอัปโหลดรูปปกได้");
        router.push(`/admin/books/${createdBook.id}/edit`);
      }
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
    <div>
      <Link
        href="/admin/books"
        className="inline-flex items-center gap-2 text-sm font-medium text-blue-700 hover:underline"
      >
        <ArrowLeft aria-hidden="true" size={17} />
        กลับไปหน้าจัดการหนังสือ
      </Link>

      <div className="mt-5">
        <h1 className="text-2xl font-bold text-slate-950">
          {book ? "แก้ไขหนังสือ" : "เพิ่มหนังสือ"}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {book
            ? "ปรับปรุงรายละเอียด จำนวนหนังสือ และรูปปก"
            : "กรอกข้อมูลพื้นฐานก่อน จากนั้นระบบจะพาไปอัปโหลดรูปปก"}
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="grid gap-5 md:grid-cols-2">
          <FormField label="ชื่อหนังสือ" error={errors.title?.message}>
            <input
              className={inputClass(Boolean(errors.title))}
              {...register("title")}
            />
          </FormField>

          <FormField label="ชื่อผู้แต่ง" error={errors.author?.message}>
            <input
              className={inputClass(Boolean(errors.author))}
              {...register("author")}
            />
          </FormField>

          <FormField label="ISBN" error={errors.isbn?.message}>
            <input
              className={inputClass(Boolean(errors.isbn))}
              placeholder="เช่น 9781234567890"
              {...register("isbn")}
            />
          </FormField>

          <FormField label="สำนักพิมพ์" error={errors.publisher?.message}>
            <input
              className={inputClass(Boolean(errors.publisher))}
              {...register("publisher")}
            />
          </FormField>

          <FormField
            label="หมวดหมู่"
            error={errors.categoryId?.message || categoryError}
          >
            <select
              className={inputClass(Boolean(errors.categoryId || categoryError))}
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

          <div className="md:col-span-2">
            <FormField
              label="รายละเอียด"
              error={errors.description?.message}
            >
              <textarea
                rows={5}
                className={`${inputClass(Boolean(errors.description))} h-auto py-3`}
                {...register("description")}
              />
            </FormField>
          </div>
        </div>

        <div className="mt-7 flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:justify-end">
          <Link
            href="/admin/books"
            className="flex h-11 items-center justify-center rounded-lg border border-slate-300 px-5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            ยกเลิก
          </Link>
          <button
            type="submit"
            disabled={isSubmitting || Boolean(categoryError)}
            className="flex h-11 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Save aria-hidden="true" size={17} />
            {isSubmitting ? "กำลังบันทึก..." : "บันทึกข้อมูล"}
          </button>
        </div>
      </form>

      {book ? (
        <div className="mt-6">
          <ImageUploader
            label="รูปปกหนังสือ"
            currentImage={book.coverImage}
            onUpload={async (file) => {
              try {
                const updated = await bookService.uploadCover(book.id, file);
                return updated.coverImage;
              } catch (error: unknown) {
                toast.error(
                  getApiErrorMessage(error, "ไม่สามารถอัปโหลดรูปปกได้"),
                );
                throw error;
              }
            }}
            onRemove={async () => {
              try {
                await bookService.removeCover(book.id);
              } catch (error: unknown) {
                toast.error(getApiErrorMessage(error, "ไม่สามารถลบรูปปกได้"));
                throw error;
              }
            }}
          />
        </div>
      ) : null}
    </div>
  );
}

interface FormFieldProps {
  label: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}

function FormField({
  label,
  error,
  hint,
  children,
}: FormFieldProps) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-800">
        {label}
      </span>
      {children}
      {error ? (
        <span className="mt-1.5 block text-xs text-red-600">{error}</span>
      ) : hint ? (
        <span className="mt-1.5 block text-xs text-slate-500">{hint}</span>
      ) : null}
    </label>
  );
}

function inputClass(hasError: boolean): string {
  return `h-11 w-full rounded-lg border bg-white px-3 text-sm text-slate-950 outline-none focus:border-blue-500 focus:ring-3 focus:ring-blue-100 ${
    hasError ? "border-red-400" : "border-slate-300"
  }`;
}
