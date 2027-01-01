package com.restroly.qrmenu.common.enums;

import java.util.Set;

public enum OrderStatus {
  PENDING("Pending"),
  CONFIRMED("Confirmed"),
  PREPARING("Preparing"),
  READY("Ready"),
  SERVED("Served"),
  COMPLETED("Completed"),
  BILLED("Billed"),
  CANCELLED("Cancelled");

  private final String displayName;

  OrderStatus(String displayName) {
    this.displayName = displayName;
  }

  public String getDisplayName() {
    return displayName;
  }

  /**
   * Allowed order lifecycle moves, matching the admin order card, the KDS and "mark all ready".
   * Cancelling is allowed until the order is billed or served; COMPLETED and CANCELLED are final.
   * Re-sending the current status (double click) is allowed.
   */
  public boolean canTransitionTo(OrderStatus next) {
    if (next == null) {
      return false;
    }
    if (next == this) {
      return true;
    }
    Set<OrderStatus> allowed =
        switch (this) {
          case PENDING -> Set.of(CONFIRMED, PREPARING, READY, CANCELLED);
          case CONFIRMED -> Set.of(PREPARING, READY, CANCELLED);
          case PREPARING -> Set.of(READY, CANCELLED);
          case READY -> Set.of(SERVED, BILLED, CANCELLED);
          case SERVED -> Set.of(BILLED, COMPLETED);
          case BILLED -> Set.of(COMPLETED);
          case COMPLETED, CANCELLED -> Set.of();
        };
    return allowed.contains(next);
  }
}
