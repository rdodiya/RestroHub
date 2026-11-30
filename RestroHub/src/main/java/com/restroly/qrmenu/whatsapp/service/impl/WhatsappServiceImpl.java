package com.restroly.qrmenu.whatsapp.service.impl;

import com.restroly.qrmenu.whatsapp.service.WhatsappService;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpStatusCodeException;
import org.springframework.web.client.RestTemplate;

import lombok.extern.slf4j.Slf4j;

import java.time.Duration;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@Slf4j
public class WhatsappServiceImpl implements WhatsappService {
    private final RestTemplate restTemplate;

    @Value("${whatsapp.api.url:https://graph.facebook.com/v22.0/}")
    private String apiUrl;

    @Value("${whatsapp.api.phone-number-id:your-phone-number-id}")
    private String phoneNumberId;

    @Value("${whatsapp.api.token:your-permanent-access-token}")
    private String accessToken;

    @Autowired
    public WhatsappServiceImpl(RestTemplateBuilder builder) {
        this.restTemplate = builder
                .setConnectTimeout(Duration.ofMillis(5000))
                .setReadTimeout(Duration.ofMillis(5000))
                .build();
    }

    public WhatsappServiceImpl(RestTemplate restTemplate, String apiUrl, String phoneNumberId, String accessToken) {
        this.restTemplate = restTemplate;
        this.apiUrl = apiUrl;
        this.phoneNumberId = phoneNumberId;
        this.accessToken = accessToken;
    }

    @Override
    public boolean isConfigured() {
        return phoneNumberId != null
                && !phoneNumberId.isBlank()
                && !"your-phone-number-id".equalsIgnoreCase(phoneNumberId.trim())
                && accessToken != null
                && !accessToken.isBlank()
                && !"your-permanent-access-token".equalsIgnoreCase(accessToken.trim());
    }

    @Override
    public String formatPhoneNumber(String phone) {
        if (phone == null || phone.isBlank()) {
            return "";
        }
        String digits = phone.replaceAll("[^0-9]", "");
        if (digits.length() == 10 && (digits.startsWith("6") || digits.startsWith("7") || digits.startsWith("8") || digits.startsWith("9"))) {
            return "91" + digits;
        }
        if (digits.length() == 11 && digits.startsWith("0")) {
            return "91" + digits.substring(1);
        }
        return digits;
    }

    @Override
    public boolean sendTemplateMessage(String toPhoneNumber, String templateName,
            List<Map<String, String>> bodyParameters) {
        if (!isConfigured()) {
            log.warn("WhatsApp integration not configured (missing phone-number-id or token). Message to {} skipped.", toPhoneNumber);
            return false;
        }

        String formattedPhone = formatPhoneNumber(toPhoneNumber);
        if (formattedPhone.isBlank()) {
            log.warn("Invalid recipient phone number: '{}'. Message skipped.", toPhoneNumber);
            return false;
        }

        try {
            String baseUrl = apiUrl.endsWith("/") ? apiUrl : apiUrl + "/";
            String url = baseUrl + phoneNumberId.trim() + "/messages";

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.setBearerAuth(accessToken.trim());

            Map<String, Object> templateMap = new HashMap<>();
            templateMap.put("name", templateName);
            templateMap.put("language", Map.of("code", "en_US"));

            if (bodyParameters != null && !bodyParameters.isEmpty()) {
                templateMap.put("components", List.of(
                        Map.of("type", "body", "parameters", bodyParameters)));
            }

            Map<String, Object> payload = Map.of(
                    "messaging_product", "whatsapp",
                    "recipient_type", "individual",
                    "to", formattedPhone,
                    "type", "template",
                    "template", templateMap);

            HttpEntity<Map<String, Object>> requestEntity = new HttpEntity<>(payload, headers);

            for (int attempt = 1; attempt <= 3; attempt++) {
                try {
                    ResponseEntity<String> response = restTemplate.postForEntity(url, requestEntity, String.class);
                    if (response.getStatusCode().is2xxSuccessful()) {
                        log.info("WhatsApp template '{}' sent successfully to {}", templateName, formattedPhone);
                        return true;
                    }
                } catch (HttpStatusCodeException ex) {
                    log.warn("WhatsApp API error on attempt {}/3 for template '{}' to {}: HTTP {} - {}",
                            attempt, templateName, formattedPhone, ex.getStatusCode(), ex.getResponseBodyAsString());
                    int status = ex.getStatusCode().value();
                    if (status == 400 || status == 401 || status == 403 || status == 404) {
                        return false;
                    }
                } catch (Exception ex) {
                    log.warn("Network error on attempt {}/3 sending WhatsApp template to {}: {}",
                            attempt, formattedPhone, ex.getMessage());
                }
            }
        } catch (Exception e) {
            log.error("Unexpected error constructing WhatsApp template request: {}", e.getMessage(), e);
        }
        return false;
    }

    @Override
    public boolean sendTextMessage(String toPhoneNumber, String messageText) {
        if (!isConfigured()) {
            log.warn("WhatsApp integration not configured. Text message to {} skipped.", toPhoneNumber);
            return false;
        }

        String formattedPhone = formatPhoneNumber(toPhoneNumber);
        if (formattedPhone.isBlank() || messageText == null || messageText.isBlank()) {
            log.warn("Invalid phone number or empty message. Text message skipped.");
            return false;
        }

        try {
            String baseUrl = apiUrl.endsWith("/") ? apiUrl : apiUrl + "/";
            String url = baseUrl + phoneNumberId.trim() + "/messages";

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.setBearerAuth(accessToken.trim());

            Map<String, Object> payload = Map.of(
                    "messaging_product", "whatsapp",
                    "recipient_type", "individual",
                    "to", formattedPhone,
                    "type", "text",
                    "text", Map.of("preview_url", false, "body", messageText));

            HttpEntity<Map<String, Object>> requestEntity = new HttpEntity<>(payload, headers);

            for (int attempt = 1; attempt <= 3; attempt++) {
                try {
                    ResponseEntity<String> response = restTemplate.postForEntity(url, requestEntity, String.class);
                    if (response.getStatusCode().is2xxSuccessful()) {
                        log.info("WhatsApp text message sent successfully to {}", formattedPhone);
                        return true;
                    }
                } catch (HttpStatusCodeException ex) {
                    log.warn("WhatsApp API error on attempt {}/3 for text to {}: HTTP {} - {}",
                            attempt, formattedPhone, ex.getStatusCode(), ex.getResponseBodyAsString());
                    int status = ex.getStatusCode().value();
                    if (status == 400 || status == 401 || status == 403 || status == 404) {
                        return false;
                    }
                } catch (Exception ex) {
                    log.warn("Network error on attempt {}/3 sending WhatsApp text to {}: {}",
                            attempt, formattedPhone, ex.getMessage());
                }
            }
        } catch (Exception e) {
            log.error("Unexpected error sending WhatsApp text: {}", e.getMessage(), e);
        }
        return false;
    }
}
