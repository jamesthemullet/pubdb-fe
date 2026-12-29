"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  type AdminDailyRequestPoint,
  type AdminUserDetail,
  normalizeAdminUserDetail,
} from "@/lib/normalizeAdminUserDetail";
import type { EngagementBadge } from "@/lib/normalizeAdminUsers";
import styles from "./AdminUserDetailView.module.css";

const ENGAGEMENT_LABELS: Record<EngagementBadge, string> = {
  "never-started": "Never started",
  "tried-and-left": "Tried and left",
  active: "Active",
  "hitting-limits": "Hitting limits",
};

function formatDate(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function niceCeil(value: number): number {
  if (value <= 0) return 1;
  const exp = Math.floor(Math.log10(value));
  const base = 10 ** exp;
  for (const step of [1, 2, 5, 10]) {
    if (value <= step * base) return step * base;
  }
  return 10 * base;
}

function DailyRequestsChart({ data }: { data: AdminDailyRequestPoint[] }): React.JSX.Element {
  const W = 900;
  const H = 160;
  const ML = 32;
  const MT = 10;
  const MB = 24;
  const cW = W - ML;
  const cH = H - MT - MB;
  const n = data.length;
  const niceMax = niceCeil(Math.max(1, ...data.map((p) => p.count)));
  const slotW = cW / Math.max(n, 1);
  const barWidth = Math.max(slotW * 0.72, 3);
  const gapX = (slotW - barWidth) / 2;

  const barX = (i: number) => ML + i * slotW + gapX;
  const barHeight = (v: number) => (v / niceMax) * cH;
  const barY = (v: number) => MT + cH - barHeight(v);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={styles.chartSvg} aria-hidden="true">
      <line x1={ML} y1={MT + cH} x2={W} y2={MT + cH} stroke="#e8e8e4" strokeWidth="1" />
      {data.map((p, i) => (
        <rect
          key={p.date}
          x={barX(i)}
          y={barY(p.count)}
          width={barWidth}
          height={Math.max(barHeight(p.count), p.count > 0 ? 1 : 0)}
          fill={i === n - 1 ? "#2563eb" : "#555555"}
          rx="2"
        />
      ))}
    </svg>
  );
}

export default function AdminUserDetailView({
  userId,
}: {
  userId: string;
}): React.JSX.Element {
  const [data, setData] = useState<AdminUserDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchDetail(): Promise<void> {
      try {
        setLoading(true);
        setError(null);
        const res = await fetch(`/api/admin/users/${userId}`);
        if (!res.ok) throw new Error(`Failed to load user: ${res.status}`);
        const raw: unknown = await res.json();
        const normalized = normalizeAdminUserDetail(raw);
        if (cancelled) return;
        if (!normalized) throw new Error("Failed to load user");
        setData(normalized);
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Failed to load user");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchDetail();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  return (
    <div className={styles.page}>
      <Link href="/admin" className={styles.backLink}>
        ← Back to users
      </Link>

      {loading && <div className={styles.loading}>Loading user…</div>}
      {!loading && error && <div className={styles.error}>{error}</div>}

      {!loading && !error && data && (
        <>
          <div className={styles.profile}>
            <h1 className={styles.title}>{data.displayName}</h1>
            {data.email && <span className={styles.email}>{data.email}</span>}
            <div className={styles.profileMeta}>
              <span>Signed up {formatDate(data.signedUpAt)}</span>
              <span>Last active {formatDate(data.lastActiveAt)}</span>
              <span>{data.requestsLast30Days.toLocaleString()} requests (30d)</span>
              {data.engagement && (
                <span className={styles.badge} data-variant={data.engagement}>
                  {ENGAGEMENT_LABELS[data.engagement]}
                </span>
              )}
            </div>
          </div>

          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>API keys</h2>
            {data.keys.length === 0 ? (
              <div className={styles.empty}>No API keys.</div>
            ) : (
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th scope="col">Name</th>
                    <th scope="col">Key</th>
                    <th scope="col">Tier</th>
                    <th scope="col">Status</th>
                    <th scope="col">Last used</th>
                    <th scope="col">Uses</th>
                  </tr>
                </thead>
                <tbody>
                  {data.keys.map((key) => (
                    <tr key={key.id}>
                      <td>{key.name}</td>
                      <td>{key.keyPrefix}</td>
                      <td>{key.tier}</td>
                      <td>{key.isActive ? "Active" : "Revoked"}</td>
                      <td>{formatDate(key.lastUsed)}</td>
                      <td className={styles.colNum}>{key.usageCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>

          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Requests by endpoint</h2>
            {data.breakdown.length === 0 ? (
              <div className={styles.empty}>No requests yet.</div>
            ) : (
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th scope="col">Method</th>
                    <th scope="col">Path</th>
                    <th scope="col">Status</th>
                    <th scope="col">Count</th>
                  </tr>
                </thead>
                <tbody>
                  {data.breakdown.map((row) => (
                    <tr key={`${row.method}-${row.path}-${row.statusCode}`}>
                      <td>{row.method}</td>
                      <td>{row.path}</td>
                      <td>{row.statusCode}</td>
                      <td className={styles.colNum}>{row.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>

          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Requests, last 30 days</h2>
            {data.requestsLast30Days === 0 ? (
              <div className={styles.empty}>No requests yet.</div>
            ) : (
              <DailyRequestsChart data={data.dailyRequests} />
            )}
          </section>
        </>
      )}
    </div>
  );
}
