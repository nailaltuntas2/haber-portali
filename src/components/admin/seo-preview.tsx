export function SeoPreview({ title, description, url }: { title: string; description: string; url: string }) {
  return (
    <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3">
      <p className="mb-1 text-xs font-medium text-slate-500">Arama sonucu önizlemesi</p>
      <p className="truncate text-xs text-emerald-700">{url}</p>
      <p className="truncate text-lg text-blue-800">{title}</p>
      <p className="line-clamp-2 text-sm text-slate-600">{description}</p>
      <p className="mt-1 text-xs text-slate-400">Başlık {title.length} / 60 · Açıklama {description.length} / 160 karakter</p>
    </div>
  );
}
