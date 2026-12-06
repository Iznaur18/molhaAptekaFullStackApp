import { resolveRaffleOrganizerDisplayName } from "@izibuy/shared-lib";
import { Pressable, ScrollView, Text, View } from "react-native";

import type { RaffleFromApi } from "@/entities/raffle/model/types";
import { RAFFLE_PRODUCTS_PAGE_UI } from "@/shared/config";
import { useRaffleProductsPageStyles } from "@/shared/theme/commerceScreenStyles";

type RaffleOrganizerChipsProps = {
  raffles: RaffleFromApi[];
  activeRaffleId: string;
  onSelectRaffleId: (raffleId: string) => void;
};

export const RaffleOrganizerChips = ({
  raffles,
  activeRaffleId,
  onSelectRaffleId,
}: RaffleOrganizerChipsProps) => {
  const styles = useRaffleProductsPageStyles();

  if (raffles.length === 0) {
    return null;
  }

  return (
    <View
      style={styles.organizerChips}
      accessibilityRole="tablist"
      accessibilityLabel={RAFFLE_PRODUCTS_PAGE_UI.ORGANIZERS_ARIA}
    >
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.organizerChipsRow}
      >
        {raffles.map((raffle) => {
          const raffleId = raffle._id != null ? String(raffle._id) : "";
          if (!raffleId) {
            return null;
          }
          const label =
            resolveRaffleOrganizerDisplayName(raffle) ??
            RAFFLE_PRODUCTS_PAGE_UI.ORGANIZER_FALLBACK;
          const isActive = raffleId === String(activeRaffleId);
          return (
            <Pressable
              key={raffleId}
              style={[styles.organizerChip, isActive && styles.organizerChipActive]}
              accessibilityRole="button"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={RAFFLE_PRODUCTS_PAGE_UI.OPEN_ORGANIZER_RAFFLE_ARIA(
                label,
              )}
              onPress={() => {
                if (isActive) {
                  return;
                }
                onSelectRaffleId(raffleId);
              }}
            >
              <Text
                style={[
                  styles.organizerChipText,
                  isActive && styles.organizerChipTextActive,
                ]}
                numberOfLines={1}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
};
