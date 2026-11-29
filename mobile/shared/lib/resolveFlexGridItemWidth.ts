import { Platform, type DimensionValue, type ViewStyle } from "react-native";

import { resolveGridTileWidth } from "@/shared/lib/resolveGridTileWidth";

type ResolveFlexGridItemWidthInput = {
  contentWidth: number;
  columns: number;
  gap: number;
};

/**
 * Web: calc от 100% родителя — устойчиво к скроллбару и субпикселям.
 * Native: фиксированная ширина по доступному контенту.
 */
export const resolveFlexGridItemWidthStyle = ({
  contentWidth,
  columns,
  gap,
}: ResolveFlexGridItemWidthInput): ViewStyle => {
  if (columns <= 0) {
    return {};
  }

  if (Platform.OS === "web") {
    const totalGap = gap * Math.max(0, columns - 1);
    // Web-only calc(): react-native-web поддерживает, но RN-типы его не знают.
    // Safari/RN-web округляют ширину вверх (185.67→186): 3×186+2×gap > 100%
    // и третья плитка уезжает на следующую строку — визуально «2 в ряд».
    // −0.5px держит ряд в пределах родителя (web CSS grid minmax(0,1fr) так не страдает).
    const cell = `calc((100% - ${totalGap}px) / ${columns} - 0.5px)`;
    return {
      flexGrow: 0,
      flexShrink: 0,
      width: cell as unknown as DimensionValue,
      maxWidth: cell as unknown as DimensionValue,
      boxSizing: "border-box",
    };
  }

  const tileWidth = resolveGridTileWidth(contentWidth, columns, gap);
  return tileWidth > 0 ? { width: tileWidth } : {};
};
