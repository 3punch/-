// پوشش نازک روی inkjs: بارگذاری JSON کامپایل‌شده، خواندن خط‌ها و انتخاب‌ها با تگ‌ها.
import { Story } from 'inkjs';
import type { ScenarioId } from './save';

export type Beat = { text: string; speaker: string; art?: string };

export type ChoiceView = {
  index: number;
  text: string;
  /** ثانیه؛ از تگ #timed:N. انتخاب سنگین است اگر تایمر یا #silence داشته باشد */
  timed?: number;
  silence: boolean;
};

export type Advance = { beats: Beat[]; choices: ChoiceView[]; art?: string; ended: boolean };

const BASE = import.meta.env.BASE_URL;

export async function loadStory(id: ScenarioId): Promise<Story> {
  const res = await fetch(`${BASE}story/${id}.json`);
  if (!res.ok) throw new Error(`فایل داستان «${id}» پیدا نشد (${res.status}).`);
  return new Story(await res.text());
}

function tagValue(tags: string[], key: string): string | undefined {
  const hit = tags.find((t) => t.startsWith(`${key}:`));
  return hit ? hit.slice(key.length + 1) : undefined;
}

/** خط‌ها را تا رسیدن به انتخاب یا پایان جلو می‌برد. */
export function advance(story: Story, currentArt?: string): Advance {
  const beats: Beat[] = [];
  let art = currentArt;
  while (story.canContinue) {
    const text = (story.Continue() ?? '').replace(/\n$/, '');
    const tags = story.currentTags ?? [];
    const newArt = tagValue(tags, 'art');
    if (newArt) art = newArt;
    if (text.trim() === '') continue;
    beats.push({ text, speaker: tagValue(tags, 'speaker') ?? '', art });
  }
  const choices: ChoiceView[] = story.currentChoices.map((c) => {
    const tags = c.tags ?? [];
    const t = tagValue(tags, 'timed');
    return {
      index: c.index,
      text: c.text,
      timed: t ? Number(t) : undefined,
      silence: tags.includes('silence'),
    };
  });
  return { beats, choices, art, ended: choices.length === 0 && !story.canContinue };
}

/** پایان با ending تعریف‌شده در ink مشخص می‌شود؛ خالی یعنی هنوز پایان نیست. */
export function endingOf(story: Story): string {
  const v = story.variablesState['ending'];
  return typeof v === 'string' ? v : '';
}
