package com.restroly.qrmenu.whatsapp.controller;

import com.restroly.qrmenu.order.dto.OrderResponse;
import com.restroly.qrmenu.order.service.OrderService;
import com.restroly.qrmenu.whatsapp.dto.WhatsappBroadcastRequest;
import com.restroly.qrmenu.whatsapp.dto.WhatsappBroadcastResponse;
import com.restroly.qrmenu.whatsapp.dto.WhatsappStatusResponse;
import com.restroly.qrmenu.whatsapp.dto.WhatsappTestRequest;
import com.restroly.qrmenu.whatsapp.service.WhatsappService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class WhatsappControllerTest {

    @Mock
    private WhatsappService whatsappService;

    @Mock
    private OrderService orderService;

    @InjectMocks
    private WhatsappController whatsappController;

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(whatsappController, "apiUrl", "https://graph.facebook.com/v22.0/");
        ReflectionTestUtils.setField(whatsappController, "phoneNumberId", "1234567890");
        ReflectionTestUtils.setField(whatsappController, "accessToken", "valid-access-token");
    }

    @Test
    @DisplayName("getStatus returns configured status")
    void getStatus_Configured() {
        when(whatsappService.isConfigured()).thenReturn(true);

        ResponseEntity<WhatsappStatusResponse> response = whatsappController.getStatus();

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertNotNull(response.getBody());
        assertTrue(response.getBody().isConfigured());
        assertTrue(response.getBody().isPhoneNumberIdConfigured());
        assertTrue(response.getBody().isTokenConfigured());
    }

    @Test
    @DisplayName("sendTestMessage dispatches test text when configured")
    void sendTestMessage_Success() {
        when(whatsappService.isConfigured()).thenReturn(true);
        when(whatsappService.sendTextMessage(anyString(), anyString())).thenReturn(true);
        when(whatsappService.formatPhoneNumber(anyString())).thenReturn("919876543210");

        WhatsappTestRequest request = WhatsappTestRequest.builder()
                .phone("9876543210")
                .message("Hello test")
                .build();

        ResponseEntity<Map<String, Object>> response = whatsappController.sendTestMessage(request);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertNotNull(response.getBody());
        assertTrue((Boolean) response.getBody().get("success"));
        verify(whatsappService).sendTextMessage("9876543210", "Hello test");
    }

    @Test
    @DisplayName("sendBroadcast sends to active branch customers")
    void sendBroadcast_ActiveCustomers() {
        when(whatsappService.isConfigured()).thenReturn(true);
        when(orderService.getActiveOrdersByBranch(1L)).thenReturn(List.of(
                OrderResponse.builder().customerPhone("9876543210").build(),
                OrderResponse.builder().customerPhone("9876543211").build()
        ));
        when(whatsappService.sendTextMessage(anyString(), anyString())).thenReturn(true);

        WhatsappBroadcastRequest request = WhatsappBroadcastRequest.builder()
                .branchId(1L)
                .message("Flash offer today!")
                .targetAudience("active")
                .build();

        ResponseEntity<WhatsappBroadcastResponse> response = whatsappController.sendBroadcast(request);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertNotNull(response.getBody());
        assertTrue(response.getBody().isSuccess());
        assertEquals(2, response.getBody().getTotalRecipients());
        assertEquals(2, response.getBody().getSentCount());
        verify(whatsappService, times(2)).sendTextMessage(anyString(), eq("Flash offer today!"));
    }
}
