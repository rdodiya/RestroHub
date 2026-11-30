package com.restroly.qrmenu.whatsapp.controller;

import com.restroly.qrmenu.order.dto.OrderResponse;
import com.restroly.qrmenu.order.service.OrderService;
import com.restroly.qrmenu.whatsapp.dto.WhatsappBroadcastRequest;
import com.restroly.qrmenu.whatsapp.dto.WhatsappBroadcastResponse;
import com.restroly.qrmenu.whatsapp.dto.WhatsappStatusResponse;
import com.restroly.qrmenu.whatsapp.dto.WhatsappTestRequest;
import com.restroly.qrmenu.whatsapp.service.WhatsappService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import static com.restroly.qrmenu.common.util.ApiConstants.SECURE_API_VERSION;

@RestController
@RequestMapping(SECURE_API_VERSION + "/whatsapp")
@CrossOrigin(origins = "*")
@RequiredArgsConstructor
@Slf4j
public class WhatsappController {

    private final WhatsappService whatsappService;
    private final OrderService orderService;

    @Value("${whatsapp.api.url:https://graph.facebook.com/v22.0/}")
    private String apiUrl;

    @Value("${whatsapp.api.phone-number-id:your-phone-number-id}")
    private String phoneNumberId;

    @Value("${whatsapp.api.token:your-permanent-access-token}")
    private String accessToken;

    @GetMapping("/status")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'RESTAURANT_OWNER')")
    public ResponseEntity<WhatsappStatusResponse> getStatus() {
        boolean phoneConfigured = phoneNumberId != null
                && !phoneNumberId.isBlank()
                && !"your-phone-number-id".equalsIgnoreCase(phoneNumberId.trim());

        boolean tokenConfigured = accessToken != null
                && !accessToken.isBlank()
                && !"your-permanent-access-token".equalsIgnoreCase(accessToken.trim());

        String maskedPhone = "";
        if (phoneConfigured) {
            String p = phoneNumberId.trim();
            maskedPhone = p.length() > 4 ? p.substring(0, 2) + "****" + p.substring(p.length() - 2) : "****";
        }

        return ResponseEntity.ok(WhatsappStatusResponse.builder()
                .configured(whatsappService.isConfigured())
                .apiUrl(apiUrl)
                .phoneNumberIdConfigured(phoneConfigured)
                .tokenConfigured(tokenConfigured)
                .maskedPhoneNumberId(maskedPhone)
                .build());
    }

    @PostMapping("/test")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'RESTAURANT_OWNER')")
    public ResponseEntity<Map<String, Object>> sendTestMessage(@Valid @RequestBody WhatsappTestRequest request) {
        if (!whatsappService.isConfigured()) {
            return ResponseEntity.badRequest().body(Map.of(
                    "success", false,
                    "message", "WhatsApp integration is not fully configured (missing phone-number-id or token)."
            ));
        }

        boolean sent;
        if (request.getTemplateName() != null && !request.getTemplateName().isBlank()) {
            sent = whatsappService.sendTemplateMessage(request.getPhone(), request.getTemplateName().trim(), null);
        } else {
            String text = (request.getMessage() != null && !request.getMessage().isBlank())
                    ? request.getMessage()
                    : "Test notification from RestroHub WhatsApp Integration!";
            sent = whatsappService.sendTextMessage(request.getPhone(), text);
        }

        if (sent) {
            return ResponseEntity.ok(Map.of(
                    "success", true,
                    "message", "Test message dispatched successfully to " + whatsappService.formatPhoneNumber(request.getPhone())
            ));
        } else {
            return ResponseEntity.badRequest().body(Map.of(
                    "success", false,
                    "message", "Failed to dispatch WhatsApp message. Check server logs for Meta API response details."
            ));
        }
    }

    @PostMapping("/broadcast")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'RESTAURANT_OWNER')")
    public ResponseEntity<WhatsappBroadcastResponse> sendBroadcast(@Valid @RequestBody WhatsappBroadcastRequest request) {
        if (!whatsappService.isConfigured()) {
            return ResponseEntity.ok(WhatsappBroadcastResponse.builder()
                    .success(false)
                    .totalRecipients(0)
                    .sentCount(0)
                    .message("WhatsApp integration is not fully configured. Broadcast skipped.")
                    .build());
        }

        Set<String> recipientPhones = new HashSet<>();

        if ("custom".equalsIgnoreCase(request.getTargetAudience()) && request.getCustomPhone() != null && !request.getCustomPhone().isBlank()) {
            recipientPhones.add(request.getCustomPhone().trim());
        } else if (request.getBranchId() != null) {
            try {
                List<OrderResponse> activeOrders = orderService.getActiveOrdersByBranch(request.getBranchId());
                if (activeOrders != null) {
                    for (OrderResponse order : activeOrders) {
                        if (order.getCustomerPhone() != null && !order.getCustomerPhone().isBlank()) {
                            recipientPhones.add(order.getCustomerPhone().trim());
                        }
                    }
                }
            } catch (Exception e) {
                log.warn("Could not retrieve active orders for branch {}: {}", request.getBranchId(), e.getMessage());
            }
        }

        int sent = 0;
        for (String phone : recipientPhones) {
            boolean success = whatsappService.sendTextMessage(phone, request.getMessage());
            if (success) {
                sent++;
            }
        }

        return ResponseEntity.ok(WhatsappBroadcastResponse.builder()
                .success(true)
                .totalRecipients(recipientPhones.size())
                .sentCount(sent)
                .message("Broadcast sent to " + sent + " of " + recipientPhones.size() + " customer(s).")
                .build());
    }
}
