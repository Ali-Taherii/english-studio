import { Suspense, type ReactNode } from "react";
import { getDictionary } from "@/i18n/dictionaries";

async function Loading() {
  const t = await getDictionary();
  return <p className="text-ink-muted">{t.ui.loading}</p>;
}

// Wraps a page that needs the session or its address in its own <Suspense>, so moving between
// pages shows the next one at once and fills it in: export default page(async function …).
export const page = <Props extends object>(Content: (props: Props) => Promise<ReactNode>) =>
  function Page(props: Props) {
    return (
      <Suspense fallback={<Loading />}>
        <Content {...props} />
      </Suspense>
    );
  };
