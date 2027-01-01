package com.restroly.qrmenu.admin.dashboard.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.restroly.qrmenu.order.repository.OrderItemRepository;
import com.restroly.qrmenu.order.repository.OrderRepository;
import java.util.List;
import org.junit.jupiter.api.Test;

class DashboardServiceImplTest {

  @Test
  void trendRangeIsCappedSoOneRequestCannotExhaustMemory() {
    OrderRepository orders = mock(OrderRepository.class);
    when(orders.findOrdersByBranchAndDateRange(eq(10L), any(), any())).thenReturn(List.of());
    DashboardServiceImpl service =
        new DashboardServiceImpl(orders, mock(OrderItemRepository.class));

    assertEquals(
        DashboardServiceImpl.MAX_DAYS, service.getTrends(10L, Integer.MAX_VALUE, false).size());
    assertEquals(1, service.getTrends(10L, -5, false).size());
    assertEquals(7, service.getTrends(10L, 7, false).size());
  }
}
