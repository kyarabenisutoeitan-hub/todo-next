// やることの保存係。ブラウザーの localStorage に保存するので、閉じても消えない
import { useSyncExternalStore } from "react";

// 分類。並びが優先順位（上ほど先にやる）
export const CATEGORIES = [
  { key: "hospital", label: "通院", icon: "🏥" },
  { key: "school", label: "学校", icon: "🏫" },
  { key: "salon", label: "サロン", icon: "💆" },
  { key: "home", label: "家事", icon: "🏠" },
  { key: "other", label: "その他", icon: "📌" },
] as const;

export type Category = (typeof CATEGORIES)[number]["key"];

export type Todo = {
  id: string;
  title: string;
  done: boolean;
  createdAt: number;
  category: Category; // 分類（前のデータにはないので、読みこむときに「その他」にする）
  date: string; // 日付 "2026-12-15"。なければ ""
  urgent: boolean; // ⚡急ぎ（いつもの順番より先にする）
};

// 追加するときに選ぶもの
export type NewTodo = { title: string; category: Category; date: string; urgent: boolean };

const STORAGE_KEY = "todo-next:todos";

// 読みこんだ一覧を覚えておく（毎回同じ配列を返さないと画面が描き直され続けるため）
let cache: Todo[] | null = null;
const listeners = new Set<() => void>();

// 保存されている文字を一覧に戻す。こわれていたら空にする
function load(): Todo[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    const keys: string[] = CATEGORIES.map((c) => c.key);
    return data
      .filter(
        (t) =>
          typeof t?.id === "string" &&
          typeof t?.title === "string" &&
          typeof t?.done === "boolean" &&
          typeof t?.createdAt === "number",
      )
      // 前の形（分類・日付・急ぎがない）のデータも使えるようにする
      .map((t) => ({
        id: t.id,
        title: t.title,
        done: t.done,
        createdAt: t.createdAt,
        category: keys.includes(t.category) ? (t.category as Category) : "other",
        date: typeof t.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(t.date) ? t.date : "",
        urgent: t.urgent === true,
      }));
  } catch {
    return [];
  }
}

function getSnapshot(): Todo[] {
  if (cache === null) cache = load();
  return cache;
}

// サーバーで画面を作るときは保存先が読めないので「読みこみ中」を表す null を返す
function getServerSnapshot(): Todo[] | null {
  return null;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // 別のタブで変えたときも、この画面に反映する
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      cache = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function save(next: Todo[]) {
  cache = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // 保存できない（容量がいっぱい・プライベートモードなど）ときも、画面の上では使えるようにする
  }
  listeners.forEach((l) => l());
}

// 画面から使う入口。todos が null のあいだは読みこみ中
export function useTodos() {
  const todos = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  return {
    todos,
    add(item: NewTodo) {
      const todo: Todo = {
        id: crypto.randomUUID(),
        ...item,
        done: false,
        createdAt: Date.now(),
      };
      save([todo, ...getSnapshot()]);
    },
    toggle(id: string) {
      save(getSnapshot().map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
    },
    // ⚡急ぎの付け外し
    toggleUrgent(id: string) {
      save(getSnapshot().map((t) => (t.id === id ? { ...t, urgent: !t.urgent } : t)));
    },
    remove(id: string) {
      save(getSnapshot().filter((t) => t.id !== id));
    },
    // 消したものを元の位置に戻す（「元に戻す」ボタン用）
    restore(todo: Todo, index: number) {
      const list = [...getSnapshot()];
      list.splice(Math.min(index, list.length), 0, todo);
      save(list);
    },
    clearDone() {
      save(getSnapshot().filter((t) => !t.done));
    },
  };
}
