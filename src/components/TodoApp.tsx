"use client";

// Todo リストの画面（追加・完了・削除・絞りこみ・元に戻す）
import { useEffect, useRef, useState } from "react";
import { useTodos, type Todo } from "@/lib/todoStore";

type Filter = "all" | "active" | "done";

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "すべて" },
  { key: "active", label: "未完了" },
  { key: "done", label: "完了" },
];

const MAX_LENGTH = 100;

export default function TodoApp() {
  const { todos, add, toggle, remove, restore, clearDone } = useTodos();
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  // 直前に消したもの（「元に戻す」に使う）
  const [deleted, setDeleted] = useState<{ todo: Todo; index: number } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // 「元に戻す」の案内は 6 秒で消す
  useEffect(() => {
    if (!deleted) return;
    const timer = setTimeout(() => setDeleted(null), 6000);
    return () => clearTimeout(timer);
  }, [deleted]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const title = text.trim();
    if (!title) {
      setError("やることを入力してください");
      inputRef.current?.focus();
      return;
    }
    add(title);
    setText("");
    setError("");
    // 続けて入力できるように、入力欄にカーソルを戻す
    inputRef.current?.focus();
  }

  function handleDelete(todo: Todo) {
    const index = todos?.findIndex((t) => t.id === todo.id) ?? 0;
    remove(todo.id);
    setDeleted({ todo, index });
  }

  function handleUndo() {
    if (!deleted) return;
    restore(deleted.todo, deleted.index);
    setDeleted(null);
  }

  const list = todos ?? [];
  const activeCount = list.filter((t) => !t.done).length;
  const doneCount = list.length - activeCount;
  const visible = list.filter((t) =>
    filter === "active" ? !t.done : filter === "done" ? t.done : true,
  );

  return (
    <div className="mx-auto w-full max-w-xl px-4 py-10 sm:py-16">
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">やることリスト</h1>
        <p className="mt-2 text-base text-slate-600">
          入力したやることは、このブラウザーに保存されます。閉じても消えません。
        </p>
      </header>

      {/* 追加の欄 */}
      <form onSubmit={handleSubmit} noValidate className="mb-6">
        <label htmlFor="new-todo" className="mb-2 block text-sm font-semibold text-slate-800">
          新しいやること
        </label>
        <div className="flex gap-2">
          <input
            ref={inputRef}
            id="new-todo"
            type="text"
            value={text}
            maxLength={MAX_LENGTH}
            onChange={(e) => {
              setText(e.target.value);
              if (error) setError("");
            }}
            placeholder="例：牛乳を買う"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "new-todo-error" : undefined}
            autoComplete="off"
            className={`h-12 min-w-0 flex-1 rounded-lg border bg-white px-4 text-base text-slate-900 placeholder:text-slate-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
              error ? "border-red-600" : "border-slate-400"
            }`}
          />
          <button
            type="submit"
            className="h-12 shrink-0 rounded-lg bg-blue-700 px-5 text-base font-semibold text-white transition-colors hover:bg-blue-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 active:bg-blue-900"
          >
            追加
          </button>
        </div>
        <p id="new-todo-error" role="alert" className="mt-2 min-h-5 text-sm text-red-700">
          {error}
        </p>
      </form>

      {/* 絞りこみと件数 */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="表示する項目" className="flex rounded-lg bg-slate-200 p-1">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              aria-pressed={filter === f.key}
              className={`h-10 rounded-md px-4 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                filter === f.key
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-700 hover:text-slate-900"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <p className="text-sm text-slate-700" aria-live="polite">
          {todos === null ? " " : `残り ${activeCount} 件 ／ 全部で ${list.length} 件`}
        </p>
      </div>

      {/* 一覧 */}
      {todos === null ? (
        <p className="py-12 text-center text-slate-600">読みこみ中…</p>
      ) : visible.length === 0 ? (
        <EmptyState filter={filter} hasAny={list.length > 0} />
      ) : (
        <ul className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-300 bg-white">
          {visible.map((todo) => (
            <li key={todo.id} className="flex items-center gap-1 pr-2">
              <label className="flex min-h-14 flex-1 cursor-pointer items-center gap-3 px-4 py-3">
                <input
                  type="checkbox"
                  checked={todo.done}
                  onChange={() => toggle(todo.id)}
                  className="size-6 shrink-0 cursor-pointer accent-blue-700"
                />
                <span
                  className={`break-all text-base ${
                    todo.done ? "text-slate-500 line-through" : "text-slate-900"
                  }`}
                >
                  {todo.title}
                </span>
              </label>
              <button
                type="button"
                onClick={() => handleDelete(todo)}
                aria-label={`「${todo.title}」を削除`}
                className="flex h-11 shrink-0 items-center rounded-lg px-3 text-sm font-semibold text-red-700 transition-colors hover:bg-red-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
              >
                削除
              </button>
            </li>
          ))}
        </ul>
      )}

      {doneCount > 0 && (
        <div className="mt-4 text-right">
          <button
            type="button"
            onClick={() => {
              if (window.confirm(`完了した ${doneCount} 件をまとめて削除します。よろしいですか？`)) {
                clearDone();
              }
            }}
            className="h-11 rounded-lg px-3 text-sm font-semibold text-slate-700 underline underline-offset-4 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            完了したものをまとめて削除
          </button>
        </div>
      )}

      {/* 削除したあとの「元に戻す」 */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-6 flex justify-center px-4"
      >
        {deleted && (
          <div className="pointer-events-auto flex items-center gap-4 rounded-xl bg-slate-900 py-2 pl-5 pr-2 text-white shadow-lg">
            <span className="text-sm">「{shorten(deleted.todo.title)}」を削除しました</span>
            <button
              type="button"
              onClick={handleUndo}
              className="h-10 rounded-lg px-3 text-sm font-bold text-sky-300 hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
            >
              元に戻す
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// 何もないときの案内（何をすればいいか分かるように）
function EmptyState({ filter, hasAny }: { filter: Filter; hasAny: boolean }) {
  let message = "まだ、やることはありません。上の欄に入力して「追加」を押してください。";
  if (hasAny && filter === "active") message = "未完了のやることはありません。おつかれさまでした！";
  if (hasAny && filter === "done") message = "完了したやることはまだありません。";
  return (
    <p className="rounded-xl border border-dashed border-slate-400 px-4 py-12 text-center text-slate-700">
      {message}
    </p>
  );
}

// 長い名前は案内の中で短くする
function shorten(title: string) {
  return title.length > 15 ? `${title.slice(0, 15)}…` : title;
}
