import { BookOpen, LibraryBig } from "lucide-react";
import Link from "next/link";
import { getMediaUrl } from "@/lib/media-url";
import type { Book } from "@/types/book";

interface BookCardProps {
  book: Book;
}

export function BookCard({ book }: BookCardProps) {
  const isAvailable = book.availableQuantity > 0;
  const coverUrl = getMediaUrl(book.coverImage);

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div
        className="flex h-48 items-center justify-center bg-gradient-to-br from-blue-50 to-slate-100 bg-cover bg-center text-blue-600"
        style={coverUrl ? { backgroundImage: `url("${coverUrl}")` } : undefined}
        role={coverUrl ? "img" : undefined}
        aria-label={coverUrl ? `รูปปก ${book.title}` : undefined}
      >
        {!coverUrl ? (
          <BookOpen aria-hidden="true" size={52} strokeWidth={1.5} />
        ) : null}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
            {book.category.name}
          </span>
          <div className="flex flex-wrap justify-end gap-2">
            {book.activeReservationCount > 0 ? (
              <span className="rounded-full bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-700">
                มีผู้จอง {book.activeReservationCount} คน
              </span>
            ) : null}
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                isAvailable
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-amber-50 text-amber-700"
              }`}
            >
              {isAvailable ? "มีหนังสือว่าง" : "ถูกยืมหมด"}
            </span>
          </div>
        </div>
        <h2 className="line-clamp-2 text-lg font-semibold text-slate-950">
          {book.title}
        </h2>
        <p className="mt-1 text-sm text-slate-600">โดย {book.author}</p>
        <div className="mt-auto flex items-center justify-between pt-5 text-xs text-slate-500">
          <span className="flex items-center gap-1.5">
            <LibraryBig aria-hidden="true" size={15} />
            ว่าง {book.availableQuantity}/{book.totalQuantity} เล่ม
          </span>
          <Link
            href={`/books/${book.id}`}
            className="font-semibold text-blue-700 hover:underline"
          >
            ดูรายละเอียด
          </Link>
        </div>
      </div>
    </article>
  );
}
