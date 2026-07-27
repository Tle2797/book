"use client";

import { RefreshCw, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { dashboardService } from "@/services/dashboard.service";
import type { CacheLog, CacheStatus } from "@/types/dashboard";

export default function CacheDiagnosticsPage() {
  const [status, setStatus] = useState<CacheStatus | null>(null);
  const [logs, setLogs] = useState<CacheLog[]>([]);

  const load = useCallback(async () => {
    const [nextStatus, nextLogs] = await Promise.all([
      dashboardService.getCacheStatus(),
      dashboardService.getCacheLogs(),
    ]);
    setStatus(nextStatus);
    setLogs(nextLogs);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      dashboardService.getCacheStatus(),
      dashboardService.getCacheLogs(),
    ]).then(([nextStatus, nextLogs]) => {
      if (active) {
        setStatus(nextStatus);
        setLogs(nextLogs);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const clear = async () => {
    await dashboardService.clearBookCache();
    toast.success("ล้าง Cache หนังสือแล้ว");
    await load();
  };

  return (
    <AppShell requireAdmin>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-950">สถานะ Redis Cache</h1>
          <p className="mt-1 text-sm text-slate-600">
            หน้านี้เปิดใช้งานเฉพาะ Development
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => void load()}
            className="flex items-center gap-2 rounded-lg border px-4 py-2 text-sm"
          >
            <RefreshCw size={16} />
            รีเฟรช
          </button>
          <button
            onClick={() => void clear()}
            className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm text-white"
          >
            <Trash2 size={16} />
            ล้าง Cache หนังสือ
          </button>
        </div>
      </div>
      <section className="mt-6 grid gap-4 sm:grid-cols-3">
        <Status label="กำหนดค่า" active={status?.configured ?? false} />
        <Status label="เชื่อมต่อ" active={status?.connected ?? false} />
        <Status label="พร้อมใช้งาน" active={status?.ready ?? false} />
      </section>
      <section className="mt-6 overflow-hidden rounded-2xl border bg-white shadow-sm">
        <div className="border-b px-5 py-4 font-semibold">Cache Logs ล่าสุด</div>
        <div className="max-h-[500px] divide-y overflow-y-auto font-mono text-xs">
          {logs.map((log) => (
            <div key={`${log.timestamp}-${log.event}-${log.key}`} className="p-4">
              <span className="text-slate-400">{log.timestamp}</span>{" "}
              <span className="font-semibold text-blue-700">{log.event}</span>{" "}
              <span>{log.key}</span>
            </div>
          ))}
        </div>
      </section>
    </AppShell>
  );
}

function Status({ label, active }: { label: string; active: boolean }) {
  return (
    <article className="rounded-2xl border bg-white p-5 shadow-sm">
      <p className="text-sm text-slate-500">{label}</p>
      <p
        className={`mt-2 text-lg font-bold ${
          active ? "text-emerald-700" : "text-red-600"
        }`}
      >
        {active ? "ใช้งานได้" : "ไม่พร้อม"}
      </p>
    </article>
  );
}
