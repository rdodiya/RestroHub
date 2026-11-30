package com.restroly.qrmenu.whatsapp.service.impl;

import com.restroly.qrmenu.order.dto.OrderResponse;
import com.restroly.qrmenu.whatsapp.service.WhatsappOrderNotificationService;
import java.util.List;
import java.util.Map;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

@Service
@Slf4j
public class WhatsappOrderNotificationServiceImpl extends WhatsappServiceImpl
    implements WhatsappOrderNotificationService {

  @Autowired
  public WhatsappOrderNotificationServiceImpl(RestTemplateBuilder builder) {
    super(builder);
  }

  @Value("${whatsapp.message.template.order-confirmation:approved_template}")
  public String orderConfirmation;

  @Value("${whatsapp.message.template.status-update:approved_template}")
  public String orderUpdateStatus;

  /** Sends the initial order confirmation using an approved Meta Template. */
  @Async
  @Override
  public void sendOrderConfirmation(OrderResponse order) {
    if (order == null || order.getCustomerPhone() == null || order.getCustomerPhone().isBlank()) {
      return;
    }

    String templateName = (orderConfirmation != null && !orderConfirmation.isBlank())
        ? orderConfirmation
        : "hello_world";

    List<Map<String, String>> bodyParameters;
    if ("hello_world".equalsIgnoreCase(templateName)
        || "jaspers_market_plain_text_v1".equalsIgnoreCase(templateName)) {
      bodyParameters = List.of();
    } else if ("jaspers_market_order_confirmation_v1".equalsIgnoreCase(templateName)) {
      bodyParameters = List.of(
          Map.of(
              "type",
              "text",
              "text",
              order.getCustomerName() != null ? order.getCustomerName() : "Customer"),
          Map.of(
              "type",
              "text",
              "text",
              String.valueOf(order.getOrderId() != null ? order.getOrderId() : "")),
          Map.of(
              "type",
              "text",
              "text",
              "Table " + (order.getTableNumber() != null ? order.getTableNumber() : "Counter")));
    } else {
      bodyParameters = List.of(
          Map.of(
              "type",
              "text",
              "text",
              order.getCustomerName() != null ? order.getCustomerName() : "Customer"),
          Map.of(
              "type",
              "text",
              "text",
              String.valueOf(order.getOrderId() != null ? order.getOrderId() : "")),
          Map.of(
              "type",
              "text",
              "text",
              order.getBranchName() != null ? order.getBranchName() : "RestroHub"),
          Map.of(
              "type",
              "text",
              "text",
              String.valueOf(
                  order.getTableNumber() != null ? order.getTableNumber() : "Counter")),
          Map.of(
              "type",
              "text",
              "text",
              order.getTotalAmount() != null ? order.getTotalAmount().toString() : "0.00"),
          Map.of(
              "type",
              "text",
              "text",
              order.getPaymentLink() != null ? order.getPaymentLink() : "Payment Due"));
    }

    sendTemplateMessage(order.getCustomerPhone(), templateName, bodyParameters);
  }

  /** Sends an update when the order status changes. */
  @Async
  @Override
  public void sendOrderStatusUpdate(OrderResponse order) {
    if (order == null || order.getCustomerPhone() == null || order.getCustomerPhone().isBlank()) {
      return;
    }

    String templateName = (orderUpdateStatus != null && !orderUpdateStatus.isBlank())
        ? orderUpdateStatus
        : "hello_world";

    List<Map<String, String>> bodyParameters;
    if ("hello_world".equalsIgnoreCase(templateName)) {
      bodyParameters = List.of();
    } else {
      bodyParameters = List.of(
          Map.of(
              "type",
              "text",
              "text",
              String.valueOf(order.getOrderId() != null ? order.getOrderId() : "")),
          Map.of(
              "type",
              "text",
              "text",
              order.getCustomerName() != null ? order.getCustomerName() : "Customer"),
          Map.of(
              "type",
              "text",
              "text",
              order.getStatus() != null ? order.getStatus().name() : "UPDATED"));
    }

    sendTemplateMessage(order.getCustomerPhone(), templateName, bodyParameters);
  }
}
