import { Redirect } from "expo-router";

import { RaffleProductsPage } from "@/features/raffle-products-page/ui/RaffleProductsPage";
import { getMobilePlatformFeatureAccess } from "@/shared/config/getMobilePlatformFeatureAccess";

export default function RaffleProductsScreen() {
  if (!getMobilePlatformFeatureAccess().rafflesEnabled) {
    return <Redirect href="/(tabs)" />;
  }
  return <RaffleProductsPage />;
}
