import React from "react";

const STYLES = {
  placed: "bg-warning-subtle text-warning-emphasis",
  confirmed: "bg-info-subtle text-info-emphasis",
  processing: "bg-primary-subtle text-primary-emphasis",
  shipped: "bg-primary-subtle text-primary-emphasis",
  delivered: "bg-success-subtle text-success",
  cancelled: "bg-danger-subtle text-danger",
  returned: "bg-secondary-subtle text-secondary",
  // payments
  pending: "bg-warning-subtle text-warning-emphasis",
  paid: "bg-success-subtle text-success",
  failed: "bg-danger-subtle text-danger",
  refunded: "bg-secondary-subtle text-secondary",
};

export const statusLabel = (status = "") => status.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());

export default function OrderStatusBadge({ status, prefix = "" }) {
  return (
    <span className={`badge rounded-pill ${STYLES[status] || "bg-secondary-subtle text-secondary"}`}>
      {prefix}
      {statusLabel(status)}
    </span>
  );
}
