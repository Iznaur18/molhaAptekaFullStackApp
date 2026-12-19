import { resolveProfileNavSectionTone } from "@izibuy/shared-lib";
import {
  Database,
  Car,
  CarFront,
  Clapperboard,
  ClipboardCheck,
  CreditCard,
  Crown,
  Flag,
  FolderTree,
  Gavel,
  Gift,
  Heart,
  LayoutDashboard,
  Image,
  ListOrdered,
  Star,
  LogOut,
  MessageSquareWarning,
  Megaphone,
  Package,
  Pencil,
  ScrollText,
  Bell,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Ticket,
  ToggleLeft,
  Truck,
  Trash2,
  UserCheck,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";

/** @typedef {import("lucide-react").LucideIcon} LucideIcon */

/** @type {Record<string, { icon: LucideIcon }>} */
export const PROFILE_NAV_ITEM_META = {
  overview: { icon: LayoutDashboard },
  "my-products": { icon: Package },
  "my-sales": { icon: Store },
  "my-orders": { icon: ShoppingBag },
  "deal-requests": { icon: ClipboardCheck },
  auction: { icon: Gavel },
  installment: { icon: CreditCard },
  "installment-payments": { icon: CreditCard },
  "installment-sales": { icon: Wallet },
  subscriptions: { icon: Users },
  wishlist: { icon: Heart },
  "blocked-users": { icon: Users },
  "data-confirmation": { icon: ShieldCheck },
  premium: { icon: Crown },
  "loyalty-points": { icon: Sparkles },
  "partner-program": { icon: Users },
  "affiliate-listings": { icon: Users },
  advertising: { icon: Megaphone },
  "onec-integration": { icon: Database },
  "delivery-payment": { icon: Truck },
  "safe-deal": { icon: ShieldCheck },
  "safe-deal-moderation": { icon: ShieldCheck },
  "edit-profile": { icon: Pencil },
  "create-raffle": { icon: Gift },
  "product-moderation": { icon: ClipboardCheck },
  "intro-ad-moderation": { icon: Megaphone },
  "seller-personal-category-moderation": { icon: FolderTree },
  "product-reports": { icon: Flag },
  "product-promotions": { icon: TrendingUp },
  raffles: { icon: Ticket },
  "data-confirmation-requests": { icon: UserCheck },
  courier: { icon: Car },
  "courier-overview": { icon: Truck },
  "courier-moderation": { icon: CarFront },
  "installment-disputes": { icon: MessageSquareWarning },
  "shipment-disputes": { icon: MessageSquareWarning },
  "shipping-carriers": { icon: Truck },
  "admin-orders": { icon: ListOrdered },
  "admin-analytics": { icon: TrendingUp },
  "staff-audit-log-admin": { icon: ScrollText },
  "broadcast-notifications-admin": { icon: Bell },
  "search-synonyms-admin": { icon: Search },
  "category-tree-admin": { icon: FolderTree },
  "app-intro-admin": { icon: Clapperboard },
  "site-header-banner-admin": { icon: Image },
  "product-manage-toggle-display-admin": { icon: ToggleLeft },
  "popular-products-admin": { icon: Star },
  logout: { icon: LogOut },
  "delete-account": { icon: Trash2 },
};

/**
 * @param {{ tab: string } & Record<string, unknown>} item
 */
export function enrichProfileNavItem(item) {
  const meta = PROFILE_NAV_ITEM_META[item.tab];
  if (!meta) {
    return {
      ...item,
      tone: resolveProfileNavSectionTone(item.tab),
    };
  }

  return {
    ...item,
    icon: meta.icon,
    tone: resolveProfileNavSectionTone(item.tab),
  };
}
