import { Platform } from "react-native";

import {
  assertPlatformFeatureEnabled,
  resolvePlatformFeatureAccess,
  type PlatformFeatureAccess,
} from "./platformFeatureAccess";

export const getMobilePlatformFeatureAccess = (): PlatformFeatureAccess =>
  resolvePlatformFeatureAccess(Platform.OS);

export const assertMobilePlatformFeature = (
  enabled: boolean,
  message: string,
): void => {
  assertPlatformFeatureEnabled(enabled, message);
};
