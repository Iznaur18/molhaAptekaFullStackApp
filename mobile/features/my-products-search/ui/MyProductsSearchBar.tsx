import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { CATALOG_SEARCH_QUERY_MAX_LENGTH } from "@molha/api-contract";
import { ActivityIndicator, Pressable, Text, TextInput, View } from "react-native";

import { MY_PRODUCTS_SEARCH_UI } from "@/shared/config";
import { useAppTheme } from "@/shared/theme/AppThemeProvider";
import { useMyProductsSearchBarStyles } from "@/shared/theme/myProductsSearchBarStyles";

type MyProductsSearchBarProps = {
  value: string;
  onChange: (next: string) => void;
  onSubmit: () => void;
  isPending?: boolean;
};

/** Паритет web `widgets/my-products-search/ui/MyProductsSearchBar`. */
export const MyProductsSearchBar = ({
  value,
  onChange,
  onSubmit,
  isPending = false,
}: MyProductsSearchBarProps) => {
  const styles = useMyProductsSearchBarStyles();
  const theme = useAppTheme();
  const showClear = value.length > 0;

  return (
    <View style={styles.root} accessibilityRole="search">
      <View style={styles.inputWrap}>
        <MaterialIcons
          name="search"
          size={20}
          color={theme.colors.textMuted}
          style={styles.leadingIcon}
          pointerEvents="none"
        />
        <TextInput
          style={[styles.field, isPending ? styles.fieldPending : null]}
          value={value}
          onChangeText={onChange}
          onSubmitEditing={onSubmit}
          returnKeyType="search"
          placeholder={MY_PRODUCTS_SEARCH_UI.PLACEHOLDER}
          placeholderTextColor={theme.colors.textMuted}
          accessibilityLabel={MY_PRODUCTS_SEARCH_UI.ARIA_LABEL}
          autoCorrect={false}
          autoCapitalize="none"
          clearButtonMode="never"
          maxLength={CATALOG_SEARCH_QUERY_MAX_LENGTH}
        />
        {isPending ? (
          <ActivityIndicator
            style={styles.spinner}
            size="small"
            color={theme.colors.action}
            accessibilityLabel={MY_PRODUCTS_SEARCH_UI.PENDING_ARIA}
          />
        ) : null}
        {showClear ? (
          <Pressable
            style={styles.clearButton}
            accessibilityRole="button"
            accessibilityLabel={MY_PRODUCTS_SEARCH_UI.CLEAR_ARIA}
            onPress={() => onChange("")}
            hitSlop={8}
          >
            <Text style={styles.clearText}>×</Text>
          </Pressable>
        ) : null}
      </View>
      <Pressable style={styles.submit} accessibilityRole="button" onPress={onSubmit}>
        <Text style={styles.submitText}>{MY_PRODUCTS_SEARCH_UI.SUBMIT}</Text>
      </Pressable>
    </View>
  );
};
