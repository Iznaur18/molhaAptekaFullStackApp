import { type ReactNode } from "react";
import { izSpacing } from "@izibuy/design-tokens";
import {
  Platform,
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import {
  initialWindowMetrics,
  SafeAreaProvider,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import { CREATE_RAFFLE_MODAL_UI } from "@/shared/config";
import { MODAL_SHEET_PANEL_TOP_RADIUS } from "@/shared/lib/modalSheetLayout";
import { useProductModalShellStyles } from "@/shared/theme/modalChromeStyles";
import { ModalSheetGradientBackdrop } from "@/shared/ui/ModalSheetGradientBackdrop";

const PANEL_MAX_HEIGHT_RATIO = 0.88;
/** Паритет web `@media (min-width: 40rem)` у `product-promotion-modal`. */
const FULL_HEIGHT_WIDE_BREAKPOINT_PX = 640;
const FULL_HEIGHT_WIDE_MAX_WIDTH_PX = 640;
/** Web `.product-modal-shell__header` padding-top после `env(safe-area-inset-top)`. */
const FULL_SCREEN_HEADER_TOP_GAP = izSpacing[4];

type ProductModalShellProps = {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  /** Как web `headerAddon` — вкладки под строкой close. */
  headerAddon?: ReactNode;
  /** Как web `hideTitle` — title только для a11y. */
  hideTitle?: boolean;
  /** Как web `hideCloseButton` — без ✕ в шапке. */
  hideCloseButton?: boolean;
  size?: "md" | "lg";
  scrollBody?: boolean;
  /**
   * Паритет web promo / fullHeight: сразу на весь экран (не bottom-sheet).
   * ≤640: edge-to-edge без радиуса; шире: maxWidth 40rem + `--iz-radius-sheet`.
   */
  fullScreen?: boolean;
};

type ShellStyles = ReturnType<typeof useProductModalShellStyles>;

/** RN `<Modal>` часто рвёт SafeArea context — свой provider + web `env()`. */
const resolveFullScreenHeaderPaddingTop = (safeAreaTop: number) => {
  if (Platform.OS === "web") {
    return `calc(env(safe-area-inset-top, 0px) + ${FULL_SCREEN_HEADER_TOP_GAP}px)` as const;
  }
  return safeAreaTop + FULL_SCREEN_HEADER_TOP_GAP;
};

const resolveFullScreenPanelPaddingBottom = (safeAreaBottom: number) => {
  if (Platform.OS === "web") {
    return `max(${safeAreaBottom}px, env(safe-area-inset-bottom, 0px))` as const;
  }
  return safeAreaBottom;
};

export const ProductModalShell = (props: ProductModalShellProps) => {
  if (props.fullScreen) {
    return (
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <ProductModalShellContent {...props} />
      </SafeAreaProvider>
    );
  }
  return <ProductModalShellContent {...props} />;
};

const ProductModalShellContent = ({
  title,
  onClose,
  children,
  footer,
  headerAddon = null,
  hideTitle = false,
  hideCloseButton = false,
  size: _size = "lg",
  scrollBody = true,
  fullScreen = false,
}: ProductModalShellProps) => {
  const styles = useProductModalShellStyles();
  const insets = useSafeAreaInsets();
  const { height: windowHeight, width: windowWidth } = useWindowDimensions();
  const panelMaxHeight = Math.floor(windowHeight * PANEL_MAX_HEIGHT_RATIO);
  const isFullHeightWide = fullScreen && windowWidth > FULL_HEIGHT_WIDE_BREAKPOINT_PX;
  const bodyContentStyle = fullScreen
    ? isFullHeightWide
      ? styles.bodyContentFullScreenWide
      : styles.bodyContentFullScreenPhone
    : styles.bodyContent;
  const footerStyle = fullScreen
    ? [styles.footer, styles.footerFullScreen]
    : styles.footer;
  const fullScreenHeaderStyle = fullScreen
    ? ({
        paddingTop: resolveFullScreenHeaderPaddingTop(
          insets.top,
        ) as ViewStyle["paddingTop"],
      } satisfies ViewStyle)
    : null;

  const body = scrollBody ? (
    <ScrollView
      style={styles.bodyScroll}
      contentContainerStyle={bodyContentStyle}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      automaticallyAdjustsScrollIndicatorInsets
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.bodyScroll, bodyContentStyle]}>{children}</View>
  );

  if (fullScreen) {
    return (
      <View
        style={[
          styles.backdropFullScreen,
          isFullHeightWide
            ? {
                alignItems: "center",
                justifyContent: "center",
                paddingHorizontal: Math.max(
                  0,
                  (windowWidth - FULL_HEIGHT_WIDE_MAX_WIDTH_PX) / 2,
                ),
              }
            : null,
        ]}
        accessibilityViewIsModal
        accessibilityLabel={title}
      >
        {isFullHeightWide ? <ModalSheetGradientBackdrop /> : null}
        {isFullHeightWide ? (
          <Pressable
            style={styles.backdropDismiss}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel={CREATE_RAFFLE_MODAL_UI.ARIA_CLOSE}
          />
        ) : null}
        <View
          style={[
            styles.panelFullScreen,
            {
              paddingBottom: resolveFullScreenPanelPaddingBottom(
                insets.bottom,
              ) as ViewStyle["paddingBottom"],
            },
            isFullHeightWide
              ? {
                  width: "100%",
                  maxWidth: FULL_HEIGHT_WIDE_MAX_WIDTH_PX,
                  borderTopLeftRadius: MODAL_SHEET_PANEL_TOP_RADIUS,
                  borderTopRightRadius: MODAL_SHEET_PANEL_TOP_RADIUS,
                  borderBottomLeftRadius: MODAL_SHEET_PANEL_TOP_RADIUS,
                  borderBottomRightRadius: MODAL_SHEET_PANEL_TOP_RADIUS,
                }
              : null,
          ]}
        >
          {renderHeader({
            styles,
            title,
            onClose,
            hideTitle,
            hideCloseButton,
            headerAddon,
            headerStyle: fullScreenHeaderStyle,
          })}
          {body}
          {footer ? <View style={footerStyle}>{footer}</View> : null}
        </View>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.backdrop,
        {
          paddingTop: Math.max(insets.top, 16),
          paddingBottom: Math.max(insets.bottom, 16),
        },
      ]}
      accessibilityViewIsModal
      accessibilityLabel={title}
    >
      <ModalSheetGradientBackdrop />
      <Pressable
        style={styles.backdropDismiss}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel={CREATE_RAFFLE_MODAL_UI.ARIA_CLOSE}
      />
      <View
        style={[
          styles.panel,
          {
            maxHeight: panelMaxHeight,
          },
        ]}
      >
        {renderHeader({
          styles,
          title,
          onClose,
          hideTitle,
          hideCloseButton,
          headerAddon,
          headerStyle: null,
        })}
        {body}
        {footer ? <View style={footerStyle}>{footer}</View> : null}
      </View>
    </View>
  );
};

