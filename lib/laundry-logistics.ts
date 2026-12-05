export type LaundryStageValue =
  | "AWAITING_PICKUP"
  | "PICKED_UP"
  | "WASHING_TREATING"
  | "IRONING_PACKAGING"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED";

export type LaundryChecklistItem = {
  id: string;
  name: string;
  quantity: number;
  notes?: string;
  pickedUpVerified: boolean;
  deliveredVerified: boolean;
};

export type LaundryStageHistoryEntry = {
  stage: LaundryStageValue;
  changedAt: string;
  actorName: string;
  note?: string;
};

export type LaundryTrackingData = {
  laundryStage: LaundryStageValue | null;
  laundryBagCount: number | null;
  laundryTagCodes: string | null;
  laundryItems: LaundryChecklistItem[];
  laundryStageHistory: LaundryStageHistoryEntry[];
};

export const LAUNDRY_STAGES: Array<{
  value: LaundryStageValue;
  label: string;
  shortLabel: string;
  description: string;
  tone: string;
}> = [
  {
    value: "AWAITING_PICKUP",
    label: "Awaiting Pickup",
    shortLabel: "Pickup Ready",
    description: "Scheduled for collection or customer drop-off at our hub.",
    tone: "border-slate-200 bg-slate-100 text-slate-700",
  },
  {
    value: "PICKED_UP",
    label: "Picked Up / Tagged",
    shortLabel: "Picked Up",
    description: "Bags and garments collected, tagged, and logged.",
    tone: "border-sky-200 bg-sky-50 text-sky-800",
  },
  {
    value: "WASHING_TREATING",
    label: "Washing & Treating",
    shortLabel: "Washing",
    description: "Garments are undergoing stain pre-treatment and washing.",
    tone: "border-blue-200 bg-blue-50 text-blue-800",
  },
  {
    value: "IRONING_PACKAGING",
    label: "Ironing & Packaging",
    shortLabel: "Ironing",
    description: "Pressed, inspected, folded/hung, and sealed for delivery.",
    tone: "border-indigo-200 bg-indigo-50 text-indigo-800",
  },
  {
    value: "OUT_FOR_DELIVERY",
    label: "Out for Delivery",
    shortLabel: "Out for Delivery",
    description: "Clean garments are en route to your delivery address.",
    tone: "border-amber-200 bg-amber-50 text-amber-800",
  },
  {
    value: "DELIVERED",
    label: "Delivered & Verified",
    shortLabel: "Delivered",
    description: "Returned to customer and drop-off checklist verified.",
    tone: "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
];

const STAGE_INDEX_MAP = new Map<LaundryStageValue, number>(
  LAUNDRY_STAGES.map((stage, index) => [stage.value, index])
);

export function getLaundryStageMeta(stage?: string | null) {
  return (
    LAUNDRY_STAGES.find((s) => s.value === stage) ?? {
      value: "AWAITING_PICKUP" as LaundryStageValue,
      label: "Awaiting Pickup",
      shortLabel: "Pickup Ready",
      description: "Laundry logistics tracking has not started yet.",
      tone: "border-slate-200 bg-slate-100 text-slate-700",
    }
  );
}

export function getLaundryStageIndex(stage?: string | null): number {
  if (!stage) return -1;
  return STAGE_INDEX_MAP.get(stage as LaundryStageValue) ?? -1;
}

export function parseLaundryItems(raw: unknown): LaundryChecklistItem[] {
  if (!Array.isArray(raw)) return [];
  const parsed: LaundryChecklistItem[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const record = item as Record<string, unknown>;
    const name = typeof record.name === "string" ? record.name.trim() : "";
    if (!name) continue;
    const quantity =
      typeof record.quantity === "number" && Number.isFinite(record.quantity)
        ? Math.max(1, Math.round(record.quantity))
        : 1;
    parsed.push({
      id:
        typeof record.id === "string" && record.id.trim()
          ? record.id.trim()
          : `item-${parsed.length + 1}`,
      name,
      quantity,
      notes:
        typeof record.notes === "string" && record.notes.trim()
          ? record.notes.trim()
          : undefined,
      pickedUpVerified: Boolean(record.pickedUpVerified),
      deliveredVerified: Boolean(record.deliveredVerified),
    });
  }
  return parsed;
}

export function parseLaundryStageHistory(
  raw: unknown
): LaundryStageHistoryEntry[] {
  if (!Array.isArray(raw)) return [];
  const parsed: LaundryStageHistoryEntry[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const record = entry as Record<string, unknown>;
    if (
      typeof record.stage === "string" &&
      STAGE_INDEX_MAP.has(record.stage as LaundryStageValue)
    ) {
      parsed.push({
        stage: record.stage as LaundryStageValue,
        changedAt:
          typeof record.changedAt === "string"
            ? record.changedAt
            : new Date().toISOString(),
        actorName:
          typeof record.actorName === "string" ? record.actorName : "SAMB's Team",
        note:
          typeof record.note === "string" && record.note.trim()
            ? record.note.trim()
            : undefined,
      });
    }
  }
  return parsed;
}
