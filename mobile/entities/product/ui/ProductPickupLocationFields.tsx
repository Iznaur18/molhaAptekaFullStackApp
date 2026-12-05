import {
  buildLegacyDeliveryFlags,
  listDeliveryCarriersForRegion,
  PRODUCT_DELIVERY_CARRIER_GITORG,
  PRODUCT_DELIVERY_CARRIER_LABEL_RU,
  PRODUCT_DELIVERY_CARRIER_LOBO,
  PRODUCT_DELIVERY_CARRIER_SELLER,
  PRODUCT_DELIVERY_FULFILLMENT_ENABLED,
  PRODUCT_PICKUP_ADDRESS_MAX_LENGTH,
  productShipsToBuyer,
  resolveProductDeliveryCarrier,
  SHIPPING_PROVIDER_CDEK,
  SHIPPING_PROVIDER_LABEL_RU,
  SHIPPING_PROVIDERS,
} from "@molha/api-contract";
import { useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { createUserSavedAddressId } from "@/entities/address/lib/createUserSavedAddressId";
import type { RuDeliveryAddressValue } from "@/entities/address/model/types";
import {
  AddressSuggestInput,
  type AddressSuggestInputHandle,
} from "@/entities/address/ui/AddressSuggestInput";
import {
  SavedAddressPicker,
  type SavedAddressPickerItem,
} from "@/entities/address/ui/SavedAddressPicker";
import {
  canUseSavedAddressAsPickupLocation,
  manualPickupLocations,
  normalizePickupLocations,
  pickupLocationsFromSelectedAddresses,
  pickupLocationsLimit,
  type ProductPickupLocationValue as PickupPointValue,
} from "@/entities/product/lib/productPickupLocationsFromSavedAddresses";
import { resolvePickupGeoForSavedAddress } from "@/entities/product/lib/resolvePickupGeoForSavedAddress";
import { useShippingCarriersQuery } from "@/entities/shipping/model/useShippingCarriersQuery";
import { PRODUCT_PICKUP_UI } from "@/shared/config";
import { mixHexColors } from "@/shared/lib/mixHexColors";
import { useAppTheme, useAppThemeSettings } from "@/shared/theme/AppThemeProvider";
import { useFormFieldStyles } from "@/shared/theme/formChromeStyles";

/** Тёмная тема: action = серебро, на кнопке «Добавить точку» — фиолет как статус доставки. */
const DARK_ADD_POINT_BG = "#7c3aed";
const DARK_ADD_POINT_TEXT = "#ffffff";

const CUSTOM_MAP_HOST_STYLE = {
  position: "absolute" as const,
  width: 1,
  height: 1,
  opacity: 0,
  overflow: "hidden" as const,
};

export type ProductPickupLocationValue = {
  productPickupAddress: string;
  productPickupLat: number | null;
  productPickupLon: number | null;
  productPickupEnabled: boolean;
  productDeliveryEnabled: boolean;
  productCourierDeliveryEnabled?: boolean;
  productDeliveryCarrier?: string;
  productRegionCode?: string | null;
  productPickupSelectedFromSuggest?: boolean;
};

type CdekControl = {
  connected: boolean;
  enabled: boolean;
  pending: boolean;
  onToggle: (enabled: boolean) => void;
};

type ProductPickupLocationFieldsProps = {
  address: string;
  lat: number | null;
  lon: number | null;
  pickupEnabled?: boolean;
  deliveryEnabled?: boolean;
  courierDeliveryEnabled?: boolean;
  productDeliveryCarrier?: string;
  productRegionCode?: string;
  sellerRegionCode?: string;
  disabled?: boolean;
  selectedFromSuggest?: boolean;
  addressLineDisplayOnly?: boolean;
  onChange: (next: ProductPickupLocationValue) => void;
  /** Книга адресов профиля — из неё продавец отмечает точки самовывоза. */
  savedAddresses?: SavedAddressPickerItem[];
  pickupLocations?: PickupPointValue[];
  onPickupLocationsChange?: (next: PickupPointValue[]) => void;
  cdekControl?: CdekControl | null;
};

const toAddressValue = (
  address: string,
  lat: number | null,
  lon: number | null,
  selectedFromSuggest: boolean,
): RuDeliveryAddressValue => ({
  line: address,
  flat: "",
  fiasId: "",
  geo: lat != null && lon != null ? { lat, lon } : null,
  selectedFromSuggest,
});

export const ProductPickupLocationFields = ({
  address,
  lat,
  lon,
  pickupEnabled = true,
  deliveryEnabled = false,
  courierDeliveryEnabled = false,
  productDeliveryCarrier = "",
  productRegionCode = "",
  sellerRegionCode = "",
  disabled = false,
  selectedFromSuggest = false,
  addressLineDisplayOnly = false,
  onChange,
  savedAddresses = [],
  pickupLocations = [],
  onPickupLocationsChange,
  cdekControl = null,
}: ProductPickupLocationFieldsProps) => {
  const theme = useAppTheme();
  const { colorScheme } = useAppThemeSettings();
  const fieldStyles = useFormFieldStyles();
  const carriersQuery = useShippingCarriersQuery(!disabled);
  const addressInputRef = useRef<AddressSuggestInputHandle>(null);
  const isDark = colorScheme === "dark";
  const addPointBg = isDark ? DARK_ADD_POINT_BG : theme.colors.action;
  const addPointText = isDark ? DARK_ADD_POINT_TEXT : theme.colors.onContrast;

  /** Координаты, догеокодированные по строке адреса, — книгу они не меняют. */
  const [resolvedGeo, setResolvedGeo] = useState<
    Record<string, { lat: number; lon: number }>
  >({});
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  /** Адреса, для которых подсказки координат не дали, — их выбрать нельзя. */
  const [unresolvedIds, setUnresolvedIds] = useState<readonly string[]>([]);

  const bookAddresses = savedAddresses.map((item) => {
    const geo = resolvedGeo[String(item.id)];
    return geo ? { ...item, geo } : item;
  });

  const shipsToBuyer = productShipsToBuyer({
    productDeliveryCarrier,
    productDeliveryEnabled: deliveryEnabled,
    productCourierDeliveryEnabled: courierDeliveryEnabled,
  });
  const currentCarrier =
    resolveProductDeliveryCarrier({
      productDeliveryCarrier,
      productDeliveryEnabled: deliveryEnabled,
      productCourierDeliveryEnabled: courierDeliveryEnabled,
    }) ?? "";

  /** Склад без самовывоза отгружает с одной точки — как в вебе. */
  const locationsLimit = pickupLocationsLimit(pickupEnabled || courierDeliveryEnabled);

  const defaultPointId = pickupLocations.find((item) => item.isDefault)?.id ?? null;

  /** Точки, добавленные вручную / с карты — в списке над «Указать другой». */
  const manualPoints = manualPickupLocations(pickupLocations, bookAddresses);
  const customAddressItems: SavedAddressPickerItem[] = manualPoints.map((point) => ({
    id: point.id,
    line: point.address,
    label: point.label || undefined,
    isDefault: point.isDefault,
  }));
  const pickerAddresses = [...bookAddresses, ...customAddressItems];
  const showAddressPicker =
    typeof onPickupLocationsChange === "function" && pickerAddresses.length > 0;
  const selectedPointIds = pickupLocations.map((item) => item.id);
  const selectedBookIds = useMemo(() => {
    const bookIds = new Set(bookAddresses.map((item) => String(item.id)));
    return selectedPointIds.filter((id) => bookIds.has(String(id)));
  }, [bookAddresses, selectedPointIds]);

  const shippingFromHint =
    currentCarrier === PRODUCT_DELIVERY_CARRIER_SELLER
      ? PRODUCT_PICKUP_UI.SHIPPING_FROM_HINT_SELLER
      : currentCarrier === PRODUCT_DELIVERY_CARRIER_GITORG
        ? PRODUCT_PICKUP_UI.SHIPPING_FROM_HINT_COURIER
        : PRODUCT_PICKUP_UI.SHIPPING_FROM_HINT(
            (PRODUCT_DELIVERY_CARRIER_LABEL_RU as Record<string, string>)[
              currentCarrier
            ] ?? "доставки",
          );

  const commitPoints = (nextPoints: PickupPointValue[]) => {
    onPickupLocationsChange?.(
      normalizePickupLocations(nextPoints, defaultPointId, locationsLimit),
    );
  };

  const commitToggle = (id: string, addresses: SavedAddressPickerItem[]) => {
    const nextIds = selectedBookIds.includes(id)
      ? selectedBookIds.filter((item) => item !== id)
      : locationsLimit === 1
        ? [id]
        : [...selectedBookIds, id];
    const fromBook = pickupLocationsFromSelectedAddresses(
      addresses,
      nextIds,
      defaultPointId,
    );
    commitPoints(locationsLimit === 1 ? fromBook : [...fromBook, ...manualPoints]);
  };

  const togglePickupPoint = (id: string) => {
    if (disabled || resolvingId != null) {
      return;
    }
    const manual = manualPoints.find((point) => point.id === id);
    if (manual) {
      commitPoints(pickupLocations.filter((point) => point.id !== id));
      return;
    }
    const item = bookAddresses.find((address) => address.id === id);
    // Адрес без координат контракт как точку не примет. Веб в этом месте не
    // блокирует адрес, а догеокодирует его по строке — делаем так же, иначе
    // выбрать нельзя половину собственной книги.
    if (item != null && !canUseSavedAddressAsPickupLocation(item)) {
      setResolvingId(id);
      void resolvePickupGeoForSavedAddress(item)
        .then((geo) => {
          if (geo == null) {
            setUnresolvedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
            return;
          }
          setResolvedGeo((prev) => ({ ...prev, [id]: geo }));
          commitToggle(
            id,
            bookAddresses.map((address) =>
              address.id === id ? { ...address, geo } : address,
            ),
          );
        })
        .finally(() => {
          setResolvingId(null);
        });
      return;
    }
    commitToggle(id, bookAddresses);
  };

  /** Адрес с карты → опция в списке над «Указать другой на карте». */
  const commitCustomAddress = (next: RuDeliveryAddressValue) => {
    if (typeof onPickupLocationsChange !== "function") {
      return;
    }
    const line = String(next.line ?? "").trim();
    const nextLat = next.geo?.lat ?? null;
    const nextLon = next.geo?.lon ?? null;
    if (!line || nextLat == null || nextLon == null) {
      return;
    }
    const existingCustom = manualPoints[0] ?? null;
    const customPoint: PickupPointValue = {
      id: existingCustom?.id ?? createUserSavedAddressId(),
      label: existingCustom?.label ?? "",
      address: line,
      lat: nextLat,
      lon: nextLon,
      isDefault: pickupLocations.length === 0 || existingCustom?.isDefault === true,
    };
    const fromBook = pickupLocationsFromSelectedAddresses(
      bookAddresses,
      selectedBookIds,
      defaultPointId,
    );
    commitPoints(locationsLimit === 1 ? [customPoint] : [...fromBook, customPoint]);
  };

  const emit = (patch: Partial<ProductPickupLocationValue>) => {
    onChange({
      productPickupAddress: address,
      productPickupLat: lat,
      productPickupLon: lon,
      productPickupEnabled: pickupEnabled,
      productDeliveryEnabled: deliveryEnabled,
      productCourierDeliveryEnabled: courierDeliveryEnabled,
      productDeliveryCarrier,
      productPickupSelectedFromSuggest: selectedFromSuggest,
      ...patch,
    });
  };

  const openCustomMap = () => {
    if (disabled) {
      return;
    }
    addressInputRef.current?.openMap();
  };

  const deliverySelectable = PRODUCT_DELIVERY_FULFILLMENT_ENABLED && !disabled;

  const carrierRegionCode = productRegionCode || sellerRegionCode;
  const enabledCarrierIds = useMemo(
    () =>
      new Set(
        (carriersQuery.data ?? [])
          .filter((row) => row.available)
          .map((row) => row.carrierId),
      ),
    [carriersQuery.data],
  );
  const availableCarriers = useMemo(
    () =>
      listDeliveryCarriersForRegion(carrierRegionCode).filter((carrier) =>
        enabledCarrierIds.has(carrier),
      ),
    [carrierRegionCode, enabledCarrierIds],
  );

  const togglePickup = () => {
    if (disabled) {
      return;
    }
    if (pickupEnabled && !shipsToBuyer) {
      return;
    }
    emit({ productPickupEnabled: !pickupEnabled });
  };

  /** Доставка целиком: вкл — сразу рабочая служба; выкл — гасим всё. */
  const toggleDeliveryMode = () => {
    if (disabled) {
      return;
    }
    if (shipsToBuyer && !pickupEnabled) {
      return;
    }
    emit(
      shipsToBuyer
        ? {
            productDeliveryEnabled: false,
            productCourierDeliveryEnabled: false,
            productDeliveryCarrier: "",
          }
        : {
            productDeliveryEnabled: false,
            productCourierDeliveryEnabled: true,
            productDeliveryCarrier: PRODUCT_DELIVERY_CARRIER_GITORG,
          },
    );
  };

  const chooseCarrier = (carrier: string) => {
    if (disabled) {
      return;
    }
    if (
      carrier === PRODUCT_DELIVERY_CARRIER_SELLER &&
      !PRODUCT_DELIVERY_FULFILLMENT_ENABLED
    ) {
      return;
    }
    emit({
      productDeliveryCarrier: carrier,
      ...buildLegacyDeliveryFlags(carrier),
    });
  };

  const mapPickerEnabled = typeof onPickupLocationsChange === "function";

  return (
    <View style={styles.wrap}>
      {showAddressPicker ? (
        <View style={styles.savedBlock}>
          <SavedAddressPicker
            addresses={pickerAddresses}
            multiSelect
            selectedIds={selectedPointIds}
            onToggle={togglePickupPoint}
            selectedId=""
            onSelect={() => {}}
            disabled={disabled}
            sectionLabel={PRODUCT_PICKUP_UI.SHIPPING_FROM_LABEL}
            sectionHint={`${
              shipsToBuyer
                ? shippingFromHint
                : PRODUCT_PICKUP_UI.SHIPPING_FROM_HINT_SELLER
            }${pickupEnabled ? ` ${PRODUCT_PICKUP_UI.SHIPPING_FROM_HINT_PICKUP}` : ""}`}
            otherLabel={PRODUCT_PICKUP_UI.SAVED_ADDRESS_OTHER}
            otherSelected={false}
            onOtherPress={openCustomMap}
            isOptionDisabled={(id) =>
              unresolvedIds.includes(id) || (resolvingId != null && resolvingId !== id)
            }
            optionHint={(id) => {
              if (resolvingId === id) {
                return PRODUCT_PICKUP_UI.LOCATION_RESOLVING;
              }
              if (unresolvedIds.includes(id)) {
                return PRODUCT_PICKUP_UI.LOCATION_NEEDS_COORDS;
              }
              return null;
            }}
          />
        </View>
      ) : null}

      {mapPickerEnabled && !showAddressPicker ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled }}
          disabled={disabled}
          onPress={openCustomMap}
          style={[
            styles.addPointButton,
            {
              backgroundColor: addPointBg,
              opacity: disabled ? 0.5 : 1,
            },
          ]}
        >
          <Text style={[styles.addPointText, { color: addPointText }]}>
            {PRODUCT_PICKUP_UI.ADD_LOCATION}
          </Text>
        </Pressable>
      ) : null}

      {mapPickerEnabled ? (
        <View
          style={CUSTOM_MAP_HOST_STYLE}
          pointerEvents="box-none"
          collapsable={false}
        >
          <AddressSuggestInput
            ref={addressInputRef}
            value={toAddressValue(address, lat, lon, selectedFromSuggest)}
            onChange={(next) => {
              emit({
                productPickupAddress: next.line,
                productPickupLat: next.geo?.lat ?? null,
                productPickupLon: next.geo?.lon ?? null,
                productRegionCode: next.regionCode ?? null,
                productPickupSelectedFromSuggest: next.selectedFromSuggest === true,
              });
              commitCustomAddress(next);
            }}
            disabled={disabled}
            displayOnly={addressLineDisplayOnly}
            lineOpensMap={!addressLineDisplayOnly}
            hideMapOpenButton
            showMap
            maxLength={PRODUCT_PICKUP_ADDRESS_MAX_LENGTH}
          />
        </View>
      ) : null}

      {mapPickerEnabled && pickupLocations.length >= locationsLimit ? (
        <Text style={fieldStyles.hint}>
          {PRODUCT_PICKUP_UI.LOCATIONS_MAX(locationsLimit)}
        </Text>
      ) : null}

      <Text style={[styles.legend, { color: theme.colors.text }]}>
        {PRODUCT_PICKUP_UI.FULFILLMENT_LEGEND}
      </Text>

      <View style={styles.methods}>
        <MethodCheckRow
          label={PRODUCT_PICKUP_UI.FULFILLMENT_PICKUP}
          checked={pickupEnabled}
          disabled={disabled || (pickupEnabled && !shipsToBuyer)}
          onPress={togglePickup}
          theme={theme}
        />
        <MethodCheckRow
          label={PRODUCT_PICKUP_UI.FULFILLMENT_DELIVERY_ANY}
          checked={shipsToBuyer}
          disabled={disabled || (shipsToBuyer && !pickupEnabled)}
          onPress={toggleDeliveryMode}
          theme={theme}
        />
      </View>

      {shipsToBuyer ? (
        <>
          <Text style={[styles.sublegend, { color: theme.colors.textSecondary }]}>
            {PRODUCT_PICKUP_UI.CARRIERS_LEGEND}
          </Text>
          <View style={styles.methods} accessibilityRole="radiogroup">
            {availableCarriers.includes(PRODUCT_DELIVERY_CARRIER_GITORG) ? (
              <MethodCheckRow
                label={PRODUCT_PICKUP_UI.FULFILLMENT_COURIER}
                checked={currentCarrier === PRODUCT_DELIVERY_CARRIER_GITORG}
                disabled={disabled}
                onPress={() => chooseCarrier(PRODUCT_DELIVERY_CARRIER_GITORG)}
                theme={theme}
              />
            ) : null}

            {availableCarriers.includes(PRODUCT_DELIVERY_CARRIER_SELLER) ? (
              <MethodCheckRow
                label={
                  PRODUCT_PICKUP_UI.FULFILLMENT_DELIVERY +
                  (!PRODUCT_DELIVERY_FULFILLMENT_ENABLED
                    ? PRODUCT_PICKUP_UI.SOON_BADGE
                    : "")
                }
                checked={currentCarrier === PRODUCT_DELIVERY_CARRIER_SELLER}
                disabled={!deliverySelectable}
                soon={!PRODUCT_DELIVERY_FULFILLMENT_ENABLED}
                onPress={() => chooseCarrier(PRODUCT_DELIVERY_CARRIER_SELLER)}
                theme={theme}
              />
            ) : null}

            {availableCarriers.includes(PRODUCT_DELIVERY_CARRIER_LOBO) ? (
              <MethodCheckRow
                label={PRODUCT_DELIVERY_CARRIER_LABEL_RU[PRODUCT_DELIVERY_CARRIER_LOBO]}
                checked={currentCarrier === PRODUCT_DELIVERY_CARRIER_LOBO}
                disabled={disabled}
                onPress={() => chooseCarrier(PRODUCT_DELIVERY_CARRIER_LOBO)}
                theme={theme}
              />
            ) : null}

            {cdekControl ? (
              <MethodCheckRow
                label={
                  (SHIPPING_PROVIDER_LABEL_RU[SHIPPING_PROVIDER_CDEK] ?? "СДЭК") +
                  (cdekControl.connected ? "" : PRODUCT_PICKUP_UI.CDEK_NEEDS_KEYS)
                }
                checked={cdekControl.connected && cdekControl.enabled}
                disabled={!cdekControl.connected || disabled || cdekControl.pending}
                onPress={() =>
                  cdekControl.onToggle(!(cdekControl.connected && cdekControl.enabled))
                }
                theme={theme}
              />
            ) : null}

            {SHIPPING_PROVIDERS.filter(
              (providerId) =>
                providerId !== PRODUCT_DELIVERY_CARRIER_LOBO &&
                !(cdekControl && providerId === SHIPPING_PROVIDER_CDEK),
            ).map((providerId) => (
              <MethodCheckRow
                key={providerId}
                label={
                  (SHIPPING_PROVIDER_LABEL_RU[providerId] ?? providerId) +
                  PRODUCT_PICKUP_UI.SOON_BADGE
                }
                checked={false}
                disabled
                soon
                onPress={() => {}}
                theme={theme}
              />
            ))}
          </View>
        </>
      ) : null}

      <Text style={fieldStyles.hint}>{PRODUCT_PICKUP_UI.METHODS_REQUIRED_HINT}</Text>
    </View>
  );
};

