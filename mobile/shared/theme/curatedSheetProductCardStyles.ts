import { StyleSheet } from "react-native";

import { createThemedStyles } from "@/shared/theme/createThemedStyles";

export const useCuratedSheetProductCardStyles = createThemedStyles((theme) => ({
  card: {
    flexGrow: 0,
    flexShrink: 0,
    gap: 6,
    minWidth: 0,
  },
  media: {
    position: "relative",
    width: "100%",
    aspectRatio: 1,
    overflow: "hidden",
    borderRadius: 22,
    backgroundColor: theme.colors.surfaceMuted,
  },
  imagePress: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  image: {
    ...StyleSheet.absoluteFillObject,
  },
  imageFallback: {
    fontSize: 12.5,
    color: theme.colors.textSecondary,
    paddingHorizontal: 8,
    textAlign: "center",
  },
  addBtn: {
    position: "absolute",
    right: 6,
    bottom: 6,
    zIndex: 2,
    width: 36,
    height: 36,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: theme.colors.ink,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 3,
    elevation: 2,
  },
  addBtnInCart: {
    borderColor: theme.colors.action,
    backgroundColor: theme.colors.actionSoft,
  },
  plus: {
    width: 16,
    height: 16,
    position: "relative",
  },
  plusBar: {
    position: "absolute",
    backgroundColor: theme.colors.text,
    borderRadius: 999,
  },
  plusBarH: {
    left: 0,
    right: 0,
    top: "50%",
    marginTop: -1.75,
    height: 3.5,
  },
  plusBarV: {
    top: 0,
    bottom: 0,
    left: "50%",
    marginLeft: -1.75,
    width: 3.5,
  },
  addLabel: {
    fontSize: 13,
    fontWeight: "700",
    lineHeight: 16,
    color: theme.colors.text,
  },
  addLabelInCart: {
    color: theme.colors.action,
  },
  meta: {
    gap: 6,
  },
  price: {
    paddingHorizontal: 2,
    fontSize: 15.2,
    fontWeight: "700",
    lineHeight: 18.4,
    color: theme.colors.action,
  },
  name: {
    paddingHorizontal: 2,
    fontSize: 12.5,
    fontWeight: "500",
    lineHeight: 15.6,
    color: theme.colors.text,
  },
}));