type HeaderArgs = {
  styles: ShellStyles;
  title: string;
  onClose: () => void;
  hideTitle: boolean;
  hideCloseButton: boolean;
  headerAddon: ReactNode;
  headerStyle: StyleProp<ViewStyle>;
};

const renderHeader = ({
  styles,
  title,
  onClose,
  hideTitle,
  hideCloseButton,
  headerAddon,
  headerStyle,
}: HeaderArgs) => (
  <View
    style={[
      styles.header,
      headerAddon != null ? styles.headerWithAddon : null,
      headerStyle,
    ]}
  >
    <View
      style={[
        styles.headerTop,
        hideTitle ? styles.headerTopTitleHidden : null,
        hideCloseButton ? styles.headerTopNoClose : null,
      ]}
    >
      {hideTitle ? (
        <Text style={styles.visuallyHiddenTitle}>{title}</Text>
      ) : (
        <Text style={styles.title} numberOfLines={2}>
          {title}
        </Text>
      )}
      {hideCloseButton ? null : (
        <Pressable
          style={({ pressed }) => [
            styles.closeButton,
            pressed && styles.closeButtonPressed,
          ]}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={CREATE_RAFFLE_MODAL_UI.ARIA_CLOSE}
        >
          <Text style={styles.closeButtonText}>✕</Text>
        </Pressable>
      )}
    </View>
    {headerAddon != null ? <View style={styles.headerAddon}>{headerAddon}</View> : null}
  </View>
);
