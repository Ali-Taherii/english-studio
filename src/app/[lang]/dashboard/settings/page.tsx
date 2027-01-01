import { page } from "@/components/page";
import { Settings } from "@/components/Settings";
import { saveStudentSettings } from "@/lib/auth/settings";

export default page(async () => <Settings role="student" action={saveStudentSettings} />);
