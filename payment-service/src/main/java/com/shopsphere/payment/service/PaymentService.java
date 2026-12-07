package com.shopsphere.payment.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.shopsphere.payment.dto.PaymentRequest;
import com.shopsphere.payment.dto.PaymentResponse;
import com.shopsphere.payment.entity.Payment;
import com.shopsphere.payment.event.PaymentEvent;
import com.shopsphere.payment.repository.PaymentRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;

@Service
public class PaymentService {

    private static final Logger log = LoggerFactory.getLogger(PaymentService.class);
    private static final String PAYMENT_TOPIC = "payment-events";

    private final PaymentRepository paymentRepository;
    private final KafkaTemplate<String, String> kafkaTemplate;
    private final ObjectMapper objectMapper;

    public PaymentService(
            PaymentRepository paymentRepository,
            KafkaTemplate<String, String> kafkaTemplate,
            ObjectMapper objectMapper) {
        this.paymentRepository = paymentRepository;
        this.kafkaTemplate = kafkaTemplate;
        this.objectMapper = objectMapper;
    }

    public PaymentResponse processPayment(PaymentRequest request) {
        boolean shouldFail = request.isSimulateFailure()
                || "0000".equals(request.getCardLastFour());

        Payment payment = new Payment();
        payment.setOrderId(request.getOrderId());
        payment.setOrderNumber(request.getOrderNumber() != null ? request.getOrderNumber() : "ORD-" + request.getOrderId());
        payment.setUserId(request.getUserId());
        payment.setUserEmail(request.getUserEmail());
        payment.setAmount(request.getAmount());
        payment.setPaymentMethod(request.getPaymentMethod());
        payment.setTransactionId("TXN-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());

        if (shouldFail) {
            payment.setStatus("FAILED");
            payment.setFailureReason("Card declined by issuing bank (simulated failure)");
        } else {
            payment.setStatus("SUCCESS");
        }

        Payment saved = paymentRepository.save(payment);
        publishPaymentEvent(saved);
        return toResponse(saved);
    }

    public PaymentResponse getPaymentByOrderId(Long orderId) {
        Payment payment = paymentRepository.findTopByOrderIdOrderByCreatedAtDesc(orderId)
                .orElseThrow(() -> new IllegalArgumentException("No payment found for order ID: " + orderId));
        return toResponse(payment);
    }

    public List<PaymentResponse> getPaymentHistory(Long userId) {
        return paymentRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(this::toResponse)
                .toList();
    }

    private void publishPaymentEvent(Payment payment) {
        try {
            PaymentEvent event = new PaymentEvent();
            event.setOrderId(payment.getOrderId());
            event.setOrderNumber(payment.getOrderNumber());
            event.setUserId(payment.getUserId());
            event.setUserEmail(payment.getUserEmail());
            event.setAmount(payment.getAmount());
            event.setStatus(payment.getStatus());
            event.setTransactionId(payment.getTransactionId());
            event.setMessage("SUCCESS".equals(payment.getStatus())
                    ? "Payment of $" + payment.getAmount() + " succeeded for order " + payment.getOrderNumber()
                    : "Payment failed for order " + payment.getOrderNumber() + ": " + payment.getFailureReason());
            kafkaTemplate.send(PAYMENT_TOPIC, payment.getOrderNumber(), objectMapper.writeValueAsString(event));
        } catch (Exception ex) {
            log.warn("Failed to publish payment event to Kafka: {}", ex.getMessage());
        }
    }

    private PaymentResponse toResponse(Payment payment) {
        PaymentResponse res = new PaymentResponse();
        res.setId(payment.getId());
        res.setOrderId(payment.getOrderId());
        res.setOrderNumber(payment.getOrderNumber());
        res.setUserId(payment.getUserId());
        res.setAmount(payment.getAmount());
        res.setPaymentMethod(payment.getPaymentMethod());
        res.setStatus(payment.getStatus());
        res.setTransactionId(payment.getTransactionId());
        res.setFailureReason(payment.getFailureReason());
        res.setCreatedAt(payment.getCreatedAt());
        return res;
    }
}
