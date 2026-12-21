import {
  isStaffSectionAllowed,
  isStaffSectionId,
  USER_ROLE_USER,
  type StaffSectionId,
} from "@izibuy/shared-lib";

import { useUserAccess } from "@/entities/access/model/useUserAccess";
import { useAuthSessionQuery } from "@/entities/session/model/useAuthSessionQuery";
import { getMobilePlatformFeatureAccess } from "@/shared/config/getMobilePlatformFeatureAccess";

export type ProfileHubAccess = {
  isProfileReady: boolean;
  isRegularUser: boolean;
  isUserDataConfirmed: boolean;
  canUseOneCIntegration: boolean;
  canUseCourier: boolean;
  canUseCourierOverview: boolean;
  canUseMyProducts: boolean;
  canUseMySales: boolean;
  canUseMyOrders: boolean;
  canUseAuction: boolean;
  canUseInstallment: boolean;
  canUseSubscriptions: boolean;
  canUseWishlist: boolean;
  canUseBlockedUsers: boolean;
  canUseDataConfirmation: boolean;
  canUsePremium: boolean;
  canUseLoyaltyPoints: boolean;
  canUsePartnerProgram: boolean;
  canUseAdvertising: boolean;
  canUseEditProfile: boolean;
  canUseCreateRaffle: boolean;
  canUseProductModeration: boolean;
  canUseIntroAdModeration: boolean;
  canUseSellerPersonalCategoryModeration: boolean;
  canUseProductReports: boolean;
  canUseProductPromotions: boolean;
  canUseRaffles: boolean;
  canUseDataConfirmationQueue: boolean;
  canUseInstallmentDisputes: boolean;
  canUseAdminOrders: boolean;
  canUseSearchSynonymsAdmin: boolean;
  canUseCategoryTreeAdmin: boolean;
  canUseAppIntroAdmin: boolean;
  canUseSiteHeaderBannerAdmin: boolean;
  canUsePopularProductsAdmin: boolean;
};

export const useProfileHubAccess = (): ProfileHubAccess => {
  const { isAuthorized, role, isAdmin, canModerate, isUserDataConfirmed } =
    useUserAccess();
  const sessionQuery = useAuthSessionQuery();
  const isProfileReady = isAuthorized;
  const isRegularUser = role === USER_ROLE_USER;
  const courierStatus = String(
    (
      sessionQuery.data?.user as
        | { courierProfile?: { moderationStatus?: string } }
        | undefined
    )?.courierProfile?.moderationStatus ?? "",
  );

  return {
    isProfileReady,
    isRegularUser,
    isUserDataConfirmed,
    canUseOneCIntegration: isProfileReady,
    canUseCourier: isProfileReady,
    canUseCourierOverview: isProfileReady && courierStatus === "approved",
    canUseMyProducts: isProfileReady,
    canUseMySales: isProfileReady,
    canUseMyOrders: isProfileReady,
    canUseAuction: isProfileReady,
    canUseInstallment: isProfileReady,
    canUseSubscriptions: isProfileReady,
    canUseWishlist: isProfileReady,
    canUseBlockedUsers: isProfileReady,
    canUseDataConfirmation: isProfileReady,
    canUsePremium: isProfileReady,
    canUseLoyaltyPoints: isProfileReady,
    canUsePartnerProgram: isProfileReady,
    canUseAdvertising: isProfileReady,
    canUseEditProfile: isProfileReady,
    canUseCreateRaffle:
      isProfileReady &&
      isUserDataConfirmed &&
      getMobilePlatformFeatureAccess().rafflesEnabled,
    canUseProductModeration: isProfileReady && canModerate,
    canUseIntroAdModeration: isProfileReady && canModerate,
    canUseSellerPersonalCategoryModeration: isProfileReady && canModerate,
    canUseProductReports: isProfileReady && canModerate,
    canUseProductPromotions: isProfileReady && canModerate,
    canUseRaffles: isProfileReady && canModerate,
    canUseDataConfirmationQueue: isProfileReady && canModerate,
    canUseInstallmentDisputes: isProfileReady && canModerate,
    canUseAdminOrders: isProfileReady && isAdmin,
    canUseSearchSynonymsAdmin: isProfileReady && isAdmin,
    canUseCategoryTreeAdmin: isProfileReady && isAdmin,
    canUseAppIntroAdmin: isProfileReady && isAdmin,
    canUseSiteHeaderBannerAdmin: isProfileReady && canModerate,
    canUsePopularProductsAdmin: isProfileReady && isAdmin,
  };
};

const STAFF_SECTION_ALIASES: Partial<Record<string, StaffSectionId>> = {
  raffles: "intro-ad-moderation",
  "seller-personal-category-moderation": "intro-ad-moderation",
  "product-manage-toggle-display-admin": "site-header-banner-admin",
};

export const resolveStaffSectionId = (sectionId: string): StaffSectionId | null => {
  const mapped = STAFF_SECTION_ALIASES[sectionId] ?? sectionId;
  return isStaffSectionId(mapped) ? mapped : null;
};

export const canAccessProfileSection = (
  sectionId: string,
  access: ReturnType<typeof useUserAccess>,
  hubAccess: ProfileHubAccess,
): boolean => {
  if (!hubAccess.isProfileReady) {
    return false;
  }

  const staffSectionId = resolveStaffSectionId(sectionId);
  if (staffSectionId) {
    return isStaffSectionAllowed(staffSectionId, {
      isAdmin: access.isAdmin,
      canModerate: access.canModerate,
    });
  }

  const flags: Record<string, boolean> = {
    overview: true,
    "my-products": hubAccess.canUseMyProducts,
    "my-sales": hubAccess.canUseMySales,
    "my-orders": hubAccess.canUseMyOrders,
    // Как web `canUseDealRequests`: готовый профиль — и покупатель, и продавец.
    "deal-requests": hubAccess.isProfileReady,
    // Как web `canUseSafeDeal`: заявку подаёт любой вошедший продавец.
    "safe-deal": hubAccess.isProfileReady,
    "delivery-payment": hubAccess.isProfileReady,
    "onec-integration": hubAccess.canUseOneCIntegration,
    courier: hubAccess.canUseCourier,
    "courier-overview": hubAccess.canUseCourierOverview,
    auction: hubAccess.canUseAuction,
    subscriptions: hubAccess.canUseSubscriptions,
    wishlist: hubAccess.canUseWishlist,
    "blocked-users": hubAccess.canUseBlockedUsers,
    "data-confirmation": hubAccess.canUseDataConfirmation,
    premium: hubAccess.canUsePremium,
    "loyalty-points": hubAccess.canUseLoyaltyPoints,
    "partner-program": hubAccess.canUsePartnerProgram,
    "affiliate-listings": hubAccess.canUsePartnerProgram,
    advertising: hubAccess.canUseAdvertising,
    "edit-profile": hubAccess.canUseEditProfile,
    "create-raffle": hubAccess.canUseCreateRaffle,
    installment: hubAccess.canUseInstallment,
    "installment-payments": hubAccess.canUseInstallment,
    "installment-sales": hubAccess.canUseInstallment,
  };

  return flags[sectionId] ?? false;
};
