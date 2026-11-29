"use client";

import { useEffect, useState } from "react";

function fmt(paise: number) {
  return `₹${(paise / 100).toLocaleString("en-IN")}`;
}

export function SummaryCards({ savedTick }: { savedTick: number }) {
  const [data, setData] = useState<{ owedToMe: number; iOwe: number; overdue: number } | null>(null);

  useEffect(() => {
    async function load() {
      const [owedRes, iOweRes, overdueRes] = await Promise.all([
        fetch("/api/entries?direction=OWED_TO_ME&status=PENDING"),
        fetch("/api/entries?direction=I_OWE&status=PENDING"),
        fetch("/api/entries?status=PENDING"),
      ]);
      const [owedData, iOweData, allPending] = await Promise.all([
        owedRes.json(),
        iOweRes.json(),
        overdueRes.json(),
      ]);
      const now = new Date();
      const overdue = (allPending.entries ?? []).filter(
        (e: { dueDate?: string }) => e.dueDate && new Date(e.dueDate) < now
      ).length;
      setData({
        owedToMe: (owedData.entries ?? []).reduce((s: number, e: { amountPaise?: number }) => s + (e.amountPaise ?? 0), 0),
        iOwe: (iOweData.entries ?? []).reduce((s: number, e: { amountPaise?: number }) => s + (e.amountPaise ?? 0), 0),
        overdue,
      });
    }
    load().catch(() => {});
  }, [savedTick]);

  if (!data) {
    return (
      <div className="grid grid-cols-3 gap-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="shimmer h-20 rounded-card border border-border" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-3 gap-3">
      <Card
        label="Owed to me"
        value={fmt(data.owedToMe)}
        color="text-success"
      />
      <Card
        label="I owe"
        value={fmt(data.iOwe)}
        color="text-error"
      />
      <Card
        label="Overdue"
        value={String(data.overdue)}
        color={data.overdue > 0 ? "text-error" : "text-text-light"}
      />
    </div>
  );
}

function Card({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="flex flex-col items-center rounded-card border border-border bg-card p-3 shadow-card transition-all hover:shadow-card-hover">
      <p className={`font-serif text-xl font-bold ${color} leading-tight`}>{value}</p>
      <p className="mt-0.5 text-center text-[10px] font-medium uppercase tracking-wide text-text-light">
        {label}
      </p>
    </div>
  );
}
