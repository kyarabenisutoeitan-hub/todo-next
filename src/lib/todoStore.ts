// やることの保存係。ブラウザーの localStorage に保存するので、閉じても消えない
import { useSyncExternalStore } from "react";

export type Todo = {
  id: string;
  title: string;
  done: boolean;
  createdAt: number;
};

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
    return data.filter(
      (t): t is Todo =>
        typeof t?.id === "string" &&
        typeof t?.title === "string" &&
        typeof t?.done === "boolean" &&
        typeof t?.createdAt === "number",
    );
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
    add(title: string) {
      const todo: Todo = {
        id: crypto.randomUUID(),
        title,
        done: false,
        createdAt: Date.now(),
      };
      save([todo, ...getSnapshot()]);
    },
    toggle(id: string) {
      save(getSnapshot().map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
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
