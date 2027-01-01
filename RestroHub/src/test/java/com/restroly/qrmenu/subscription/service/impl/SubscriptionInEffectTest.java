package com.restroly.qrmenu.subscription.service.impl;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.restroly.qrmenu.subscription.entity.RestaurantSubscription;
import java.time.LocalDateTime;
import org.junit.jupiter.api.Test;

class SubscriptionInEffectTest {

  private static RestaurantSubscription sub(LocalDateTime end, Boolean autoRenew) {
    return RestaurantSubscription.builder().endDate(end).isAutoRenew(autoRenew).build();
  }

  @Test
  void lapsedNonRenewingSubscriptionNoLongerGrantsThePlan() {
    assertFalse(SubscriptionServiceImpl.isInEffect(sub(LocalDateTime.now().minusDays(1), false)));
  }

  @Test
  void currentOrAutoRenewingOrOpenEndedSubscriptionIsInEffect() {
    assertTrue(SubscriptionServiceImpl.isInEffect(sub(LocalDateTime.now().plusDays(1), false)));
    assertTrue(SubscriptionServiceImpl.isInEffect(sub(LocalDateTime.now().minusDays(1), true)));
    assertTrue(SubscriptionServiceImpl.isInEffect(sub(null, false)));
  }
}
