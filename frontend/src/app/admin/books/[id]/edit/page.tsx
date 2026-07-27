"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { BookForm } from "@/components/admin/book-form";
import { AppShell } from "@/components/layout/app-shell";
import { getApiErrorMessage } from "@/lib/api";
import { bookService } from "@/services/book.service";
import type { Book } from "@/types/book";

export default function EditBookPage() {
  return (
    <AppShell requireAdmin>
      <EditBookContent />
    </AppShell>
  );
}

function EditBookContent() {
  const params = useParams<{ id: string }>();
  const bookId = Number(params.id);
  const isValidBookId = Number.isInteger(bookId) && bookId > 0;
  const [book, setBook] = useState<Book | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isValidBookId) {
      return;
    }

    bookService
      .findOne(bookId)
      .then(setBook)
      .catch((requestError: unknown) => {
        setError(
          getApiErrorMessage(requestError, "ไม่สามารถโหลดข้อมูลหนังสือได้"),
        );
      })
      .finally(() => setIsLoading(false));
  }, [bookId, isValidBookId]);

  if (!isValidBookId) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center text-red-700">
        รหัสหนังสือไม่ถูกต้อง
      </div>
    );
  }

  if (isLoading) {
    return <div className="h-96 animate-pulse rounded-2xl bg-slate-200" />;
  }

  if (error || !book) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center text-red-700">
        {error || "ไม่พบหนังสือ"}
      </div>
    );
  }

  return <BookForm book={book} />;
}
