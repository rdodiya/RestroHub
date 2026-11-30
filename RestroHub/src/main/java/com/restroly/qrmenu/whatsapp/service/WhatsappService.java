package com.restroly.qrmenu.whatsapp.service;

import java.util.List;
import java.util.Map;

public interface WhatsappService {
    boolean sendTemplateMessage(String toPhoneNumber, String templateName, List<Map<String, String>> bodyParameters);
    boolean sendTextMessage(String toPhoneNumber, String messageText);
    boolean isConfigured();
    String formatPhoneNumber(String phone);
}
