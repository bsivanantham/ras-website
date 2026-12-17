import { put, list, del } from "@vercel/blob";
import type { ArchiveTarget } from "@/data/announcements";
import type { MonthStat } from "@/lib/analytics";

// Vercel Blob-backed key-value store.
// JSON data files are stored at ras-data/<key>.json in the Blob store.
// Gallery images are stored at their own paths (handled by the gallery API route).

// Only production touches live data; local and preview runs use a separate prefix.
export function dataPrefix(vercelEnv: string | undefined): string {
  return vercelEnv === "production" ? "ras-data/" : "ras-data-preview/";
}

const DATA_PREFIX = dataPrefix(process.env.VERCEL_ENV);

async function kvGet<T>(key: string): Promise<T | null> {
  try {
    const { blobs } = await list({ prefix: `${DATA_PREFIX}${key}.json`, limit: 10 });
    if (!blobs.length) return null;
    const latest = blobs.toSorted(
      (a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
    )[0];
    const res = await fetch(latest.url, { cache: "no-store" });
    if (!res.ok) return null;
    return res.json() as Promise<T>;
  } catch {
    return null;
  }
}

async function kvSet<T>(key: string, value: T): Promise<void> {
  // Delete any existing blobs at this path before writing new one
  const { blobs } = await list({ prefix: `${DATA_PREFIX}${key}.json` });
  if (blobs.length > 0) {
    await del(blobs.map((b) => b.url));
  }
  await put(`${DATA_PREFIX}${key}.json`, JSON.stringify(value), {
    access: "public",
    addRandomSuffix: false,
  });
}

export type StoredAnnouncement = {
  id: string;
  access: "public" | "member";
  badge: string;
  badgeColorKey: string;
  iconKey: string;
  title: string;
  description: string;
  date: string;
  href: string | null;
  actionLabel: string | null;
  done?: boolean;
  preview:
    | { type: "image"; src: string }
    | { type: "pdf"; src: string }
    | { type: "event"; month: string; day: string; location: string };
  order: number;
  createdAt: string;
  archive?: ArchiveTarget;
};

export type StoredEvent = {
  id: string;
  title: string;
  date: string;
  location: string;
  description: string;
  status: "upcoming" | "done";
};

export type StoredProvider = {
  id: string;
  name: string;
  category: string;
  description: string;
  website: string | null;
  websiteHref: string | null;
  email: string | null;
  phone: string | null;
  phone2?: string | null;
  email2?: string | null;
};

export type StoredPhoto = {
  id: string;
  src: string;
  alt: string;
  caption: string;
  order: number;
  uploadedAt: string;
  group?: string;
};

export type StoredMemorial = {
  id: string;
  name: string;
  shop: string | null;
  district: string | null;
  yearFrom: number | null;
  yearTo: number | null;
  photoSrc: string | null;
  tribute: string | null;
  order: number;
  createdAt: string;
};

export type StoredNewsletter = {
  id: string;
  title: string;
  date: string;
  summary: string;
  pdfUrl: string | null;
  sentAt: string | null;
  createdAt: string;
};

export type AuditEntry = {
  action: "create" | "update" | "delete";
  resource: "announcements" | "events" | "directory" | "gallery" | "memorials" | "resources";
  userId: string;
  source?: "panel" | "telegram";
  actor?: string;
  detail: string;
  timestamp: string;
};

export async function getAnnouncements(): Promise<StoredAnnouncement[] | null> {
  return kvGet<StoredAnnouncement[]>("announcements");
}
export async function setAnnouncements(data: StoredAnnouncement[]): Promise<void> {
  await kvSet("announcements", data);
}

export async function getEvents(): Promise<StoredEvent[] | null> {
  return kvGet<StoredEvent[]>("events");
}
export async function setEvents(data: StoredEvent[]): Promise<void> {
  await kvSet("events", data);
}

export async function getProviders(): Promise<StoredProvider[] | null> {
  return kvGet<StoredProvider[]>("providers");
}
export async function setProviders(data: StoredProvider[]): Promise<void> {
  await kvSet("providers", data);
}

export async function getGallery(): Promise<StoredPhoto[] | null> {
  return kvGet<StoredPhoto[]>("gallery");
}
export async function setGallery(data: StoredPhoto[]): Promise<void> {
  await kvSet("gallery", data);
}

export async function getMemorials(): Promise<StoredMemorial[] | null> {
  return kvGet<StoredMemorial[]>("memorials");
}
export async function setMemorials(data: StoredMemorial[]): Promise<void> {
  await kvSet("memorials", data);
}

export type StoredResource = {
  id: string;
  categoryId: "ras" | "ftc" | "stc" | "laws";
  title: string;
  description: string;
  type: "PDF" | "Image";
  access: "public" | "member";
  href: string;
  date?: string;
  addedAt: string;
};

export async function getResources(): Promise<StoredResource[] | null> {
  return kvGet<StoredResource[]>("resources");
}
export async function setResources(data: StoredResource[]): Promise<void> {
  await kvSet("resources", data);
}

export async function getAnalyticsHistory(): Promise<MonthStat[] | null> {
  return kvGet<MonthStat[]>("analytics_monthly");
}
export async function setAnalyticsHistory(data: MonthStat[]): Promise<void> {
  await kvSet("analytics_monthly", data);
}

export async function getNewsletters(): Promise<StoredNewsletter[] | null> {
  return kvGet<StoredNewsletter[]>("newsletters");
}
export async function setNewsletters(data: StoredNewsletter[]): Promise<void> {
  await kvSet("newsletters", data);
}

export async function appendAuditLog(entry: AuditEntry): Promise<void> {
  try {
    const existing = (await kvGet<AuditEntry[]>("audit_log")) ?? [];
    await kvSet("audit_log", [entry, ...existing].slice(0, 20));
  } catch {
    // Non-critical — don't fail the main operation
  }
}
export async function getAuditLog(): Promise<AuditEntry[]> {
  return (await kvGet<AuditEntry[]>("audit_log")) ?? [];
}
