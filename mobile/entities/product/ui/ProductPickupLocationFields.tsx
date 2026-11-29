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
import {
  AddressSuggestInput,
  type AddressSuggestInputHandle,
} from "@/entities/address/ui/AddressSuggestInput";
import {
  SavedAddressPicker,
  type SavedAddressPickerItem,
} from "@/entities/address/ui/SavedAddressPicker";
import {
  canAddPickupLocationAddress,
  canUseSavedAddressAsPickupLocation,
  manualPickupLocations,
  normalizePickupLocations,
  pickupLocationsFromSelectedAddresses,
  pickupLocationsLimit,
  setDefaultPickupLocation,
  type ProductPickupLocationValue as PickupPointValue,
} from "@/entities/product/lib/productPickupLocationsFromSavedAddresses";
import { resolvePickupGeoForSavedAddress } from "@/entities/product/lib/resolvePickupGeoForSavedAddress";
import { useShippingCarriersQuery } from "@/entities/shipping/model/useShippingCarriersQuery";
import { PRODUCT_PICKUP_UI } from "@/shared/config";
import { useAppTheme, useAppThemeSettings } from "@/shared/theme/AppThemeProvider";
import { useFormFieldStyles } from "@/shared/theme/formChromeStyles";

/** Тёмная тема: action = серебро, на кнопке «Добавить точку» — фиолет как статус доставки. */
const DARK_ADD_POINT_BG = "#7c3aed";
const DARK_ADD_POINT_TEXT = "#ffffff";

