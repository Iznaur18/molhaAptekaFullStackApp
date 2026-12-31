import { Image, StyleSheet, Text, View, useWindowDimensions } from "react-native";

import { useMyCartQuery } from "@/entities/cart/model/useMyCartQuery";
import { LUCKY_BOX_SECTION_UI as UI } from "@/shared/config";
import { useSellerGamesStyles } from "@/shared/theme/sellerGamesStyles";
import { GradientFill } from "@/shared/ui/GradientFill";
import type { LuckyBoxPlay } from "../api/luckyBoxApi";

type Props = {
  productId: string;
  name?: string | null;
  cartPrize: LuckyBoxPlay["cartPrize"];
  expiry: string | null;
};

export function LuckyBoxGiftResult({ productId, name, cartPrize, expiry }: Props) {
  const styles = useSellerGamesStyles();
  const { width } = useWindowDimensions();
  const size = Math.min(112, Math.max(64, width * 0.22));
  const cart = useMyCartQuery();
  const inCart = cartPrize?.ok ?? (cart.data?.[productId] ?? 0) > 0;
  return (
    <View style={[styles.result, gift.panel]} accessibilityLiveRegion="polite">
      <GradientFill colors={["#fff5dc", "#ffae6e"]} />
      <View style={gift.copy}>
        <Text style={gift.title}>
          {inCart ? UI.GIFT_IN_CART : UI.WIN_PRODUCT_TITLE(name ?? "")}
        </Text>
        <Text style={[styles.resultText, gift.text]}>
          {inCart && name ? <Text style={gift.name}>{name}. </Text> : null}
          {cartPrize?.ok === false
            ? cartPrize.message || UI.CART_PRIZE_ADD_FAILED
            : UI.GIFT_CONDITION}
        </Text>
        {expiry ? (
          <View style={[styles.timerPill, gift.timer]}>
            <Text style={[styles.timerPillText, gift.time]}>⏳ {expiry}</Text>
          </View>
        ) : null}
      </View>
      <Image
        accessible={false}
        source={require("../../../assets/images/lucky-box-gift.png")}
        resizeMode="contain"
        style={{ width: size, height: size, flexShrink: 0 }}
      />
    </View>
  );
}

const gift = StyleSheet.create({
  panel: {
    flexDirection: "row",
    alignItems: "center",
    borderColor: "#ff9949",
    overflow: "hidden",
    paddingRight: 4,
    paddingVertical: 8,
  },
  copy: { flex: 1, minWidth: 0, gap: 3 },
  title: { color: "#43160a", fontSize: 17, fontWeight: "800" },
  text: { color: "#703219" },
  name: { fontWeight: "700" },
  timer: { backgroundColor: "#972e10", maxWidth: "100%" },
  time: { color: "#fff", flexShrink: 1 },
});
