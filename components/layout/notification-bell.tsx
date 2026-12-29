"use client";
import { shopFetch } from "@/components/tenant/navigation";

import { useEffect, useState } from "react";
import { useRouter } from "@/components/tenant/navigation";
import { Bell } from "lucide-react";

type Notice = {
  id: string;
  title: string;
  body: string;
  href: string;
  read: boolean;
};

export function NotificationBell() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [items, setItems] = useState<Notice[]>([]);

  async function load() {
    const response = await shopFetch("/api/notifications", { cache: "no-store" });
    if (!response.ok) return;
    const data = await response.json() as { unread: number; items: Notice[] };
    setUnread(data.unread);
    setItems(data.items);
  }

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => void load(), 15000);
    const onFocus = () => void load();
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  async function openNotice(item: Notice) {
    if (!item.read) {
      await shopFetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id }),
      });
    }
    setOpen(false);
    router.push(item.href);
    router.refresh();
    void load();
  }

  async function markAll() {
    await shopFetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    void load();
  }

  async function toggle() {
    const next = !open;
    setOpen(next);
    if (next && unread > 0) await markAll();
  }

  return (
    <div className="relative">
      <button
        type="button"
        className="relative z-50 inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-line bg-surface text-ink"
        aria-label={unread > 0 ? `Notificações, ${unread} não lidas` : "Notificações"}
        aria-expanded={open}
        onClick={() => void toggle()}
      >
        <Bell className="h-5 w-5" aria-hidden />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 rounded-full bg-red px-1.5 text-[10px] text-white">{unread}</span>
        )}
      </button>
      {open && (
        <button
          type="button"
          className="fixed inset-0 z-40 cursor-default"
          aria-label="Fechar notificações"
          onClick={() => setOpen(false)}
        />
      )}
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-[min(18rem,calc(100vw-2rem))] rounded-xl border border-line bg-surface p-3 shadow-lg md:fixed md:left-[17rem] md:right-auto md:top-5 md:mt-0">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-sm font-medium">Notificações</p>
            {unread > 0 && (
              <button type="button" className="text-xs text-blue" onClick={() => void markAll()}>
                Marcar lidas
              </button>
            )}
          </div>
          {items.length === 0 ? (
            <p className="text-sm text-muted">Nenhuma notificação.</p>
          ) : (
            <ul className="max-h-72 space-y-2 overflow-y-auto">
              {items.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`w-full rounded-lg px-2 py-2 text-left ${item.read ? "text-muted" : "bg-blue/5 text-ink"}`}
                    onClick={() => void openNotice(item)}
                  >
                    <span className="block text-sm font-medium">{item.title}</span>
                    <span className="mt-0.5 block text-xs">{item.body}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
