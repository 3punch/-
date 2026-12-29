// نقطهٔ ورود: منو، شروع/ادامه، حلقهٔ روایت، ذخیرهٔ خودکار.
import './styles.css';
import type { Story } from 'inkjs';
import {
  deleteSave,
  episodeOf,
  getMeta,
  getSave,
  markCleared,
  putSave,
  type ScenarioId,
} from './save';
import { advance, endingOf, loadStory } from './story';
import {
  appendBeats,
  renderChoices,
  renderEnding,
  renderError,
  renderMenu,
  renderPlay,
  setArt,
  type PlayRefs,
  type ScenarioCard,
} from './ui';

type Catalog = { id: ScenarioId; title: string; role: string; playable: boolean }[];

// فقط آیدا در MVP قابل شروع است. بقیه در فاز بعد.
const CATALOG: Catalog = [
  { id: 'aida', title: 'نسخهٔ نهایی', role: 'آیدا · دانشجوی ارشد، ۲۴ ساعت تا دفاع', playable: true },
  { id: 'saman', title: 'شیفت پنج', role: 'سامان · راننده، شب', playable: false },
  { id: 'narges', title: 'تخت خالی', role: 'نرگس · پرستار اورژانس', playable: false },
  { id: 'kian', title: 'لیست ۱۸ نفره', role: 'کیان · مربی آکادمی', playable: false },
];

const TITLES: Record<ScenarioId, string> = Object.fromEntries(
  CATALOG.map((c) => [c.id, c.title]),
) as Record<ScenarioId, string>;

// یک بار بالا می‌آید؛ ری‌رندر منو از همین‌جا.
async function showMenu(): Promise<void> {
  const meta = await getMeta();
  const cards: ScenarioCard[] = [];
  for (const c of CATALOG) {
    const save = await getSave(c.id);
    cards.push({
      id: c.id,
      title: c.title,
      role: c.role,
      playable: c.playable,
      hasSave: Boolean(save),
      clearedEndings: meta.cleared[c.id] ?? [],
    });
  }
  renderMenu(cards, {
    onStart: (id) => void startScenario(id, false),
    onRestart: (id) => {
      if (!confirm('شروع دوباره، ذخیرهٔ فعلی این سناریو را پاک می‌کند. ادامه می‌دهی؟')) return;
      void deleteSave(id).then(() => startScenario(id, true));
    },
  });
}

let stopTimer: (() => void) | null = null;

async function startScenario(id: ScenarioId, fresh: boolean): Promise<void> {
  try {
    const story = await loadStory(id);
    const save = fresh ? undefined : await getSave(id);
    let art: string | undefined;
    if (save) {
      story.state.LoadJson(save.inkJsonState);
      art = save.art;
    }
    const refs = renderPlay({
      title: TITLES[id],
      art,
      onExit: () => {
        stopTimer?.();
        void showMenu();
      },
    });
    await runFrom(id, story, refs, art, Boolean(save));
  } catch (e) {
    renderError(e instanceof Error ? e.message : 'خطای ناشناخته', () => void showMenu());
  }
}

// حلقهٔ اصلی: خط‌ها را نشان می‌دهد، تا انتخاب جلو می‌رود و ذخیره می‌کند.
async function runFrom(
  id: ScenarioId,
  story: Story,
  refs: PlayRefs,
  startArt: string | undefined,
  resumed: boolean,
): Promise<void> {
  // resumed: متن گرهٔ فعلی قبلاً دیده شده؛ بعد از ادامه فقط انتخاب‌های فعلی می‌آیند.
  void resumed;
  let art = startArt;

  for (;;) {
    const step = advance(story, art);
    art = step.art;
    setArt(refs, art);
    appendBeats(refs, step.beats);

    if (step.ended) {
      const ending = endingOf(story);
      await deleteSave(id);
      if (ending) await markCleared(id, ending);
      renderEnding(TITLES[id], ending || 'بی‌پایان', () => void showMenu());
      return;
    }

    // ذخیرهٔ خودکار در نقطهٔ انتظار انتخاب (کامل‌ترین نقطهٔ قابل بازگشت).
    await putSave({
      scenario: id,
      inkJsonState: story.state.ToJson(),
      episode: episodeOf(currentKnotName(story)),
      updatedAt: new Date().toISOString(),
      art,
    });

    const picked = await new Promise<number>((resolve) => {
      const defaultIndex = (() => {
        const silent = step.choices.find((c) => c.silence);
        return (silent ?? step.choices[step.choices.length - 1]).index;
      })();
      stopTimer = renderChoices(refs, step.choices, resolve, () => resolve(defaultIndex));
    });
    stopTimer = null;

    const chosen = step.choices.find((c) => c.index === picked);
    if (chosen) appendBeats(refs, [{ text: `› ${chosen.text}`, speaker: '', art }]);
    story.ChooseChoiceIndex(picked);
  }
}

// نام گرهٔ فعلی برای تشخیص اپیزود از مسیر پاسخ
function currentKnotName(story: Story): string {
  const p = story.state.currentPathString ?? '';
  return p.split('.')[0] ?? '';
}

void showMenu();
