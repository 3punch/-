// ذخیرهٔ IndexedDB (سند طراحی، بخش ۱۰.۲)
// یک اسلات فعال برای هر سناریو. متای پایان‌ها جدا نگه داشته می‌شود.

export type ScenarioId = 'aida' | 'saman' | 'narges' | 'kian';

export type SaveRecord = {
  scenario: ScenarioId;
  /** وضعیت کامل روایت inkjs (ToJson از story.state) */
  inkJsonState: string;
  episode: 1 | 2 | 3;
  updatedAt: string;
  /** آخرین تصویر نمایش‌داده‌شده، چون تگ تصویر فقط در ابتدای گره می‌آید */
  art?: string;
};

export type Meta = {
  /** پایان‌های دیده‌شده به تفکیک سناریو */
  cleared: Partial<Record<ScenarioId, string[]>>;
};

const DB_NAME = 'chaharrah';
const DB_VERSION = 1;
const STORE_SAVES = 'saves';
const STORE_META = 'meta';
const META_KEY = 'meta';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      if (!('indexedDB' in globalThis)) {
        reject(new Error('مرورگر از ذخیرهٔ محلی پشتیبانی نمی‌کند.'));
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_SAVES)) {
          db.createObjectStore(STORE_SAVES, { keyPath: 'scenario' });
        }
        if (!db.objectStoreNames.contains(STORE_META)) {
          db.createObjectStore(STORE_META, { keyPath: 'key' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error ?? new Error('باز کردن ذخیره ناموفق بود.'));
    });
  }
  return dbPromise;
}

function run<T>(store: string, mode: IDBTransactionMode, op: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(store, mode);
        const req = op(tx.objectStore(store));
        tx.oncomplete = () => resolve(req.result);
        tx.onerror = () => reject(tx.error ?? new Error('تراکنش ذخیره ناموفق بود.'));
        tx.onabort = () => reject(tx.error ?? new Error('تراکنش ذخیره لغو شد.'));
      }),
  );
}

export function getSave(scenario: ScenarioId): Promise<SaveRecord | undefined> {
  return run<SaveRecord | undefined>(STORE_SAVES, 'readonly', (s) => s.get(scenario));
}

export function putSave(record: SaveRecord): Promise<IDBValidKey> {
  return run(STORE_SAVES, 'readwrite', (s) => s.put(record));
}

export function deleteSave(scenario: ScenarioId): Promise<undefined> {
  return run(STORE_SAVES, 'readwrite', (s) => s.delete(scenario));
}

export async function getMeta(): Promise<Meta> {
  const row = await run<{ key: string; value: Meta } | undefined>(STORE_META, 'readonly', (s) =>
    s.get(META_KEY),
  );
  return row?.value ?? { cleared: {} };
}

export async function markCleared(scenario: ScenarioId, endingId: string): Promise<void> {
  const meta = await getMeta();
  const list = new Set(meta.cleared[scenario] ?? []);
  list.add(endingId);
  meta.cleared[scenario] = [...list];
  await run(STORE_META, 'readwrite', (s) => s.put({ key: META_KEY, value: meta }));
}

/** نقطهٔ ذخیره: هر بار که روایت به یک انتخاب یا پایان می‌رسد (نه دکمهٔ دستی). */
export function episodeOf(knotName: string): 1 | 2 | 3 {
  const m = /_ep([123])_/.exec(knotName);
  return m ? (Number(m[1]) as 1 | 2 | 3) : 1;
}
