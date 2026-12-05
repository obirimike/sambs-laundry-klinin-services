export const NOTIFICATIONS_UPDATED_EVENT = "samb:notifications-updated";

export type NotificationCategoryMeta = {
  kind: "message" | "quote" | "completed" | "alert" | "booking" | "default";
  iconBg: string;
  iconColor: string;
  label: string;
};

export function getNotificationCategoryMeta(
  type: string
): NotificationCategoryMeta {
  const normalized = (type || "").toLowerCase();

  if (normalized.includes("message")) {
    return {
      kind: "message",
      iconBg: "bg-sky-100",
      iconColor: "text-sky-700",
      label: "Message",
    };
  }

  if (normalized.includes("quote")) {
    return {
      kind: "quote",
      iconBg: "bg-indigo-100",
      iconColor: "text-indigo-700",
      label: "Quote",
    };
  }

  if (normalized.includes("complete")) {
    return {
      kind: "completed",
      iconBg: "bg-emerald-100",
      iconColor: "text-emerald-700",
      label: "Completed",
    };
  }

  if (
    normalized.includes("cancel") ||
    normalized.includes("alert") ||
    normalized.includes("warn")
  ) {
    return {
      kind: "alert",
      iconBg: "bg-rose-100",
      iconColor: "text-rose-700",
      label: "Alert",
    };
  }

  if (normalized.includes("booking")) {
    return {
      kind: "booking",
      iconBg: "bg-blue-100",
      iconColor: "text-blue-700",
      label: "Booking",
    };
  }

  return {
    kind: "default",
    iconBg: "bg-slate-100",
    iconColor: "text-slate-700",
    label: "Update",
  };
}

export function formatNotificationTimeAgo(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString("en-GH", {
    day: "numeric",
    month: "short",
    timeZone: "Africa/Accra",
  });
}
