import Link from "next/link";
import { PackageForm } from "@/components/panel/PackageForm";
import { page } from "@/components/page";
import { Disclosure, Empty, PageHead, Pill, Table } from "@/components/ui";
import { textLink } from "@/components/styles";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { requireUser } from "@/lib/auth/session";
import { userClient } from "@/lib/auth/supabase";
import { formatNumber, formatPrice } from "@/lib/format";
import { must } from "@/lib/forms";

export default page(async function Packages() {
  const locale = await getLocale();
  const t = await getDictionary();
  await requireUser(locale, "teacher");
  const db = await userClient();
  const packages = must(await db.from("packages").select("*").order("sort_order").order("created_at"));
  const p = t.panel.packagesPage;

  return (
    <>
      <PageHead title={p.title} lead={p.note} />
      <Disclosure title={p.new}>
        <PackageForm t={t} />
      </Disclosure>
      {packages.length === 0 ? (
        <Empty>{p.empty}</Empty>
      ) : (
        <Table head={[t.ui.name, p.lessons, p.price, t.ui.status]}>
          {packages.map((row) => (
            <tr key={row.id}>
              <td>
                <Link href={`/${locale}/panel/packages/${row.id}`} className={textLink}>
                  <bdi>{(row.title as Record<string, string>)[locale]}</bdi>
                </Link>
              </td>
              <td>{formatNumber(locale, row.lesson_count)}</td>
              <td>{row.price_amount > 0 ? formatPrice(locale, row.price_amount, row.currency) : t.packages.priceOnRequest}</td>
              <td>
                <span className="flex gap-2">
                  <Pill tone={row.is_published ? "brand" : "plain"}>{row.is_published ? p.published : p.hidden}</Pill>
                  {row.is_popular && <Pill tone="warn">{t.packages.popular}</Pill>}
                </span>
              </td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
});
