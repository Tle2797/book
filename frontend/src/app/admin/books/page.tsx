"use client";

import { BookOpen, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { BookDialog } from "@/components/admin/book-dialog";
import { AppShell } from "@/components/layout/app-shell";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Pagination } from "@/components/ui/pagination";
import { getApiErrorMessage } from "@/lib/api";
import { getMediaUrl } from "@/lib/media-url";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { bookService } from "@/services/book.service";
import { categoryService } from "@/services/category.service";
import type { Book, BookPaginationMeta } from "@/types/book";
import type { Category } from "@/types/category";

const emptyMeta: BookPaginationMeta = {
  page: 1,
  limit: 10,
  total: 0,
  totalPages: 0,
};

export default function AdminBooksPage() {
  return (
    <AppShell requireAdmin>
      <AdminBooksContent />
    </AppShell>
  );
}

function AdminBooksContent() {
  const [books, setBooks] = useState<Book[]>([]);
  const [meta, setMeta] = useState(emptyMeta);
  const [searchInput, setSearchInput] = useState("");
  const search = useDebouncedValue(searchInput.trim());
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryId, setCategoryId] = useState("");
  const [availability, setAvailability] = useState<
    "" | "available" | "unavailable"
  >("");
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingBook, setDeletingBook] = useState<Book | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);

  const loadBooks = useCallback(async () => {
    try {
      const response = await bookService.findAll({
        search: search || undefined,
        categoryId: categoryId ? Number(categoryId) : undefined,
        availability: availability || undefined,
        page,
        limit: 10,
        sort: "newest",
      });
      setBooks(response.data);
      setMeta(response.meta);
      setError("");
    } catch (requestError: unknown) {
      setError(
        getApiErrorMessage(requestError, "ไม่สามารถโหลดรายการหนังสือได้"),
      );
    } finally {
      setIsLoading(false);
    }
  }, [availability, categoryId, page, search]);

  useEffect(() => {
    let active = true;
    bookService
      .findAll({
        search: search || undefined,
        categoryId: categoryId ? Number(categoryId) : undefined,
        availability: availability || undefined,
        page,
        limit: 10,
        sort: "newest",
      })
      .then((response) => {
        if (!active) return;
        setBooks(response.data);
        setMeta(response.meta);
        setError("");
      })
      .catch((requestError: unknown) => {
        if (!active) return;
        setError(
          getApiErrorMessage(requestError, "ไม่สามารถโหลดรายการหนังสือได้"),
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [availability, categoryId, page, search]);

  useEffect(() => {
    categoryService
      .findAll()
      .then(setCategories)
      .catch((requestError: unknown) => {
        toast.error(
          getApiErrorMessage(requestError, "ไม่สามารถโหลดหมวดหมู่ได้"),
        );
      });
  }, []);

  const confirmDelete = async () => {
    if (!deletingBook) {
      return;
    }
    setIsDeleting(true);
    try {
      await bookService.remove(deletingBook.id);
      toast.success("ลบหนังสือเรียบร้อยแล้ว");
      setDeletingBook(null);
      await loadBooks();
    } catch (requestError: unknown) {
      toast.error(getApiErrorMessage(requestError, "ไม่สามารถลบหนังสือได้"));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-950">จัดการหนังสือ</h1>
          <p className="mt-1 text-sm text-slate-600">
            เพิ่ม แก้ไข และตรวจสอบจำนวนหนังสือในระบบ
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingBook(null);
            setDialogOpen(true);
          }}
          className="flex h-11 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Plus aria-hidden="true" size={18} />
          เพิ่มหนังสือ
        </button>
      </div>

      <div
        className="mt-6 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-[minmax(240px,1fr)_200px_180px]"
      >
        <label className="relative">
          <span className="sr-only">ค้นหาหนังสือ</span>
          <Search
            className="absolute left-3 top-3 text-slate-400"
            aria-hidden="true"
            size={18}
          />
          <input
            value={searchInput}
            onChange={(event) => {
              setIsLoading(true);
              setPage(1);
              setSearchInput(event.target.value);
            }}
            className="h-11 w-full rounded-lg border border-slate-300 pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-3 focus:ring-blue-100"
            placeholder="ค้นหาชื่อ ผู้แต่ง หรือ ISBN"
          />
        </label>
        <label>
          <span className="sr-only">กรองตามหมวดหมู่</span>
          <select
            value={categoryId}
            onChange={(event) => {
              setIsLoading(true);
              setPage(1);
              setCategoryId(event.target.value);
            }}
            className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-3 focus:ring-blue-100"
          >
            <option value="">ทุกหมวดหมู่</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">กรองตามสถานะ</span>
          <select
            value={availability}
            onChange={(event) => {
              setIsLoading(true);
              setPage(1);
              setAvailability(
                event.target.value as "" | "available" | "unavailable",
              );
            }}
            className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-3 focus:ring-blue-100"
          >
            <option value="">ทุกสถานะ</option>
            <option value="available">พร้อมให้ยืม</option>
            <option value="unavailable">ไม่ว่าง</option>
          </select>
        </label>
      </div>

      <section className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="font-semibold text-slate-950">
            หนังสือทั้งหมด {meta.total} รายการ
          </h2>
        </div>

        {isLoading ? (
          <p className="p-10 text-center text-sm text-slate-500">
            กำลังโหลดข้อมูล...
          </p>
        ) : error ? (
          <p className="p-10 text-center text-sm text-red-600">{error}</p>
        ) : books.length === 0 ? (
          <p className="p-10 text-center text-sm text-slate-500">
            ไม่พบหนังสือ
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1180px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="w-20 px-4 py-3 text-center font-medium">
                    ลำดับ
                  </th>
                  <th className="w-24 px-4 py-3 font-medium">ปก</th>
                  <th className="min-w-56 px-4 py-3 font-medium">
                    ชื่อหนังสือ
                  </th>
                  <th className="min-w-44 px-4 py-3 font-medium">ผู้แต่ง</th>
                  <th className="px-5 py-3 font-medium">ISBN</th>
                  <th className="min-w-40 px-4 py-3 font-medium">
                    หมวดหมู่
                  </th>
                  <th className="px-5 py-3 text-center font-medium">
                    ว่าง / รวม
                  </th>
                  <th className="px-5 py-3 text-center font-medium">สถานะ</th>
                  <th className="px-5 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {books.map((book, index) => (
                  <tr key={book.id} className="hover:bg-slate-50">
                    <td className="px-4 py-4 text-center font-medium text-slate-500">
                      {(meta.page - 1) * meta.limit + index + 1}
                    </td>
                    <td className="px-4 py-3">
                      <BookCover book={book} />
                    </td>
                    <td className="px-4 py-4">
                      <p className="font-semibold text-slate-950">
                        {book.title}
                      </p>
                    </td>
                    <td className="px-4 py-4 text-slate-600">
                      {book.author}
                    </td>
                    <td className="px-5 py-4 font-mono text-xs text-slate-600">
                      {book.isbn}
                    </td>
                    <td className="px-4 py-4 text-slate-600">
                      {book.category.name}
                    </td>
                    <td className="px-5 py-4 text-center">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                          book.availableQuantity > 0
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {book.availableQuantity}/{book.totalQuantity}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-center">
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                          book.availableQuantity > 0
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {book.availableQuantity > 0
                          ? "พร้อมให้ยืม"
                          : "ไม่ว่าง"}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingBook(book);
                            setDialogOpen(true);
                          }}
                          className="rounded-lg bg-amber-400 p-2 text-amber-950 hover:bg-amber-500"
                          aria-label={`แก้ไข ${book.title}`}
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingBook(book)}
                          className="rounded-lg bg-red-600 p-2 text-white hover:bg-red-700"
                          aria-label={`ลบ ${book.title}`}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Pagination
        page={meta.page}
        totalPages={meta.totalPages}
        onChange={(nextPage) => {
          setIsLoading(true);
          setPage(nextPage);
        }}
      />

      <ConfirmDialog
        open={Boolean(deletingBook)}
        title="ยืนยันการลบหนังสือ"
        description={
          deletingBook
            ? `ต้องการลบ “${deletingBook.title}” ใช่หรือไม่? หนังสือที่มีประวัติการยืมหรือจองจะไม่สามารถลบได้`
            : ""
        }
        confirmLabel="ลบหนังสือ"
        isLoading={isDeleting}
        onClose={() => setDeletingBook(null)}
        onConfirm={() => void confirmDelete()}
      />

      {dialogOpen ? (
        <BookDialog
          book={editingBook}
          categories={categories}
          onClose={() => {
            setDialogOpen(false);
            setEditingBook(null);
          }}
          onSaved={async () => {
            setDialogOpen(false);
            setEditingBook(null);
            await loadBooks();
          }}
        />
      ) : null}
    </>
  );
}

function BookCover({ book }: { book: Book }) {
  const coverUrl = getMediaUrl(book.coverImage);

  if (!coverUrl) {
    return (
      <span className="flex h-16 w-12 items-center justify-center rounded-lg bg-slate-100 text-slate-400">
        <BookOpen aria-hidden="true" size={20} />
      </span>
    );
  }

  return (
    <span
      role="img"
      aria-label={`ปกหนังสือ ${book.title}`}
      className="block h-16 w-12 rounded-lg bg-slate-100 bg-cover bg-center shadow-sm"
      style={{ backgroundImage: `url("${coverUrl}")` }}
    />
  );
}
