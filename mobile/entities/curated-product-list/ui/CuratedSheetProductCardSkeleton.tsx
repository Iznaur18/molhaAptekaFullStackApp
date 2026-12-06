import { View } from "react-native";

import { useCuratedSheetProductCardStyles } from "@/shared/theme/curatedSheetProductCardStyles";
import { useAppTheme } from "@/shared/theme/AppThemeProvider";
import { SkeletonShimmer } from "@/shared/ui/SkeletonShimmer";

type CuratedSheetProductCardSkeletonProps = {
  width: number;
  height: number;
};

export const CuratedSheetProductCardSkeleton = ({
  width,
  height,
}: CuratedSheetProductCardSkeletonProps) => {
  const styles = useCuratedSheetProductCardStyles();
  const theme = useAppTheme();
  const mediaSize = Math.max(0, width);

  return (
    <View
      style={[styles.card, { width, maxHeight: height }]}
      accessibilityElementsHidden
    >
      <SkeletonShimmer
        style={{
          width: mediaSize,
          aspectRatio: 1,
          borderRadius: 16,
          backgroundColor: theme.colors.surfaceMuted,
        }}
      />
      <SkeletonShimmer
        style={{
          width: "62%",
          height: 15,
          marginHorizontal: 2,
          borderRadius: 999,
          backgroundColor: theme.colors.surfaceMuted,
        }}
      />
      <SkeletonShimmer
        style={{
          width: "92%",
          height: 12,
          marginHorizontal: 2,
          borderRadius: 999,
          backgroundColor: theme.colors.surfaceMuted,
        }}
      />
      <SkeletonShimmer
        style={{
          width: "88%",
          height: 12,
          marginHorizontal: 2,
          borderRadius: 999,
          backgroundColor: theme.colors.surfaceMuted,
        }}
      />
      <SkeletonShimmer
        style={{
          width: "68%",
          height: 12,
          marginHorizontal: 2,
          borderRadius: 999,
          backgroundColor: theme.colors.surfaceMuted,
        }}
      />
    </View>
  );
};

type CuratedSheetProductCardSkeletonGridProps = {
  count?: number;
  cardWidth: number;
  cardHeight: number;
  gap: number;
};

export const CuratedSheetProductCardSkeletonGrid = ({
  count = 9,
  cardWidth,
  cardHeight,
  gap,
}: CuratedSheetProductCardSkeletonGridProps) => (
  <View
    style={{
      flexDirection: "row",
      flexWrap: "wrap",
      alignItems: "flex-start",
      gap,
      marginTop: gap > 0 ? undefined : 0,
    }}
    accessibilityLabel="Загрузка товаров"
  >
    {Array.from({ length: count }, (_, index) => (
      <CuratedSheetProductCardSkeleton
        key={`sheet-skel-${index}`}
        width={cardWidth}
        height={cardHeight}
      />
    ))}
  </View>
);
