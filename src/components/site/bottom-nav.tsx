import Link from "next/link";
import { getMenu } from "@/lib/content";

const ICON: Record<string, string> = {
  home: "M3 11 12 3l9 8v10h-6v-6H9v6H3V11Z", bolt: "M13 2 4 14h7l-1 8 9-12h-7l1-8Z", play: "M7 4v16l13-8L7 4Z",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm9 16-4-4", star: "m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9L12 3Z",
  grid: "M4 4h7v7H4V4Zm9 0h7v7h-7V4ZM4 13h7v7H4v-7Zm9 0h7v7h-7v-7Z", photo: "M4 5h16v14H4V5Zm3 10 3-4 3 3 2-2 3 3", user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-8 8a8 8 0 0 1 16 0",
};

export async function BottomNav() {
  const items = await getMenu("MOBILE_BOTTOM");
  if (!items.length) return null;
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden" aria-label="Alt menü">
      <ul className="flex">
        {items.slice(0, 5).map((i) => (
          <li key={i.id} className="flex-1">
            <Link href={i.href} className="flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium text-slate-600 active:text-brand">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><path d={ICON[i.icon || "home"] ?? ICON.home} /></svg>
              {i.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
