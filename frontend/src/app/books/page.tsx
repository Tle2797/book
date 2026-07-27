"use client";

import { BookOpen, Search, SlidersHorizontal } from "lucide-react";
import { useEffect, useState } from "react";
import { BookCard } from "@/components/books/book-card";
import { AppShell } from "@/components/layout/app-shell";
import { MemberPageHeader } from "@/components/layout/member-page-header";
import { Pagination } from "@/components/ui/pagination";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { getApiErrorMessage } from "@/lib/api";
import { bookService } from "@/services/book.service";
import { categoryService } from "@/services/category.service";
import type { Book, BookPaginationMeta, BookSort } from "@/types/book";
import type { Category } from "@/types/category";

const emptyMeta: BookPaginationMeta = {
  page: 1,
  limit: 12,
  total: 0,
  totalPages: 0,
};

export default function BooksPage() {
  const [books, setBooks] = useState<Book[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [meta, setMeta] = useState(emptyMeta);
  const [searchInput, setSearchInput] = useState("");
  const search = useDebouncedValue(searchInput.trim());
  const [categoryId, setCategoryId] = useState("");
  const [availableOnly, setAvailableOnly] = useState(false);
  const [sort, setSort] = useState<BookSort>("newest");
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    categoryService.findAll().then(setCategories).catch(() => {
      setError("ไม่สามารถโหลดหมวดหมู่ได้");
    });
  }, []);

  useEffect(() => {
    let active = true;

    bookService
      .findAll({
        search: search || undefined,
        categoryId: categoryId ? Number(categoryId) : undefined,
        availableOnly: availableOnly || undefined,
        sort,
        page,
        limit: 12,
      })
      .then((response) => {
        if (active) {
          setBooks(response.data);
          setMeta(response.meta);
          setError("");
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(
            getApiErrorMessage(requestError, "ไม่สามารถโหลดรายการหนังสือได้"),
          );
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [availableOnly, categoryId, page, search, sort]);

  return (
    <AppShell>
      <MemberPageHeader
        icon={BookOpen}
        eyebrow="คลังหนังสือ"
        title="ค้นหาหนังสือ"
        description={
          <>
          ค้นหาจากชื่อหนังสือ ผู้แต่ง หรือ ISBN และกรองตามหมวดหมู่
          </>
        }
      />

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div
          className="grid gap-3 lg:grid-cols-[minmax(240px,1fr)_220px_180px]"
        >
          <label className="relative">
            <span className="sr-only">ค้นหาหนังสือ</span>
            <Search
              aria-hidden="true"
              className="absolute left-3 top-3 text-slate-400"
              size={18}
            />
            <input
              value={searchInput}
              onChange={(event) => {
                setIsLoading(true);
                setPage(1);
                setSearchInput(event.target.value);
              }}
              placeholder="ชื่อหนังสือ ผู้แต่ง หรือ ISBN"
              className="h-11 w-full rounded-lg border border-slate-300 pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-3 focus:ring-blue-100"
            />
          </label>

          <select
            value={categoryId}
            onChange={(event) => {
              setCategoryId(event.target.value);
              setPage(1);
            }}
            className="h-11 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none focus:border-blue-500"
          >
            <option value="">ทุกหมวดหมู่</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>

          <select
            value={sort}
            onChange={(event) => {
              setSort(event.target.value as BookSort);
              setPage(1);
            }}
            className="h-11 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none focus:border-blue-500"
          >
            <option value="newest">เพิ่มล่าสุด</option>
            <option value="title">เรียงตามชื่อ</option>
            <option value="popular">ยืมมากที่สุด</option>
          </select>

        </div>

        <label className="mt-4 flex cursor-pointer items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={availableOnly}
            onChange={(event) => {
              setAvailableOnly(event.target.checked);
              setPage(1);
            }}
            className="h-4 w-4 rounded border-slate-300 text-blue-600"
          />
          <SlidersHorizontal aria-hidden="true" size={16} />
          แสดงเฉพาะหนังสือที่มีเล่มว่าง
        </label>
      </section>

      <div className="mt-6 flex items-center justify-between">
        <p className="text-sm text-slate-600">
          พบ <strong className="text-slate-950">{meta.total}</strong> รายการ
        </p>
      </div>

      {isLoading ? (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, index) => (
            <div
              key={index}
              className="h-80 animate-pulse rounded-2xl bg-slate-200"
            />
          ))}
        </div>
      ) : error ? (
        <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-sm text-red-700">
          {error}
        </div>
      ) : books.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <BookOpen className="mx-auto text-slate-400" size={40} />
          <h2 className="mt-3 font-semibold text-slate-900">
            ไม่พบหนังสือตามเงื่อนไข
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            ลองเปลี่ยนคำค้นหาหรือตัวกรองแล้วค้นหาอีกครั้ง
          </p>
        </div>
      ) : (
        <>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {books.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>
          <Pagination
            page={meta.page}
            totalPages={meta.totalPages}
            onChange={(nextPage) => {
              setIsLoading(true);
              setPage(nextPage);
            }}
          />
        </>
      )}
    </AppShell>
  );
}
