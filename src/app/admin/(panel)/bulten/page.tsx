/* eslint-disable @next/next/no-html-link-for-pages -- CSV dosya indirme bağlantısı */
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { PageHeader, Table, Badge, Pagination, btnCls } from "@/components/admin/ui";
import { SubmitButton } from "@/components/admin/forms";
import { deleteSubscriberAction } from "../../_actions/people";
import { formatDate } from "@/lib/format";

export const metadata = { title: "Bülten aboneleri" };
const PER = 50;
export default async function NewsletterAdmin({ searchParams }: { searchParams: Promise<{ sayfa?: string }> }) {
  await requirePermission("newsletter.manage");
  const page = Math.max(1, Number((await searchParams).sayfa) || 1);
  const [subs, total, active] = await Promise.all([
    db.newsletterSubscriber.findMany({ orderBy: { createdAt: "desc" }, skip: (page - 1) * PER, take: PER }),
    db.newsletterSubscriber.count(),
    db.newsletterSubscriber.count({ where: { unsubscribed: false } }),
  ]);
  return (
    <div>
      <PageHeader title="Bülten aboneleri" description={`${active} aktif abone. E-posta gönderimi için listeyi dışa aktarıp bülten servisinize aktarabilirsiniz.`}
        actions={<a href="/api/admin/newsletter-export" className={btnCls("secondary")}>CSV olarak indir</a>} />
      <Table head={["E-posta", "Durum", "Kayıt", ""]} empty={!subs.length}>
        {subs.map((s) => (
          <tr key={s.id}>
            <td className="px-3 py-2">{s.email}</td>
            <td className="px-3 py-2">{s.unsubscribed ? <Badge>Ayrıldı</Badge> : <Badge color="green">Aktif</Badge>}</td>
            <td className="px-3 py-2 text-slate-500">{formatDate(s.createdAt)}</td>
            <td className="px-3 py-2"><form action={deleteSubscriberAction}><input type="hidden" name="id" value={s.id} /><SubmitButton variant="ghost" size="sm" confirm="Abone kaydı silinsin mi?">Sil</SubmitButton></form></td>
          </tr>
        ))}
      </Table>
      <Pagination page={page} total={total} perPage={PER} baseHref={(p) => `/admin/bulten?sayfa=${p}`} />
    </div>
  );
}
