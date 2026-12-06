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
  // 画面の下に出すお知らせ（追加・削除したことを伝える）。削除のときは「元に戻す」に使う情報も持つ
  const [notice, setNotice] = useState<{
    id: number;
    message: string;
    undo?: { todo: Todo; index: number };
  } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // お知らせは、元に戻せるものは 6 秒、それ以外は 3 秒で消す
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), notice.undo ? 6000 : 3000);
    return () => clearTimeout(timer);
  }, [notice]);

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
    setNotice({ id: Date.now(), message: `「${shorten(title)}」を追加しました` });
    // 続けて入力できるように、入力欄にカーソルを戻す
    inputRef.current?.focus();
  }

  function handleDelete(todo: Todo) {
    const index = todos?.findIndex((t) => t.id === todo.id) ?? 0;
    remove(todo.id);
    setNotice({
      id: Date.now(),
      message: `「${shorten(todo.title)}」を削除しました`,
      undo: { todo, index },
    });
  }

  function handleUndo() {
    if (!notice?.undo) return;
    restore(notice.undo.todo, notice.undo.index);
    setNotice({ id: Date.now(), message: "元に戻しました" });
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
        <label htmlFor="new-todo" className="mb-2 block text-base font-semibold text-slate-800">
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
        {/* エラーは赤い色だけでなく「！」の印と文でも伝える */}
        <p id="new-todo-error" role="alert" className="mt-2 flex min-h-6 items-center gap-2 text-base text-red-700">
          {error && (
            <>
              <span
                aria-hidden="true"
                className="flex size-5 shrink-0 items-center justify-center rounded-full bg-red-700 text-xs font-bold text-white"
              >
                !
              </span>
              {error}
            </>
          )}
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
              className={`flex h-11 items-center gap-1 rounded-md px-3 text-base font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 sm:px-4 ${
                filter === f.key
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-700 hover:text-slate-900"
              }`}
            >
              {/* 選んでいるものは色だけでなく✓の印でも分かるようにする */}
              {filter === f.key && <span aria-hidden="true">✓</span>}
              {f.label}
            </button>
          ))}
        </div>
        <p className="text-base text-slate-700">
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
                className="flex h-11 shrink-0 items-center rounded-lg px-3 text-base font-semibold text-red-700 transition-colors hover:bg-red-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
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
                setNotice({ id: Date.now(), message: `完了した ${doneCount} 件を削除しました` });
              }
            }}
            className="h-11 rounded-lg px-3 text-base font-semibold text-slate-700 underline underline-offset-4 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            完了したものをまとめて削除
          </button>
        </div>
      )}

      {/* 押したことが伝わるように、画面の下にお知らせを出す（削除のときは「元に戻す」つき） */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-6 flex justify-center px-4"
      >
        {notice && (
          <div
            key={notice.id}
            className="pointer-events-auto flex min-h-12 items-center gap-3 rounded-xl bg-slate-900 py-1 pl-5 pr-2 text-white shadow-lg"
          >
            <span aria-hidden="true" className="text-emerald-300">✓</span>
            <span className="text-base">{notice.message}</span>
            {notice.undo && (
              <button
                type="button"
                onClick={handleUndo}
                className="h-11 rounded-lg px-3 text-base font-bold text-sky-300 underline underline-offset-4 hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
              >
                元に戻す
              </button>
            )}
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
