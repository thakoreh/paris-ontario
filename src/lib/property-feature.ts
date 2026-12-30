// Only the explicit deployment flag enables data requests. Preview mode makes
// the UI visible to deterministic browser tests but never opens the real API.
export function propertyIntelligenceEnabled() {
  return process.env.PROPERTY_INTELLIGENCE_ENABLED === "true";
}
export function propertyIntelligenceVisible() {
  return (
    propertyIntelligenceEnabled() ||
    (process.env.NODE_ENV !== "production" &&
      process.env.PARIS_PULSE_TEST_MODE === "1")
  );
}

// Shared with the browser settings clear-data action, even when reports are closed.
export const PROPERTY_STORAGE_KEY = "paris-pulse-property-watch-v1";
