/**
 * Динамическая надстройка над `app.json` (Expo SDK 54): статический конфиг
 * приходит сюда параметром `config`, мы дополняем его тем, что зависит от
 * профиля сборки.
 *
 * Зачем: cleartext, `NSAllowsLocalNetworking` и dev-launcher нужны только когда
 * API отдаётся по http (LAN-бэкенд в development/preview). В релизе API —
 * https://gitorg.ru. `android.usesCleartextTraffic` в SDK 54 в схеме app.json
 * нет — флаг задаём через `expo-build-properties`.
 */

const PRODUCTION_BUILD_PROFILE = "production";

/** @param {string} value */
const isPlainHttpUrl = (value) => value.toLowerCase().startsWith("http://");

/**
 * Cleartext разрешаем только вне production-профиля и только когда API
 * действительно на http (или ещё не задан — локальный `expo start`).
 *
 * @returns {boolean}
 */
const resolveAllowCleartextTraffic = () => {
  if (process.env.EAS_BUILD_PROFILE === PRODUCTION_BUILD_PROFILE) {
    return false;
  }
  const apiUrl = (process.env.EXPO_PUBLIC_API_URL ?? "").trim();
  return apiUrl === "" || isPlainHttpUrl(apiUrl);
};

/** Dev-client plugin: EAS development* или EXPO_DEV_CLIENT=1 (не для Expo Go). */
const resolveIncludeDevClientPlugin = () => {
  if (process.env.EXPO_DEV_CLIENT === "1") {
    return true;
  }
  const profile = String(process.env.EAS_BUILD_PROFILE ?? "");
  return profile === "development" || profile.startsWith("development-");
};

/**
 * @param {import('expo/config').ExpoConfig['plugins']} plugins
 * @param {boolean} includeDevClient
 * @param {boolean} allowCleartextTraffic
 * @returns {import('expo/config').ExpoConfig['plugins']}
 */
const resolvePlugins = (plugins, includeDevClient, allowCleartextTraffic) => {
  const next = [...(plugins ?? [])];
  if (includeDevClient) {
    next.unshift("expo-dev-client");
  }
  if (allowCleartextTraffic) {
    next.push(["expo-build-properties", { android: { usesCleartextTraffic: true } }]);
  }
  return next;
};

/**
 * @param {{ config: import('expo/config').ExpoConfig }} params
 * @returns {import('expo/config').ExpoConfig}
 */
module.exports = ({ config }) => {
  const allowCleartextTraffic = resolveAllowCleartextTraffic();
  const includeDevClient = resolveIncludeDevClientPlugin();

  if (!allowCleartextTraffic && !includeDevClient) {
    return config;
  }

  return {
    ...config,
    plugins: resolvePlugins(config.plugins, includeDevClient, allowCleartextTraffic),
    ios: allowCleartextTraffic
      ? {
          ...config.ios,
          infoPlist: {
            ...config.ios?.infoPlist,
            NSAppTransportSecurity: {
              ...config.ios?.infoPlist?.NSAppTransportSecurity,
              NSAllowsLocalNetworking: true,
            },
          },
        }
      : config.ios,
  };
};
