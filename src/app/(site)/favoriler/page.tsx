import { FavoritesList } from "@/components/site/favorites-list";

export const metadata = { title: "Favorilerim", robots: { index: false } };
export default function FavoritesPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <h1 className="mb-1 font-site-heading text-3xl font-black">Favorilerim</h1>
      <p className="mb-6 text-sm text-slate-500">Favorileriniz yalnızca bu cihazda, tarayıcınızda saklanır.</p>
      <FavoritesList />
    </div>
  );
}
