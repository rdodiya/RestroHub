package com.restroly.qrmenu.whatsapp.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WhatsappStatusResponse {
    private boolean configured;
    private String apiUrl;
    private boolean phoneNumberIdConfigured;
    private boolean tokenConfigured;
    private String maskedPhoneNumberId;
}
