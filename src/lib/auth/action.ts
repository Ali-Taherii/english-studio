import { refresh } from "next/cache";
import type { Locale } from "@/i18n/config";
import { failure, localeOf, type ActionState } from "@/lib/forms";
import { requireUser, type Role, type SessionUser } from "./session";
import { userClient, type Db } from "./supabase";

// Every server action behind the login is built with one of these two. They check who is asking
// before the action runs, hand it a database client that acts as that person, and turn
// errors into a message on the form.

type Context = { locale: Locale; user: SessionUser; db: Db; form: FormData };
type Run = (context: Context) => Promise<ActionState | void>;

const guarded = (role: Role) => (run: Run) =>
  async function action(_previous: ActionState, form: FormData): Promise<ActionState> {
    const locale = localeOf(form);
    const user = await requireUser(locale, role);
    try {
      const result = (await run({ locale, user, db: await userClient(), form })) ?? {};
      // A link is shown once, in the form that made it, so that form must stay on screen.
      if (!result.link) refresh();
      return { ok: true, ...result };
    } catch (error) {
      return failure(error);
    }
  };

export const teacherAction = guarded("teacher");
export const studentAction = guarded("student");
