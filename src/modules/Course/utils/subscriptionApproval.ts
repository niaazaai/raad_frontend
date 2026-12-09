export function subscriptionCanBeApproved(detail: Record<string, unknown> | null | undefined): boolean {
  if (!detail) return false;
  const status = String(detail.subscription_status ?? "");
  if (status === "pending") return true;
  if (status === "inactive") {
    const payment = String(detail.payment_status ?? "");
    return payment === "pending" && (detail.approved_by == null || detail.approved_by === "");
  }
  return false;
}

export function subscriptionRowCanBeApproved(row: {
  subscription_status: string | null;
  payment_status?: string | null;
  approved_by?: number | null;
}): boolean {
  const status = String(row.subscription_status ?? "");
  if (status === "pending") return true;
  if (status === "inactive") {
    return String(row.payment_status ?? "") === "pending" && row.approved_by == null;
  }
  return false;
}