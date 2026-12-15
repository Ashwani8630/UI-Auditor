import { AuditReportSchema, type AuditReport } from "@/lib/schema";

export interface AuditHistoryItem {
  id: string;
  fileName: string;
  createdAt: string;
  thumbnailDataUrl: string | null;
  report: AuditReport;
}

const STORAGE_KEY = "ui-auditor:history:v1";
const HISTORY_EVENT = "ui-auditor:history-changed";
const MAX_HISTORY_ITEMS = 15;
const EMPTY_HISTORY: AuditHistoryItem[] = [];

let cachedRaw: string | null = null;
let cachedItems: AuditHistoryItem[] = EMPTY_HISTORY;

function isValidHistoryItem(value: unknown): value is AuditHistoryItem {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;

  if (
    typeof candidate.id !== "string" ||
    typeof candidate.fileName !== "string" ||
    typeof candidate.createdAt !== "string"
  ) {
    return false;
  }

  if (
    candidate.thumbnailDataUrl !== null &&
    typeof candidate.thumbnailDataUrl !== "string"
  ) {
    return false;
  }

  const parsedReport = AuditReportSchema.safeParse(candidate.report);
  return parsedReport.success;
}

export function getAuditHistorySnapshot(): AuditHistoryItem[] {
  if (typeof window === "undefined") return EMPTY_HISTORY;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) {
      return cachedItems;
    }

    cachedRaw = raw;
    if (!raw) {
      cachedItems = EMPTY_HISTORY;
      return cachedItems;
    }

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      cachedItems = EMPTY_HISTORY;
      return cachedItems;
    }

    cachedItems = parsed.filter(isValidHistoryItem).slice(0, MAX_HISTORY_ITEMS);
    return cachedItems;
  } catch {
    cachedItems = EMPTY_HISTORY;
    return cachedItems;
  }
}

export function getAuditHistoryServerSnapshot(): AuditHistoryItem[] {
  return EMPTY_HISTORY;
}

export function subscribeAuditHistory(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === STORAGE_KEY) {
      callback();
    }
  };

  const handleCustom = () => callback();

  window.addEventListener("storage", handleStorage);
  window.addEventListener(HISTORY_EVENT, handleCustom);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(HISTORY_EVENT, handleCustom);
  };
}

function notifyHistoryChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(HISTORY_EVENT));
  }
}

function persistHistory(items: AuditHistoryItem[]): void {
  if (typeof window === "undefined") return;

  const trimmed = items.slice(0, MAX_HISTORY_ITEMS);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
    notifyHistoryChanged();
  } catch {
    // If localStorage quota is tight, strip older thumbnails and retry
    const compact = trimmed.map((entry, index) =>
      index < 3 ? entry : { ...entry, thumbnailDataUrl: null },
    );
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(compact));
      notifyHistoryChanged();
    } catch {
      const minimal = compact.map((entry) => ({
        ...entry,
        thumbnailDataUrl: null,
      }));
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(minimal));
        notifyHistoryChanged();
      } catch {
        // Ignore storage failure so UI remains usable
      }
    }
  }
}

export function addAuditHistoryItem(
  item: Omit<AuditHistoryItem, "id" | "createdAt">,
): void {
  const id =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  const nextItem: AuditHistoryItem = {
    id,
    createdAt: new Date().toISOString(),
    fileName: item.fileName,
    thumbnailDataUrl: item.thumbnailDataUrl,
    report: item.report,
  };

  const current = getAuditHistorySnapshot();
  persistHistory([nextItem, ...current]);
}

export function removeAuditHistoryItem(id: string): void {
  const next = getAuditHistorySnapshot().filter((item) => item.id !== id);
  persistHistory(next);
}

export function clearAllAuditHistory(): void {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      cachedRaw = null;
      cachedItems = EMPTY_HISTORY;
      notifyHistoryChanged();
    } catch {
      // Ignore storage errors
    }
  }
}

/**
 * Creates a crisp WebP/JPEG preview data URL (up to 1280px wide) so reopened
 * history items stay sharp without exceeding localStorage limits.
 */
export async function createThumbnailDataUrl(
  file: File,
  maxWidth = 1280,
): Promise<string | null> {
  if (typeof window === "undefined") return null;

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = "async";

    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("Image load failed"));
      img.src = objectUrl;
    });

    const scale =
      img.naturalWidth > maxWidth ? maxWidth / img.naturalWidth : 1;
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    const webpUrl = canvas.toDataURL("image/webp", 0.88);
    if (webpUrl.startsWith("data:image/webp")) {
      return webpUrl;
    }
    return canvas.toDataURL("image/jpeg", 0.86);
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function formatHistoryDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}
