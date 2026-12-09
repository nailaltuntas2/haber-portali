"use client";
/* eslint-disable react-hooks/set-state-in-effect -- localStorage / yol değişimi yalnızca istemcide, bağlandıktan sonra okunur */
import { useEffect, useState } from "react";

const KEY = "hp_favorites";
export function readFavorites(): string[] {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; }
}

export function FavoriteButton({ id }: { id: string }) {
  const [fav, setFav] = useState(false);
  useEffect(() => setFav(readFavorites().includes(id)), [id]);
  const toggle = () => {
    const list = readFavorites();
    const next = list.includes(id) ? list.filter((x) => x !== id) : [id, ...list].slice(0, 200);
    localStorage.setItem(KEY, JSON.stringify(next));
    setFav(next.includes(id));
  };
  return (
    <button onClick={toggle} aria-pressed={fav} className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${fav ? "border-amber-400 bg-amber-50 text-amber-700" : "border-slate-300 text-slate-700 hover:bg-slate-50"}`}>
      {fav ? "★ Favorilerde" : "☆ Favorilere ekle"}
    </button>
  );
}
