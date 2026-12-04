

export type LaundryDetails = {
  laundryServiceType?: "wash_and_fold" | "wash_and_iron" | "ironing_only" | "dry_cleaning" | "other";
  quantityEstimated?: "1_to_2_bags" | "3_to_5_bags" | "large_bulk" | "baskets" | "not_sure";
  itemTypes?: string[];
  fabricOrStainNotes?: string;
  collectionPreference?: "pickup_and_delivery" | "drop_off_at_hub";
};

export type CleaningPackageKind = "space" | "carpet" | "upholstery" | "event";

export function getCleaningPackageKind(
  slug?: string,
  name?: string
): CleaningPackageKind {
  const text = `${slug || ""} ${name || ""}`.toLowerCase();
  if (text.includes("carpet") || text.includes("rug")) return "carpet";
  if (
    text.includes("upholstery") ||
    text.includes("sofa") ||
    text.includes("couch") ||
    text.includes("mattress")
  ) {
    return "upholstery";
  }
  if (text.includes("event")) return "event";
  return "space";
}

export type CleaningDetails = {
  cleaningType?:
    | "standard"
    | "deep_clean"
    | "move_in_out"
    | "post_construction"
    | "office_commercial"
    | "carpet"
    | "upholstery"
    | "pre_event"
    | "post_event"
    | "disinfection";
  frequency?: "one_time" | "weekly" | "bi_weekly" | "monthly";
  propertyType?: string;
  numberOfRooms?: number;
  estimatedSize?: string;
  focusAreas?: string[];
  // Carpet-specific
  carpetScope?: string;
  // Upholstery-specific
  upholsteryItems?: string[];
  upholsteryCount?: string;
  // Event-specific
  venueType?: string;
  guestCapacity?: string;
  // Shared optional care / prep notes for carpet, upholstery, or events
  cleaningNotes?: string;
};

export type DomesticSupportDetails = {
  supportType?: "general_housekeeping" | "meal_prep_cooking" | "elderly_assistance" | "childcare_support" | "compound_care";
  frequency?: "one_off" | "daily" | "weekly_recurring" | "live_in";
  schedulePreference?: "morning" | "afternoon" | "full_day" | "flexible";
  estimatedHours?: number;
  specificRequirements?: string;
};

export type PestControlDetails = {
  pestType?: string[];
  infestationLevel?: "early_preventive" | "moderate" | "severe_urgent";
  treatmentArea?: "indoor_only" | "outdoor_only" | "indoor_and_outdoor";
  propertyType?: string;
  estimatedSize?: string;
  hasPetsOrChildren?: boolean;
  previousTreatment?: "never" | "within_6_months" | "over_6_months_ago";
};

export type ServiceDetails =
  | { category: "LAUNDRY"; data: LaundryDetails }
  | { category: "CLEANING"; data: CleaningDetails }
  | { category: "DOMESTIC_SUPPORT"; data: DomesticSupportDetails }
  | { category: "PEST_CONTROL"; data: PestControlDetails };

export type BookingSubmissionPayload = {
  serviceId: string;
  preferredDate: string;
  preferredEndDate?: string;
  preferredTime: string;
  address: string;
  propertyType?: string;
  numberOfRooms?: number;
  estimatedSize?: string;
  specialInstructions?: string;
  serviceDetails?: Record<string, unknown>;
};
