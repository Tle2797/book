import { BookForm } from "@/components/admin/book-form";
import { AppShell } from "@/components/layout/app-shell";

export default function CreateBookPage() {
  return (
    <AppShell requireAdmin>
      <BookForm />
    </AppShell>
  );
}
