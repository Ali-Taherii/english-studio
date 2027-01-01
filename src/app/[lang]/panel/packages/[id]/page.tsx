import { notFound } from "next/navigation";
import { PackageForm } from "@/components/panel/PackageForm";
import { page } from "@/components/page";
import { PageHead, Section } from "@/components/ui";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { requireUser } from "@/lib/auth/session";
import { userClient } from "@/lib/auth/supabase";
import { must, uuidPattern } from "@/lib/forms";

export default page(async function EditPackage({ params }: PageProps<"/[lang]/panel/packages/[id]">) {
  const locale = await getLocale();
  const t = await getDictionary();
  await requireUser(locale, "teacher");
  const { id } = await params;
  if (!uuidPattern.test(id)) notFound();
  const db = await userClient();
  const value = must(await db.from("packages").select("*").eq("id", id).maybeSingle());
  if (!value) notFound();

  return (
    <>
      <PageHead
        title={(value.title as Record<string, string>)[locale]}
        back={{ href: `/${locale}/panel/packages`, label: t.panel.packagesPage.title }}
      />
      <Section title={t.ui.edit}>
        <PackageForm t={t} value={value} />
      </Section>
    </>
  );
});
