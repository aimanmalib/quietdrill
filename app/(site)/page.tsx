import Link from "next/link";
import { getT } from "@/lib/i18n-server";
import { Drill } from "@/components/drill/drill";

const linkClass = "inline-flex min-h-touch items-center font-semibold underline underline-offset-4";

export default async function Home() {
  const { t } = await getT();
  return (
    <>
      <Drill />
      {/* The story under the product (why three dials, the plan, questions) arrives with the about page. */}
      <div data-chrome data-start-only className="mx-auto mt-8 flex max-w-content flex-wrap gap-x-8 px-5 sm:px-8">
        <Link href="/plan" prefetch={false} className={linkClass}>{t("home.planLink")}</Link>
        <Link href="/teacher" prefetch={false} className={linkClass}>{t("home.teacherLink")}</Link>
      </div>
    </>
  );
}
