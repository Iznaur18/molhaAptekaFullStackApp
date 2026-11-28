import Constants from "expo-constants";

/**
 * Expo Go (store client).
 * Если среда неясна — считаем Go: нативные-only модули безопаснее stub'ить.
 */
export const isExpoGoRuntime = (): boolean => {
  if (Constants.executionEnvironment === "storeClient") {
    return true;
  }
  if (Constants.appOwnership === "expo") {
    return true;
  }
  if (
    Constants.executionEnvironment === "bare" ||
    Constants.executionEnvironment === "standalone"
  ) {
    return false;
  }
  return true;
};
