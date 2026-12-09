import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser, can } from "@/lib/auth";
import { PageHeader, LinkButton, Table, StatusBadge, Pagination, Input, Select, btnCls, Badge } from "@/components/admin/ui";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { bulkArticlesAction } from "../../_actions/articles";
import { formatDate } from "@/lib/format";
import type { Prisma, ArticleStatus } from "@prisma/client";

export const metadata = { title: "Haberler" };
const PER = 30;
const TABS: { key: string; label: string }[] = [
  { key: "", label: "Tümü" }, { key: "PUBLISHED", label: "Yayında" }, { key: "DRAFT", label: "Taslaklar" },
  { key: "REVIEW", label: "İncelemede" }, { key: "SCHEDULED", label: "Planlanmış" }, { key: "ARCHIVED", label: "Arşiv" },
];

type SP = { q?: string; durum?: string; kategori?: string; tur?: string; yazar?: string; sayfa?: string; ornek?: string; silindi?: string };

export default async function ArticlesPage({ searchParams }: { searchParams: Promise<SP> }) {
  const u = await requireUser();
  if (!can(u, "article.create") && !can(u, "article.edit_all") && !can(u, "column.write")) return <p>Yetkiniz yok.</p>;
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.sayfa) || 1);
  const and: Prisma.ArticleWhereInput[] = [];
  if (sp.q) and.push({ OR: [{ title: { contains: sp.q, mode: "insensitive" } }, { content: { contains: sp.q, mode: "insensitive" } }] });
  if (sp.durum) and.push({ status: sp.durum as ArticleStatus });
  if (sp.kategori) and.push({ OR: [{ categoryId: sp.kategori }, { subcategoryId: sp.kategori }] });
  if (sp.tur) and.push({ type: sp.tur as Prisma.ArticleWhereInput["type"] });
  if (sp.yazar) and.push({ authorId: sp.yazar });
  if (sp.ornek === "1") and.push({ isSample: true });
  if (!can(u, "article.edit_all")) and.push({ OR: [{ createdById: u.id }, { authorId: u.id }] });
  const where: Prisma.ArticleWhereInput = { AND: and };

  const baseWhere = can(u, "article.edit_all") ? {} : { OR: [{ createdById: u.id }, { authorId: u.id }] };
  const [items, total, counts, cats, authors] = await Promise.all([
    db.article.findMany({
      where, orderBy: [{ updatedAt: "desc" }], skip: (page - 1) * PER, take: PER,
      select: { id: true, title: true, slug: true, status: true, type: true, publishedAt: true, updatedAt: true, viewCount: true, isHeadline: true, isBreaking: true, isFeatured: true, isSample: true, aiAssisted: true,
        category: { select: { name: true } }, author: { select: { name: true } } },
    }),
    db.article.count({ where }),
    db.article.groupBy({ by: ["status"], where: baseWhere, _count: { _all: true } }),
    db.category.findMany({ orderBy: [{ parentId: "asc" }, { order: "asc" }], select: { id: true, name: true, parentId: true } }),
    db.user.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  const countOf = (k: string) => (k ? counts.find((c) => c.status === k)?._count._all ?? 0 : counts.reduce((s, c) => s + c._count._all, 0));
  const qs = (patch: Partial<SP>) => {
    const p = new URLSearchParams(Object.entries({ ...sp, ...patch }).filter(([, v]) => v) as [string, string][]);
    p.delete("silindi");
    return `/admin/haberler?${p.toString()}`;
  };

  return (
    <div>
      <PageHeader title="Haberler" description="Haberleri filtreleyin, düzenleyin ve toplu yönetin." actions={<LinkButton href="/admin/haberler/yeni">+ Yeni haber</LinkButton>} />
      {sp.silindi && <p className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">Haber silindi.</p>}
      <div className="no-scrollbar mb-4 flex gap-1 overflow-x-auto whitespace-nowrap border-b border-slate-200">
        {TABS.map((t) => (
          <Link key={t.key} href={qs({ durum: t.key, sayfa: "" })}
            className={`-mb-px border-b-2 px-3 py-2 text-sm ${(sp.durum ?? "") === t.key ? "border-blue-700 font-semibold text-blue-700" : "border-transparent text-slate-600 hover:text-slate-900"}`}>
            {t.label} <span className="text-slate-400">({countOf(t.key)})</span>
          </Link>
        ))}
      </div>
      <form className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-6" method="get">
        <input type="hidden" name="durum" value={sp.durum ?? ""} />
        <Input name="q" defaultValue={sp.q} placeholder="Başlık veya metinde ara…" className="lg:col-span-2" />
        <Select name="kategori" defaultValue={sp.kategori ?? ""}>
          <option value="">Tüm kategoriler</option>
          {cats.map((c) => <option key={c.id} value={c.id}>{c.parentId ? "— " : ""}{c.name}</option>)}
        </Select>
        <Select name="tur" defaultValue={sp.tur ?? ""}>
          <option value="">Tüm türler</option><option value="NEWS">Haber</option><option value="COLUMN">Köşe yazısı</option>
          <option value="INTERVIEW">Röportaj</option><option value="SPECIAL_FILE">Özel dosya</option>
        </Select>
        <Select name="yazar" defaultValue={sp.yazar ?? ""}>
          <option value="">Tüm yazarlar</option>
          {authors.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </Select>
        <button className={btnCls("secondary")}>Filtrele</button>
      </form>

      <ActionForm action={bulkArticlesAction}>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <Select name="op" defaultValue="" className="!w-auto">
            <option value="">Toplu işlem seçin…</option>
            <option value="publish">Yayınla</option><option value="draft">Taslağa al (yayından kaldır)</option><option value="archive">Arşivle</option>
            <option value="breaking_on">Son dakika yap</option><option value="breaking_off">Son dakikadan çıkar</option>
            <option value="headline_on">Manşete ekle</option><option value="headline_off">Manşetten çıkar</option>
            <option value="featured_on">Öne çıkar</option><option value="featured_off">Öne çıkanlardan çıkar</option>
            <option value="category">Kategoriyi değiştir →</option>
            <option value="delete">Sil</option>
          </Select>
          <Select name="categoryId" defaultValue="" className="!w-auto">
            <option value="">(kategori değiştirmek için seçin)</option>
            {cats.map((c) => <option key={c.id} value={c.id}>{c.parentId ? "— " : ""}{c.name}</option>)}
          </Select>
          <SubmitButton variant="secondary" size="sm" confirm="Seçili haberlere bu işlemi uygulamak istiyor musunuz?">Uygula</SubmitButton>
        </div>
        <Table head={["", "Başlık", "Kategori", "Yazar", "Durum", "Yayın", "Okunma"]} empty={!items.length}>
          {items.map((a) => (
            <tr key={a.id} className="hover:bg-slate-50">
              <td className="px-3 py-2"><input type="checkbox" name="ids" value={a.id} aria-label="Seç" className="h-4 w-4 accent-blue-700" /></td>
              <td className="max-w-md px-3 py-2">
                <Link href={`/admin/haberler/${a.id}`} className="font-medium text-slate-900 hover:text-blue-700">{a.title}</Link>
                <div className="mt-1 flex flex-wrap gap-1">
                  {a.type !== "NEWS" && <Badge color="violet">{{ COLUMN: "Köşe yazısı", INTERVIEW: "Röportaj", SPECIAL_FILE: "Özel dosya", NEWS: "" }[a.type]}</Badge>}
                  {a.isHeadline && <Badge color="blue">Manşet</Badge>}
                  {a.isBreaking && <Badge color="red">Son dakika</Badge>}
                  {a.isFeatured && <Badge color="amber">Öne çıkan</Badge>}
                  {a.aiAssisted && <Badge color="violet">YZ destekli</Badge>}
                  {a.isSample && <Badge>Örnek veri</Badge>}
                </div>
              </td>
              <td className="px-3 py-2 text-slate-600">{a.category?.name ?? "—"}</td>
              <td className="px-3 py-2 text-slate-600">{a.author?.name ?? "—"}</td>
              <td className="px-3 py-2"><StatusBadge status={a.status} /></td>
              <td className="whitespace-nowrap px-3 py-2 text-slate-600">{formatDate(a.publishedAt)}</td>
              <td className="px-3 py-2 text-slate-600">{a.viewCount.toLocaleString("tr-TR")}</td>
            </tr>
          ))}
        </Table>
      </ActionForm>
      <Pagination page={page} total={total} perPage={PER} baseHref={(p) => qs({ sayfa: String(p) })} />
    </div>
  );
}
