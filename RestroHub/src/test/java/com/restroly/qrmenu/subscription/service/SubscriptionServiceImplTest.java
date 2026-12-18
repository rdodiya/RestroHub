package com.restroly.qrmenu.subscription.service;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.when;

import com.restroly.qrmenu.exception.ResourceNotFoundException;
import com.restroly.qrmenu.subscription.repository.RestaurantSubscriptionRepository;
import com.restroly.qrmenu.subscription.service.impl.SubscriptionServiceImpl;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class SubscriptionServiceImplTest {

  @Mock private RestaurantSubscriptionRepository restaurantSubscriptionRepository;
  @InjectMocks private SubscriptionServiceImpl service;

  /** A restaurant with no active plan must give a 404, not an unhandled RuntimeException (500). */
  @Test
  void getRestaurantSubscription_noActivePlan_throwsNotFound() {
    when(restaurantSubscriptionRepository.findActiveSubscriptionByRestaurantId(3L))
        .thenReturn(Optional.empty());

    assertThrows(ResourceNotFoundException.class, () -> service.getRestaurantSubscription(3L));
  }
}
