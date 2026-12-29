export const SUPPORT_PATH = "/services/support";
export function supportNavigatorEnabled() {
  return process.env.SUPPORT_NAVIGATOR_ENABLED === "true";
}
export function supportNavigatorVisible() {
  return (
    supportNavigatorEnabled() ||
    (process.env.NODE_ENV !== "production" &&
      process.env.PARIS_PULSE_TEST_MODE === "1")
  );
}
