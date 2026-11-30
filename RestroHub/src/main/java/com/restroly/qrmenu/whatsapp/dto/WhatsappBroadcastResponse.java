package com.restroly.qrmenu.whatsapp.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WhatsappBroadcastResponse {
    private boolean success;
    private int totalRecipients;
    private int sentCount;
    private String message;
}
