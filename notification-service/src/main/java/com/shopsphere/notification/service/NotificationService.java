package com.shopsphere.notification.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.shopsphere.notification.entity.Notification;
import com.shopsphere.notification.repository.NotificationRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class NotificationService {

    private static final Logger log = LoggerFactory.getLogger(NotificationService.class);

    private final NotificationRepository notificationRepository;
    private final ObjectMapper objectMapper;

    public NotificationService(NotificationRepository notificationRepository, ObjectMapper objectMapper) {
        this.notificationRepository = notificationRepository;
        this.objectMapper = objectMapper;
    }

    @KafkaListener(topics = "order-events", groupId = "notification-group")
    public void handleOrderEvent(String payload) {
        try {
            JsonNode node = objectMapper.readTree(payload);
            Notification notification = new Notification();
            notification.setUserId(node.path("userId").asLong());
            notification.setUserEmail(node.path("userEmail").asText(null));
            notification.setOrderNumber(node.path("orderNumber").asText());
            notification.setType("ORDER_" + node.path("status").asText("UPDATE"));
            notification.setMessage(node.path("message").asText("Order status updated"));
            notificationRepository.save(notification);
            log.info("Saved order notification for user {} order {}",
                    notification.getUserId(), notification.getOrderNumber());
        } catch (Exception ex) {
            log.error("Failed to process order event: {}", ex.getMessage());
        }
    }

    @KafkaListener(topics = "payment-events", groupId = "notification-group")
    public void handlePaymentEvent(String payload) {
        try {
            JsonNode node = objectMapper.readTree(payload);
            Notification notification = new Notification();
            notification.setUserId(node.path("userId").asLong());
            notification.setUserEmail(node.path("userEmail").asText(null));
            notification.setOrderNumber(node.path("orderNumber").asText());
            notification.setType("PAYMENT_" + node.path("status").asText("UPDATE"));
            notification.setMessage(node.path("message").asText("Payment processed"));
            notificationRepository.save(notification);
            log.info("Saved payment notification for user {} order {}",
                    notification.getUserId(), notification.getOrderNumber());
        } catch (Exception ex) {
            log.error("Failed to process payment event: {}", ex.getMessage());
        }
    }

    public List<Notification> getUserNotifications(Long userId) {
        return notificationRepository.findByUserIdOrderByCreatedAtDesc(userId);
    }

    public Notification markAsRead(Long id) {
        Notification notification = notificationRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Notification not found: " + id));
        notification.setReadStatus(true);
        return notificationRepository.save(notification);
    }
}
