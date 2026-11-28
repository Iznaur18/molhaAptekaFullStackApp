/**
 * В Expo Go нативный Sentry часто валит старт (версия JS ≠ runtime Go).
 * Всегда stub на native entry; prod/dev-client берёт sentry через
 * initMobileSentry.sentry.native только если явно EXPO_PUBLIC_SENTRY_NATIVE=1.
 */
const useNativeSentry = process.env.EXPO_PUBLIC_SENTRY_NATIVE === "1";

const sentryModule = useNativeSentry
  ? // eslint-disable-next-line @typescript-eslint/no-require-imports
    require("./initMobileSentry.sentry.native")
  : // eslint-disable-next-line @typescript-eslint/no-require-imports
    require("./initMobileSentry.stub");

export const isMobileSentryEnabled = sentryModule.isMobileSentryEnabled;
export const initMobileSentry = sentryModule.initMobileSentry;
export const Sentry = sentryModule.Sentry;
