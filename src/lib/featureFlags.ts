/**
 * Central feature flags for Accel DigitalDisplays.
 *
 * Set DESIGN_SERVICES_ENABLED to true to re-enable the design-services
 * contracting marketplace, designer portal, and related admin controls.
 */
export const FEATURE_FLAGS = {
  DESIGN_SERVICES_ENABLED: false,
} as const;

export const DESIGN_SERVICES_ENABLED = FEATURE_FLAGS.DESIGN_SERVICES_ENABLED;
