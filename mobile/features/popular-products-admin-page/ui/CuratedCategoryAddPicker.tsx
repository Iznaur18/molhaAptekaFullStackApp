import { Text, View } from "react-native";

import type { CuratedCategoryKind } from "@/entities/curated-category-list/api/curatedCategoryListAdminApi";
import { CreateProductCategoryPicker } from "@/features/create-product/ui/CreateProductCategoryPicker";
import { POPULAR_CATEGORIES_ADMIN_PAGE_UI } from "@/shared/config";
import { useAdminPanelStyles } from "@/shared/theme/adminPanelStyles";

type CuratedCategorySelection = {
  kind: CuratedCategoryKind;
  refId: string;
  label: string;
};

type CuratedCategoryAddPickerProps = {
  kind: CuratedCategoryKind;
  onKindChange: (kind: CuratedCategoryKind) => void;
  listRegionCode: string;
  selectedRefId: string;
  selectedLabel: string;
  onSelect: (selection: CuratedCategorySelection) => void;
  disabled?: boolean;
};

/** personal на главную нельзя — только tree (и user на web). */
export const CuratedCategoryAddPicker = ({
  selectedRefId,
  selectedLabel,
  onSelect,
  disabled = false,
}: CuratedCategoryAddPickerProps) => {
  const styles = useAdminPanelStyles();

  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>
        {POPULAR_CATEGORIES_ADMIN_PAGE_UI.CATEGORY_KIND_TREE}
      </Text>
      <CreateProductCategoryPicker
        selectedCategoryId={selectedRefId || null}
        selectedCategoryLabel={selectedLabel}
        onSelect={(categoryId, label) =>
          onSelect({ kind: "tree", refId: categoryId, label })
        }
        disabled={disabled}
      />
    </View>
  );
};
