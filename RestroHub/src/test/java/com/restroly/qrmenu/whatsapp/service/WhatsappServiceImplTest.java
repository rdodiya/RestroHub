package com.restroly.qrmenu.whatsapp.service;

import com.restroly.qrmenu.whatsapp.service.impl.WhatsappServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestTemplate;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class WhatsappServiceImplTest {

    @Mock
    private RestTemplate restTemplate;

    private WhatsappServiceImpl whatsappService;

    @BeforeEach
    void setUp() {
        whatsappService = new WhatsappServiceImpl(
                restTemplate,
                "https://graph.facebook.com/v22.0/",
                "1234567890",
                "valid-test-access-token"
        );
    }

    @Test
    @DisplayName("formatPhoneNumber formats Indian 10-digit numbers with 91 country code")
    void formatPhoneNumber_IndianTenDigits() {
        assertEquals("919876543210", whatsappService.formatPhoneNumber("9876543210"));
        assertEquals("919876543210", whatsappService.formatPhoneNumber("+91 98765 43210"));
        assertEquals("919876543210", whatsappService.formatPhoneNumber("09876543210"));
        assertEquals("919876543210", whatsappService.formatPhoneNumber("919876543210"));
        assertEquals("", whatsappService.formatPhoneNumber(null));
        assertEquals("", whatsappService.formatPhoneNumber("   "));
    }

    @Test
    @DisplayName("isConfigured returns false when placeholder or blank")
    void isConfigured_Placeholders() {
        WhatsappServiceImpl unconfigured1 = new WhatsappServiceImpl(
                restTemplate,
                "https://graph.facebook.com/v22.0/",
                "your-phone-number-id",
                "valid-token"
        );
        assertFalse(unconfigured1.isConfigured());

        WhatsappServiceImpl unconfigured2 = new WhatsappServiceImpl(
                restTemplate,
                "https://graph.facebook.com/v22.0/",
                "1234567890",
                "your-permanent-access-token"
        );
        assertFalse(unconfigured2.isConfigured());

        WhatsappServiceImpl unconfigured3 = new WhatsappServiceImpl(
                restTemplate,
                "https://graph.facebook.com/v22.0/",
                "",
                ""
        );
        assertFalse(unconfigured3.isConfigured());

        assertTrue(whatsappService.isConfigured());
    }

    @Test
    @DisplayName("sendTemplateMessage succeeds when API responds 200 OK")
    void sendTemplateMessage_Success() {
        when(restTemplate.postForEntity(eq("https://graph.facebook.com/v22.0/1234567890/messages"), any(HttpEntity.class), eq(String.class)))
                .thenReturn(new ResponseEntity<>("{\"messages\":[{\"id\":\"wamid.123\"}]}", HttpStatus.OK));

        boolean result = whatsappService.sendTemplateMessage(
                "9876543210",
                "hello_world",
                List.of()
        );

        assertTrue(result);
        verify(restTemplate, times(1)).postForEntity(anyString(), any(HttpEntity.class), eq(String.class));
    }

    @Test
    @DisplayName("sendTemplateMessage returns false when unconfigured without calling API")
    void sendTemplateMessage_Unconfigured() {
        WhatsappServiceImpl unconfigured = new WhatsappServiceImpl(
                restTemplate,
                "https://graph.facebook.com/v22.0/",
                "your-phone-number-id",
                "your-permanent-access-token"
        );

        boolean result = unconfigured.sendTemplateMessage("9876543210", "hello_world", List.of());
        assertFalse(result);
        verifyNoInteractions(restTemplate);
    }

    @Test
    @DisplayName("sendTemplateMessage fails fast on 400 Bad Request error from Meta")
    void sendTemplateMessage_BadRequest() {
        when(restTemplate.postForEntity(anyString(), any(HttpEntity.class), eq(String.class)))
                .thenThrow(new HttpClientErrorException(HttpStatus.BAD_REQUEST, "Bad Request"));

        boolean result = whatsappService.sendTemplateMessage(
                "9876543210",
                "custom_template",
                List.of(Map.of("type", "text", "text", "Customer"))
        );

        assertFalse(result);
        // Should fail fast on 400 client error without retrying
        verify(restTemplate, times(1)).postForEntity(anyString(), any(HttpEntity.class), eq(String.class));
    }

    @Test
    @DisplayName("sendTextMessage posts text payload and succeeds")
    void sendTextMessage_Success() {
        when(restTemplate.postForEntity(anyString(), any(HttpEntity.class), eq(String.class)))
                .thenReturn(new ResponseEntity<>("{\"messages\":[{\"id\":\"wamid.456\"}]}", HttpStatus.OK));

        boolean result = whatsappService.sendTextMessage("9876543210", "Order ready!");

        assertTrue(result);
        verify(restTemplate, times(1)).postForEntity(anyString(), any(HttpEntity.class), eq(String.class));
    }
}
