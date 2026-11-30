package com.restroly.qrmenu.whatsapp.service;

import com.restroly.qrmenu.order.dto.OrderResponse;
import com.restroly.qrmenu.common.enums.OrderStatus;
import com.restroly.qrmenu.whatsapp.service.impl.WhatsappOrderNotificationServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.client.RestTemplate;

import java.math.BigDecimal;
import java.time.Duration;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class WhatsappOrderNotificationServiceImplTest {

    @Mock
    private RestTemplate restTemplate;

    @Mock
    private RestTemplateBuilder restTemplateBuilder;

    private WhatsappOrderNotificationServiceImpl notificationService;

    @BeforeEach
    void setUp() {
        when(restTemplateBuilder.setConnectTimeout(any(Duration.class))).thenReturn(restTemplateBuilder);
        when(restTemplateBuilder.setReadTimeout(any(Duration.class))).thenReturn(restTemplateBuilder);
        when(restTemplateBuilder.build()).thenReturn(restTemplate);

        notificationService = new WhatsappOrderNotificationServiceImpl(restTemplateBuilder);
        ReflectionTestUtils.setField(notificationService, "apiUrl", "https://graph.facebook.com/v22.0/");
        ReflectionTestUtils.setField(notificationService, "phoneNumberId", "1234567890");
        ReflectionTestUtils.setField(notificationService, "accessToken", "valid-access-token");
        ReflectionTestUtils.setField(notificationService, "orderConfirmation", "order_confirmation");
        ReflectionTestUtils.setField(notificationService, "orderUpdateStatus", "order_status");
    }

    @Test
    @DisplayName("sendOrderConfirmation formats and sends notification with order parameters")
    void sendOrderConfirmation_Success() {
        when(restTemplate.postForEntity(anyString(), any(HttpEntity.class), eq(String.class)))
                .thenReturn(new ResponseEntity<>("{\"messages\":[{\"id\":\"wamid.123\"}]}", HttpStatus.OK));

        OrderResponse order = OrderResponse.builder()
                .orderId(101L)
                .customerName("Rahul")
                .customerPhone("9876543210")
                .branchName("Main Branch")
                .tableNumber(5)
                .totalAmount(new BigDecimal("450.00"))
                .paymentLink("http://pay.link")
                .build();

        notificationService.sendOrderConfirmation(order);

        verify(restTemplate, times(1)).postForEntity(anyString(), any(HttpEntity.class), eq(String.class));
    }

    @Test
    @DisplayName("sendOrderConfirmation handles null phone safely without calling API")
    void sendOrderConfirmation_NullPhone() {
        OrderResponse order = OrderResponse.builder()
                .orderId(101L)
                .customerPhone(null)
                .build();

        notificationService.sendOrderConfirmation(order);

        verifyNoInteractions(restTemplate);
    }

    @Test
    @DisplayName("sendOrderStatusUpdate sends status notification")
    void sendOrderStatusUpdate_Success() {
        when(restTemplate.postForEntity(anyString(), any(HttpEntity.class), eq(String.class)))
                .thenReturn(new ResponseEntity<>("{\"messages\":[{\"id\":\"wamid.789\"}]}", HttpStatus.OK));

        OrderResponse order = OrderResponse.builder()
                .orderId(102L)
                .customerName("Anita")
                .customerPhone("9876543210")
                .status(OrderStatus.READY)
                .build();

        notificationService.sendOrderStatusUpdate(order);

        verify(restTemplate, times(1)).postForEntity(anyString(), any(HttpEntity.class), eq(String.class));
    }
}
