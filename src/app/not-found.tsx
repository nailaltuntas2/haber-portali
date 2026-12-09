import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-xl px-4 py-24 text-center">
      <p className="text-6xl font-black text-slate-200">404</p>
      <h1 className="mt-2 text-2xl font-bold">Aradığınız sayfa bulunamadı</h1>
      <p className="mt-2 text-slate-600">Sayfa kaldırılmış ya da adresi değişmiş olabilir.</p>
      <div className="mt-6 flex justify-center gap-3">
        <Link href="/" className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white">Ana sayfa</Link>
        <Link href="/arama" className="rounded-lg border px-4 py-2 text-sm font-semibold">Haber ara</Link>
      </div>
    </main>
  );
}
