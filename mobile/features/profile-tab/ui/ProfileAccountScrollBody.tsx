import { type ReactElement, type ReactNode, type RefObject } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { useProfileAccountNestedListScroll } from "@/features/profile-tab/model/ProfileAccountScrollContext";

type ProfileAccountScrollBodyProps = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  refreshControl?: ScrollViewProps["refreshControl"];
  scrollRef?: RefObject<ScrollView | null>;
  onScrollOffsetChange?: (offsetY: number) => void;
  /** Доп. нижний отступ под soft keyboard. */
  keyboardBottomInset?: number;
};

/**
 * Desktop ProfileAccountShell: ScrollView внутри outer ScrollView с scrollEnabled={false}
 * даёт height 0 на RN web. outerScrollOwns → View; drawer → ScrollView.
 */
export const ProfileAccountScrollBody = ({
  children,
  style,
  contentContainerStyle,
  accessibilityLabel,
  refreshControl,
  scrollRef,
  onScrollOffsetChange,
  keyboardBottomInset = 0,
}: ProfileAccountScrollBodyProps): ReactElement => {
  const { outerScrollOwns, scrollEnabled, resolveListStyle } =
    useProfileAccountNestedListScroll();

  const listStyle = resolveListStyle(style);
  const keyboardPad =
    keyboardBottomInset > 0 ? { paddingBottom: keyboardBottomInset + 24 } : null;

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    onScrollOffsetChange?.(event.nativeEvent.contentOffset.y);
  };

  if (outerScrollOwns) {
    return (
      <View style={listStyle} accessibilityLabel={accessibilityLabel}>
        <View
          style={[
            { flexDirection: "column", width: "100%" },
            contentContainerStyle,
            keyboardPad,
          ]}
        >
          {children}
        </View>
      </View>
    );
  }

  const scrollView = (
    <ScrollView
      ref={scrollRef}
      style={listStyle}
      scrollEnabled={scrollEnabled}
      contentContainerStyle={[contentContainerStyle, keyboardPad]}
      accessibilityLabel={accessibilityLabel}
      refreshControl={refreshControl}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      automaticallyAdjustKeyboardInsets={Platform.OS !== "web"}
      automaticallyAdjustsScrollIndicatorInsets={Platform.OS !== "web"}
      onScroll={onScrollOffsetChange ? handleScroll : undefined}
      scrollEventThrottle={onScrollOffsetChange ? 16 : undefined}
    >
      {children}
    </ScrollView>
  );

  if (Platform.OS === "ios") {
    return (
      <KeyboardAvoidingView style={listStyle} behavior="padding">
        {scrollView}
      </KeyboardAvoidingView>
    );
  }

  return scrollView;
};
