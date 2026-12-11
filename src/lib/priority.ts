// 優先順位の順に並べる係と、同じ日に重なった用事を見つける係
import { CATEGORIES, type Category, type Todo } from "./todoStore";

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

// 分類の優先順位（0 がいちばん先）
export function categoryRank(c: Category): number {
  return CATEGORIES.findIndex((x) => x.key === c);
}

export function categoryOf(c: Category) {
  return CATEGORIES[categoryRank(c)] ?? CATEGORIES[CATEGORIES.length - 1];
}

// 並べる順番：
// 1. 未完了が上、完了は下
// 2. ⚡急ぎが上
// 3. 分類の優先順位（通院 → 学校 → サロン → 家事 → その他）
// 4. 日付が近い順（日付なしは後ろ）
// 5. 新しく追加した順
export function compareTodo(a: Todo, b: Todo): number {
  if (a.done !== b.done) return a.done ? 1 : -1;
  if (a.urgent !== b.urgent) return a.urgent ? -1 : 1;
  const rank = categoryRank(a.category) - categoryRank(b.category);
  if (rank !== 0) return rank;
  if (a.date !== b.date) {
    if (!a.date) return 1;
    if (!b.date) return -1;
    return a.date < b.date ? -1 : 1;
  }
  return b.createdAt - a.createdAt;
}

export function sortTodos(list: Todo[]): Todo[] {
  return [...list].sort(compareTodo);
}

// 今日の日付 "2026-12-11"（このパソコン・スマホの時計で）
export function todayString(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

// "2026-12-15" → "12月15日（火）"
export function dateLabel(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  const w = new Date(y, m - 1, d).getDay();
  return `${m}月${d}日（${WEEKDAYS[w]}）`;
}

// 同じ日に2つ以上ある未完了の用事（今日より前の日は入れない）。日付の近い順
export type Overlap = { date: string; todos: Todo[] };

export function findOverlaps(list: Todo[], today: string): Overlap[] {
  const byDate = new Map<string, Todo[]>();
  for (const t of list) {
    if (t.done || !t.date || t.date < today) continue;
    byDate.set(t.date, [...(byDate.get(t.date) ?? []), t]);
  }
  return [...byDate.entries()]
    .filter(([, todos]) => todos.length >= 2)
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([date, todos]) => ({ date, todos: sortTodos(todos) }));
}
