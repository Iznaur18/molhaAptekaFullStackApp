import { memo } from "react";
import { Text, View } from "react-native";

import { CatalogBreadcrumb } from "@/features/catalog-filter/ui/CatalogBreadcrumb";
import type { HomeFeedSectionTab } from "@/features/home-feed/model/homeFeedSectionTab";
import { HomeFeedHeader } from "@/features/home-feed/ui/HomeFeedHeader";
import { HomeFeedSectionTabs } from "@/features/home-feed/ui/HomeFeedSectionTabs";
import { HomeFeedSellersSection } from "@/features/home-feed/ui/HomeFeedSellersSection";
import { HOME_PAGE_UI } from "@/shared/config/homePageUi";
import type { useFeedScreenStyles } from "@/shared/theme/catalogProductStyles";
import { useHomeFeedSectionTabStyles } from "@/shared/theme/homeFeedSectionTabStyles";

type HomeFeedListHeaderStyles = ReturnType<typeof useFeedScreenStyles>;

type HomeFeedListHeaderProps = {
  showHomeFeed: boolean;
  showCuratedLists: boolean;
  catalogBreadcrumbLabel: string | null;
  isCatalogEmpty: boolean;
  emptyLabel: string;
  styles: HomeFeedListHeaderStyles;
  sectionTab: HomeFeedSectionTab;
  onSectionTabChange: (tab: HomeFeedSectionTab) => void;
  sellerSearch: string;
  onSellerSearchChange: (next: string) => void;
  onCatalogRootPress?: () => void;
  /** Category FlatList: `16 - gridGap` → итог breadcrumb→сетка = web 1rem. */
  catalogBreadcrumbToolbarMarginBottom?: number;
};

export const HomeFeedListHeader = memo(
  ({
    showHomeFeed,
    showCuratedLists,
    catalogBreadcrumbLabel,
    isCatalogEmpty,
    emptyLabel,
    styles,
    sectionTab,
    onSectionTabChange,
    sellerSearch,
    onSellerSearchChange,
    onCatalogRootPress,
    catalogBreadcrumbToolbarMarginBottom,
  }: HomeFeedListHeaderProps) => {
    const tabStyles = useHomeFeedSectionTabStyles();
    const showSectionTabs = showHomeFeed && showCuratedLists;
    const activeTab: HomeFeedSectionTab = showSectionTabs ? sectionTab : "home";

    return (
      <View style={styles.listHeader}>
        {!showHomeFeed && catalogBreadcrumbLabel ? (
          <CatalogBreadcrumb
            variant="trail"
            label={catalogBreadcrumbLabel}
            onCatalogRootPress={onCatalogRootPress}
            toolbarMarginBottom={catalogBreadcrumbToolbarMarginBottom}
          />
        ) : null}
        {showHomeFeed ? (
          <HomeFeedHeader enabled={showHomeFeed} showCuratedLists={showCuratedLists} />
        ) : null}
        {showSectionTabs ? (
          <>
            <HomeFeedSectionTabs active={activeTab} onChange={onSectionTabChange} />
            {activeTab === "sellers" ? (
              <View style={tabStyles.afterTabs}>
                <HomeFeedSellersSection
                  searchTerm={sellerSearch}
                  onSearchChange={onSellerSearchChange}
                />
              </View>
            ) : null}
          </>
        ) : showHomeFeed ? (
          <CatalogBreadcrumb
            variant="display"
            label={HOME_PAGE_UI.BREADCRUMB_HOME}
            compactTop
          />
        ) : null}
        {showHomeFeed && activeTab === "home" && isCatalogEmpty ? (
          <View style={styles.centered}>
            <Text style={styles.empty}>{emptyLabel}</Text>
          </View>
        ) : null}
      </View>
    );
  },
);

HomeFeedListHeader.displayName = "HomeFeedListHeader";
