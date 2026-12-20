/**
 * On-device visit history (T2.7, ADR-026). Finished visit cards are kept in this browser's
 * localStorage only: never sent to a server. Entries are validated on read; anything malformed
 * or from an older schema is skipped, never trusted.
 */
import { z } from "zod";
import { visitCardExportSchema, type VisitCardExport } from "@/domain/visitCardExport";

export const VISITS_KEY = "v0uch.visits.v1";
/** Keep the newest N visits; older ones drop off so storage stays small. */
export const MAX_VISITS = 50;

export const SHARE_CHANNELS = ["whatsapp", "sms", "email", "copy", "card-json", "session-log"] as const;
export type ShareChannel = (typeof SHARE_CHANNELS)[number];

const storedVisitSchema = z.object({
  id: z.string().min(1),
  savedAt: z.string(),
  /** How the rep used the card (opened WhatsApp, copied, downloaded…). Never means "delivered". */
  usedVia: z.array(z.enum(SHARE_CHANNELS)),
  card: visitCardExportSchema,
});
export type StoredVisit = z.infer<typeof storedVisitSchema>;

/** The minimal slice of the Web Storage API the store needs (so tests can pass a fake). */
export type KeyValueStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export interface VisitStore {
  list(): StoredVisit[];
  get(id: string): StoredVisit | null;
  /** Insert or update by session id. Keeps usedVia from an earlier save. */
  save(card: VisitCardExport, now?: Date): StoredVisit;
  markUsed(id: string, channel: ShareChannel): void;
  remove(id: string): void;
  clear(): void;
}

export function createVisitStore(storage: KeyValueStorage | null): VisitStore {
  const read = (): StoredVisit[] => {
    if (!storage) return [];
    let raw: unknown;
    try {
      raw = JSON.parse(storage.getItem(VISITS_KEY) ?? "[]");
    } catch {
      return [];
    }
    if (!Array.isArray(raw)) return [];
    return raw.flatMap((v) => {
      const parsed = storedVisitSchema.safeParse(v);
      return parsed.success ? [parsed.data] : [];
    });
  };

  const write = (visits: StoredVisit[]) => {
    if (!storage) return;
    try {
      storage.setItem(VISITS_KEY, JSON.stringify(visits.slice(0, MAX_VISITS)));
    } catch {
      // Storage full or blocked (private mode): history is a convenience, the debrief still works.
    }
  };

  return {
    list: () => read().sort((a, b) => b.card.meta.startedAt.localeCompare(a.card.meta.startedAt)),
    get: (id) => read().find((v) => v.id === id) ?? null,
    save(card, now = new Date()) {
      const visits = read();
      const existing = visits.find((v) => v.id === card.meta.sessionId);
      const visit: StoredVisit = { id: card.meta.sessionId, savedAt: now.toISOString(), usedVia: existing?.usedVia ?? [], card };
      write([visit, ...visits.filter((v) => v.id !== visit.id)]);
      return visit;
    },
    markUsed(id, channel) {
      const visits = read();
      const v = visits.find((x) => x.id === id);
      if (!v || v.usedVia.includes(channel)) return;
      v.usedVia = [...v.usedVia, channel];
      write(visits);
    },
    remove: (id) => write(read().filter((v) => v.id !== id)),
    clear: () => storage?.removeItem(VISITS_KEY),
  };
}

/** Browser store, or a no-op store when storage is unavailable (SSR, blocked cookies). */
export function browserVisitStore(): VisitStore {
  try {
    return createVisitStore(typeof window === "undefined" ? null : window.localStorage);
  } catch {
    return createVisitStore(null);
  }
}

const CHANNEL_LABELS: Record<ShareChannel, string> = {
  whatsapp: "WhatsApp opened",
  sms: "SMS opened",
  email: "Email opened",
  copy: "Text copied",
  "card-json": "Card downloaded",
  "session-log": "Log downloaded",
};
export const channelLabel = (c: ShareChannel) => CHANNEL_LABELS[c];
