import { page } from "@/components/page";
import { Progress } from "@/components/Progress";
import { PageHead } from "@/components/ui";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { requireUser } from "@/lib/auth/session";
import { userClient } from "@/lib/auth/supabase";
import { must } from "@/lib/forms";
import { myHomework, myLessons } from "@/lib/student";

export default page(async function MyProgress() {
  const locale = await getLocale();
  const t = await getDictionary();
  const user = await requireUser(locale, "student");
  const db = await userClient();
  const [homework, lessons, levels] = await Promise.all([
    myHomework(db),
    myLessons(db),
    db.from("my_levels").select("*").order("created_at").then(must),
  ]);

  return (
    <>
      <PageHead title={t.dashboard.progress.title} />
      <Progress
        scores={homework.flatMap((row) =>
          row.status === "graded" && row.score !== null && row.graded_at
            ? [{ title: row.title, score: row.score, max: row.max_score, date: row.graded_at }]
            : [],
        )}
        attendance={lessons.flatMap((lesson) => lesson.attendance ?? [])}
        levels={levels}
        timezone={user.timezone}
      />
    </>
  );
});
