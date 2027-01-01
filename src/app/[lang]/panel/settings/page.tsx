import { page } from "@/components/page";
import { Settings } from "@/components/Settings";
import { saveTeacherSettings } from "@/lib/auth/settings";

export default page(async () => <Settings role="teacher" action={saveTeacherSettings} />);
