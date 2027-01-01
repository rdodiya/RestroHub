package com.restroly.qrmenu.common.enums;

import static com.restroly.qrmenu.common.enums.OrderStatus.*;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class OrderStatusTest {

  @Test
  void uiAndKdsFlowsAreAllowed() {
    assertTrue(PENDING.canTransitionTo(PREPARING));
    assertTrue(CONFIRMED.canTransitionTo(PREPARING));
    assertTrue(PREPARING.canTransitionTo(READY));
    assertTrue(READY.canTransitionTo(BILLED));
    assertTrue(BILLED.canTransitionTo(COMPLETED));
    assertTrue(PENDING.canTransitionTo(READY)); // mark all ready
    assertTrue(PENDING.canTransitionTo(CANCELLED));
    assertTrue(PREPARING.canTransitionTo(PREPARING)); // double click
  }

  @Test
  void finalAndBilledOrdersCannotBeReopenedOrCancelled() {
    for (OrderStatus s : values()) {
      if (s != CANCELLED) {
        assertFalse(CANCELLED.canTransitionTo(s));
      }
      if (s != COMPLETED) {
        assertFalse(COMPLETED.canTransitionTo(s));
      }
    }
    assertFalse(BILLED.canTransitionTo(CANCELLED));
    assertFalse(READY.canTransitionTo(PENDING));
    assertFalse(PENDING.canTransitionTo(COMPLETED));
    assertFalse(PENDING.canTransitionTo(null));
  }
}