function MethodCheckRow({
  label,
  checked,
  disabled,
  soon = false,
  onPress,
  theme,
}: {
  label: string;
  checked: boolean;
  disabled: boolean;
  soon?: boolean;
  onPress: () => void;
  theme: ReturnType<typeof useAppTheme>;
}) {
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.checkRow,
        {
          borderColor: checked
            ? theme.colors.action
            : mixHexColors(theme.colors.border, theme.colors.surface, 0.15),
          backgroundColor: checked
            ? mixHexColors(theme.colors.action, theme.colors.surfaceMuted, 0.1)
            : theme.colors.surfaceMuted,
          opacity: disabled || soon ? 0.72 : 1,
        },
      ]}
    >
      <View
        style={[
          styles.box,
          {
            borderColor: checked ? theme.colors.action : theme.colors.border,
            backgroundColor: checked ? theme.colors.action : "transparent",
          },
        ]}
      >
        {checked ? (
          <Text style={[styles.tick, { color: theme.colors.onContrast }]}>✓</Text>
        ) : null}
      </View>
      <Text
        style={[
          styles.checkLabel,
          {
            color: disabled || soon ? theme.colors.textMuted : theme.colors.text,
          },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    // Паритет web `.product-pickup-location-fields { gap: 0.75rem }`.
    gap: 12,
  },
  savedBlock: {
    gap: 6,
  },
  legend: {
    margin: 0,
    fontSize: 15.2,
    fontWeight: "700",
  },
  // Паритет web `.product-pickup-location-fields__add`: на всю ширину, action.
  addPointButton: {
    alignSelf: "stretch",
    minHeight: 40,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
  },
  addPointText: {
    fontSize: 15,
    fontWeight: "600",
  },
  methods: {
    gap: 8,
  },
  sublegend: {
    marginTop: 4,
    fontSize: 13,
    fontWeight: "700",
  },
  checkRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
  },
  box: {
    width: 18,
    height: 18,
    marginTop: 2,
    borderRadius: 4,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  tick: {
    fontSize: 12,
    fontWeight: "800",
    lineHeight: 14,
  },
  checkLabel: {
    flex: 1,
    fontSize: 15,
    fontWeight: "700",
    lineHeight: 20,
  },
});
