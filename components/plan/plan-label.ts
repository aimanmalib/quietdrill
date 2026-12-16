import { levelName } from "@/components/drill/dial";
import type { T } from "@/lib/i18n";
import type { Label } from "@/lib/drill/plan.ts";
import type { DialId, Level } from "@/lib/drill/types.ts";

const DIALS = new Set(["sound", "surprise", "crowd"]);

/** The words for each choice on the plan, in the language of the page. */
export const planLabel = (t: T): Label => (group, id) =>
  DIALS.has(group)
    ? t("plan.practicedItem", { dial: t(`dials.${group}.label`), level: levelName(t, group as DialId, Number(id) as Level) })
    : t(`plan.${group}.${id}`);