import type { RuDeliveryAddressValue } from "@/entities/address/model/types";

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
  const currentCarrier = resolveProductDeliveryCarrier({
    productDeliveryCarrier,
    productDeliveryEnabled: deliveryEnabled,
    productCourierDeliveryEnabled: courierDeliveryEnabled,
  });

  /** Склад без самовывоза отгружает с одной точки — как в вебе. */
  const locationsLimit = pickupLocationsLimit(pickupEnabled || courierDeliveryEnabled);

  const showSavedAddresses =
    typeof onPickupLocationsChange === "function" && bookAddresses.length > 0;
  const selectedPointIds = pickupLocations.map((item) => item.id);
  const defaultPointId = pickupLocations.find((item) => item.isDefault)?.id ?? null;

  /** Точки, добавленные вручную — их нельзя терять при клике по книге. */
  const manualPoints = manualPickupLocations(pickupLocations, bookAddresses);

  const commitPoints = (nextPoints: PickupPointValue[]) => {
    onPickupLocationsChange?.(
      normalizePickupLocations(nextPoints, defaultPointId, locationsLimit),
    );
  };

  const commitToggle = (id: string, addresses: SavedAddressPickerItem[]) => {
    const nextIds = selectedPointIds.includes(id)
      ? selectedPointIds.filter((item) => item !== id)
      : // При лимите в одну точку выбор не добавляется, а заменяет прежний:
        // иначе normalizePickupLocations молча срезал бы только что отмеченное.
        locationsLimit === 1
        ? [id]
        : [...selectedPointIds, id];
    const fromBook = pickupLocationsFromSelectedAddresses(
      addresses,
      nextIds,
      defaultPointId,
    );
    commitPoints([...fromBook, ...manualPoints]);
  };

  const togglePickupPoint = (id: string) => {
    if (disabled || resolvingId != null) {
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

  const canAddTypedAddress =
    !disabled &&
    canAddPickupLocationAddress(pickupLocations, address, lat, lon, locationsLimit);

  /** Набранный в поле адрес становится ещё одной точкой — как «добавить» в вебе. */
  const addTypedAddressAsPoint = () => {
    if (!canAddTypedAddress || lat == null || lon == null) {
      return;
    }
    commitPoints([
      ...pickupLocations,
      {
        id: createUserSavedAddressId(),
        label: "",
        address: address.trim(),
        lat,
        lon,
        isDefault: pickupLocations.length === 0,
      },
    ]);
  };

  /**
   * Основную точку меняем не через `commitPoints`: тот, наоборот, бережёт
   * прежнюю основную и откатил бы выбор.
   */
  const setDefaultPoint = (id: string) => {
    if (disabled) {
      return;
    }
    onPickupLocationsChange?.(setDefaultPickupLocation(pickupLocations, id));
  };

  const removePickupPoint = (id: string) => {
    if (disabled) {
      return;
    }
    commitPoints(pickupLocations.filter((item) => item.id !== id));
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

  return (
    <View style={styles.wrap}>
      {showSavedAddresses ? (
        <View style={styles.savedBlock}>
          <SavedAddressPicker
            addresses={bookAddresses}
            multiSelect
            selectedIds={selectedPointIds}
            onToggle={togglePickupPoint}
            // Радио-часть в этом режиме не используется.
            selectedId=""
            onSelect={() => {}}
            disabled={disabled}
            sectionLabel={PRODUCT_PICKUP_UI.SAVED_ADDRESSES_LABEL}
            isOptionDisabled={(id) =>
              // Блокируем только то, что уже пытались догеокодировать и не
              // смогли: адрес без координат сам по себе — не повод.
              unresolvedIds.includes(id) || (resolvingId != null && resolvingId !== id)
            }
            optionHint={(id) => {
              if (resolvingId === id) {
                return PRODUCT_PICKUP_UI.LOCATION_RESOLVING;
              }
              if (unresolvedIds.includes(id)) {
                return PRODUCT_PICKUP_UI.LOCATION_NEEDS_COORDS;
              }
              return id === defaultPointId ? PRODUCT_PICKUP_UI.LOCATION_DEFAULT : null;
            }}
          />
          <Text style={fieldStyles.hint}>{PRODUCT_PICKUP_UI.PICKUP_MULTI_HINT}</Text>
        </View>
      ) : null}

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
        }}
        disabled={disabled}
        displayOnly={addressLineDisplayOnly}
        // Паритет web: без отдельной кнопки «Указать на карте»; карта — через
        // «Добавить точку на карте» или тап по пустому displayOnly-полю.
        lineOpensMap={!addressLineDisplayOnly}
        hideMapOpenButton
        // gap секции 12 = web 0.75rem; лишний marginBottom у suggest ломал отступ.
        containerStyle={styles.addressField}
        label={
          pickupEnabled
            ? PRODUCT_PICKUP_UI.ADDRESS_LABEL
            : PRODUCT_PICKUP_UI.ADDRESS_LABEL_WAREHOUSE
        }
        maxLength={PRODUCT_PICKUP_ADDRESS_MAX_LENGTH}
      />

      {typeof onPickupLocationsChange === "function" ? (
        <View style={styles.savedBlock}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled }}
            disabled={disabled}
            onPress={() => {
              // Как на вебе: кнопка ведёт на карту, если точки ещё нет;
              // если адрес с координатами уже набран — добавляем точку.
              if (canAddTypedAddress) {
                addTypedAddressAsPoint();
                return;
              }
              addressInputRef.current?.openMap();
            }}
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

          {pickupLocations.length > 0 ? (
            <View style={styles.savedBlock}>
              <Text style={fieldStyles.labelStrong}>
                {PRODUCT_PICKUP_UI.LOCATIONS_LIST_LABEL}
              </Text>
              {pickupLocations.map((point) => (
                <View
                  key={point.id}
                  style={[styles.manualPoint, { borderColor: theme.colors.border }]}
                >
                  <Text style={[styles.manualPointLine, { color: theme.colors.text }]}>
                    {point.address}
                  </Text>
                  <View style={styles.manualPointActions}>
                    {point.isDefault ? (
                      <Text
                        style={[styles.manualPointHint, { color: theme.colors.action }]}
                      >
                        {PRODUCT_PICKUP_UI.LOCATION_DEFAULT}
                      </Text>
                    ) : (
                      <Pressable
                        accessibilityRole="radio"
                        accessibilityState={{ checked: false, disabled }}
                        disabled={disabled}
                        onPress={() => setDefaultPoint(point.id)}
                        style={styles.manualPointAction}
                      >
                        <Text
                          style={[
                            styles.manualPointHint,
                            { color: theme.colors.action },
                          ]}
                        >
                          {PRODUCT_PICKUP_UI.SET_DEFAULT_LOCATION}
                        </Text>
                      </Pressable>
                    )}
                    <Pressable
                      accessibilityRole="button"
                      disabled={disabled}
                      onPress={() => removePickupPoint(point.id)}
                      style={styles.manualPointAction}
                    >
                      <Text
                        style={[styles.manualPointHint, { color: theme.colors.danger }]}
                      >
                        {PRODUCT_PICKUP_UI.REMOVE_LOCATION}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              ))}
              <Text style={fieldStyles.hint}>
                {PRODUCT_PICKUP_UI.DEFAULT_LOCATION_HINT}
              </Text>
            </View>
          ) : null}

          {pickupLocations.length >= locationsLimit ? (
            <Text style={fieldStyles.hint}>
              {PRODUCT_PICKUP_UI.LOCATIONS_MAX(locationsLimit)}
            </Text>
          ) : null}
        </View>
      ) : null}

      <Text style={fieldStyles.labelStrong}>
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
          borderColor: checked ? theme.colors.action : theme.colors.border,
          backgroundColor: theme.colors.surfaceMuted,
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
  addressField: {
    marginBottom: 0,
  },
  savedBlock: {
    gap: 6,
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
  manualPoint: {
    gap: 4,
    padding: 12,
    borderWidth: 1,
    borderRadius: 10,
  },
  manualPointLine: {
    fontSize: 14,
    lineHeight: 19.6,
  },
  manualPointHint: {
    fontSize: 12,
  },
  manualPointActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  manualPointAction: {
    minHeight: 32,
    justifyContent: "center",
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
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  box: {
    width: 20,
    height: 20,
    marginTop: 1,
    borderRadius: 4,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  tick: {
    fontSize: 13,
    fontWeight: "800",
    lineHeight: 16,
  },
  checkLabel: {
    flex: 1,
    fontSize: 15,
    fontWeight: "700",
    lineHeight: 20,
  },
});
