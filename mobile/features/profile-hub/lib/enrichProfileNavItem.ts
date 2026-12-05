import {
  resolveProfileNavSectionTone,
  type ProfileNavToneId,
} from "@izibuy/shared-lib";

import { resolveProfileNavIconName } from "@/features/profile-hub/lib/profileNavIcons";
import type { LucideIcon } from "@/features/profile-hub/lib/profileNavLucideIcons";

import type { ProfileNavItem } from "../model/buildProfileNavGroups";

export type EnrichedProfileNavItem = ProfileNavItem & {
  tone: ProfileNavToneId;
  icon: LucideIcon;
};

export const enrichProfileNavItem = (item: ProfileNavItem): EnrichedProfileNavItem => ({
  ...item,
  tone: resolveProfileNavSectionTone(item.sectionId),
  icon: resolveProfileNavIconName(item.sectionId),
});
