export const TIERS = {
  HOBBY: "HOBBY",
  DEVELOPER: "DEVELOPER",
  BUSINESS: "BUSINESS",
} as const;

export type Tier = (typeof TIERS)[keyof typeof TIERS];
