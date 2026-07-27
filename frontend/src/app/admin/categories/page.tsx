"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  FolderPlus,
  Pencil,
  Plus,
  Save,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { AppShell } from "@/components/layout/app-shell";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { getApiErrorMessage } from "@/lib/api";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { categoryService } from "@/services/category.service";
import type { Category } from "@/types/category";

const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "ชื่อหมวดหมู่ต้องมีอย่างน้อย 2 ตัวอักษร")
    .max(100),
  description: z.string().trim().max(1_000),
});

type CategoryFormValues = z.infer<typeof categorySchema>;

export default function AdminCategoriesPage() {
  return (
    <AppShell requireAdmin>
      <AdminCategoriesContent />
    </AppShell>
  );
}

function AdminCategoriesContent() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [searchInput, setSearchInput] = useState("");
  const search = useDebouncedValue(searchInput.trim());
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deletingCategory, setDeletingCategory] = useState<Category | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState("");

  const loadCategories = useCallback(async () => {
    try {
      setCategories(await categoryService.findAll());
      setError("");
    } catch (requestError: unknown) {
      setError(
        getApiErrorMessage(requestError, "ไม่สามารถโหลดหมวดหมู่ได้"),
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    categoryService
      .findAll()
      .then((response) => {
        if (!active) return;
        setCategories(response);
        setError("");
      })
      .catch((requestError: unknown) => {
        if (!active) return;
        setError(
          getApiErrorMessage(requestError, "ไม่สามารถโหลดหมวดหมู่ได้"),
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const visibleCategories = useMemo(() => {
    const keyword = search.trim().toLocaleLowerCase("th-TH");
    if (!keyword) return categories;
    return categories.filter(
      (category) =>
        category.name.toLocaleLowerCase("th-TH").includes(keyword) ||
        category.description
          ?.toLocaleLowerCase("th-TH")
          .includes(keyword),
    );
  }, [categories, search]);

  const confirmDelete = async () => {
    if (!deletingCategory) return;
    setIsDeleting(true);
    try {
      await categoryService.remove(deletingCategory.id);
      toast.success("ลบหมวดหมู่เรียบร้อยแล้ว");
      setDeletingCategory(null);
      await loadCategories();
    } catch (requestError: unknown) {
      toast.error(
        getApiErrorMessage(requestError, "ไม่สามารถลบหมวดหมู่ได้"),
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-950">
            หมวดหมู่หนังสือ
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            เพิ่ม แก้ไข และจัดการหมวดหมู่สำหรับหนังสือในระบบ
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingCategory(null);
            setDialogOpen(true);
          }}
          className="flex h-11 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Plus aria-hidden="true" size={18} />
          เพิ่มหมวดหมู่
        </button>
      </div>

      <div
        className="mt-6 flex gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
      >
        <label className="relative flex-1">
          <span className="sr-only">ค้นหาหมวดหมู่</span>
          <Search
            className="absolute left-3 top-3 text-slate-400"
            aria-hidden="true"
            size={18}
          />
          <input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            className="h-11 w-full rounded-lg border border-slate-300 pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-3 focus:ring-blue-100"
            placeholder="ค้นหาชื่อหมวดหมู่หรือคำอธิบาย"
          />
        </label>
      </div>

      <section className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="font-semibold text-slate-950">
            หมวดหมู่ทั้งหมด {visibleCategories.length} รายการ
          </h2>
        </div>

        {isLoading ? (
          <p className="p-10 text-center text-sm text-slate-500">
            กำลังโหลดข้อมูล...
          </p>
        ) : error ? (
          <p className="p-10 text-center text-sm text-red-600">{error}</p>
        ) : visibleCategories.length === 0 ? (
          <p className="p-10 text-center text-sm text-slate-500">
            ไม่พบหมวดหมู่
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="w-24 px-5 py-3 text-center font-medium">
                    ลำดับ
                  </th>
                  <th className="min-w-48 px-5 py-3 font-medium">
                    ชื่อหมวดหมู่
                  </th>
                  <th className="min-w-80 px-5 py-3 font-medium">คำอธิบาย</th>
                  <th className="w-36 px-5 py-3 text-center font-medium">
                    จำนวนหนังสือ
                  </th>
                  <th className="w-32 px-5 py-3 text-right font-medium">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleCategories.map((category, index) => (
                  <tr key={category.id} className="hover:bg-slate-50">
                    <td className="px-5 py-4 text-center font-medium text-slate-500">
                      {index + 1}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                          <FolderPlus aria-hidden="true" size={19} />
                        </span>
                        <span className="font-semibold text-slate-950">
                          {category.name}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-slate-600">
                      {category.description || "ไม่มีคำอธิบาย"}
                    </td>
                    <td className="px-5 py-4 text-center">
                      <span className="inline-flex rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                        {category.bookCount} เล่ม
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCategory(category);
                            setDialogOpen(true);
                          }}
                          className="rounded-lg bg-amber-400 p-2 text-amber-950 hover:bg-amber-500"
                          aria-label={`แก้ไข ${category.name}`}
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingCategory(category)}
                          className="rounded-lg bg-red-600 p-2 text-white hover:bg-red-700"
                          aria-label={`ลบ ${category.name}`}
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

      <ConfirmDialog
        open={Boolean(deletingCategory)}
        title="ยืนยันการลบหมวดหมู่"
        description={
          deletingCategory
            ? `ต้องการลบ “${deletingCategory.name}” ใช่หรือไม่? หมวดหมู่ที่มีหนังสืออยู่จะไม่สามารถลบได้`
            : ""
        }
        confirmLabel="ลบหมวดหมู่"
        isLoading={isDeleting}
        onClose={() => setDeletingCategory(null)}
        onConfirm={() => void confirmDelete()}
      />

      {dialogOpen ? (
        <CategoryDialog
          category={editingCategory}
          onClose={() => {
            setDialogOpen(false);
            setEditingCategory(null);
          }}
          onSaved={async () => {
            setDialogOpen(false);
            setEditingCategory(null);
            await loadCategories();
          }}
        />
      ) : null}
    </>
  );
}

function CategoryDialog({
  category,
  onClose,
  onSaved,
}: {
  category: Category | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: category?.name ?? "",
      description: category?.description ?? "",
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

  const submit = async (values: CategoryFormValues) => {
    try {
      const payload = {
        name: values.name,
        description: values.description || undefined,
      };
      if (category) {
        await categoryService.update(category.id, payload);
        toast.success("แก้ไขหมวดหมู่เรียบร้อยแล้ว");
      } else {
        await categoryService.create(payload);
        toast.success("เพิ่มหมวดหมู่เรียบร้อยแล้ว");
      }
      await onSaved();
    } catch (requestError: unknown) {
      toast.error(
        getApiErrorMessage(requestError, "ไม่สามารถบันทึกหมวดหมู่ได้"),
      );
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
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
        aria-labelledby="category-dialog-title"
        className="relative w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2
              id="category-dialog-title"
              className="text-xl font-bold text-slate-950"
            >
              {category ? "แก้ไขหมวดหมู่" : "เพิ่มหมวดหมู่"}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              ระบุชื่อและคำอธิบายของหมวดหมู่หนังสือ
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

        <form onSubmit={handleSubmit(submit)} noValidate>
          <div className="space-y-5 p-6">
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-slate-800">
                ชื่อหมวดหมู่
              </span>
              <input
                autoFocus
                className={`h-11 w-full rounded-lg border px-3 text-sm outline-none focus:border-blue-500 focus:ring-3 focus:ring-blue-100 ${
                  errors.name ? "border-red-400" : "border-slate-300"
                }`}
                {...register("name")}
              />
              {errors.name ? (
                <span className="mt-1.5 block text-xs text-red-600">
                  {errors.name.message}
                </span>
              ) : null}
            </label>

            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-slate-800">
                คำอธิบาย
              </span>
              <textarea
                rows={5}
                className={`w-full rounded-lg border px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-3 focus:ring-blue-100 ${
                  errors.description ? "border-red-400" : "border-slate-300"
                }`}
                {...register("description")}
              />
              {errors.description ? (
                <span className="mt-1.5 block text-xs text-red-600">
                  {errors.description.message}
                </span>
              ) : null}
            </label>
          </div>

          <footer className="flex flex-col-reverse gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4 sm:flex-row sm:justify-end">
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
              disabled={isSubmitting}
              className="flex h-11 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              <Save aria-hidden="true" size={17} />
              {isSubmitting ? "กำลังบันทึก..." : "บันทึกข้อมูล"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}
