package com.shopsphere.order.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.shopsphere.order.client.CartClient;
import com.shopsphere.order.client.InventoryClient;
import com.shopsphere.order.dto.ExternalDtos.*;
import com.shopsphere.order.dto.OrderResponse;
import com.shopsphere.order.dto.PlaceOrderRequest;
import com.shopsphere.order.entity.Order;
import com.shopsphere.order.entity.OrderItem;
import com.shopsphere.order.exception.OrderException;
import com.shopsphere.order.repository.OrderRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.UUID;

@Service
public class OrderService {

    private static final Logger log = LoggerFactory.getLogger(OrderService.class);
    private static final String ORDER_TOPIC = "order-events";

    private final OrderRepository orderRepository;
    private final InventoryClient inventoryClient;
    private final SagaResilienceClient sagaResilienceClient;
    private final CartClient cartClient;
    private final KafkaTemplate<String, String> kafkaTemplate;
    private final ObjectMapper objectMapper;

    public OrderService(
            OrderRepository orderRepository,
            InventoryClient inventoryClient,
            SagaResilienceClient sagaResilienceClient,
            CartClient cartClient,
            KafkaTemplate<String, String> kafkaTemplate,
            ObjectMapper objectMapper) {
        this.orderRepository = orderRepository;
        this.inventoryClient = inventoryClient;
        this.sagaResilienceClient = sagaResilienceClient;
        this.cartClient = cartClient;
        this.kafkaTemplate = kafkaTemplate;
        this.objectMapper = objectMapper;
    }

    public OrderResponse placeOrder(Long userId, String userEmail, PlaceOrderRequest request) {
        List<PlaceOrderRequest.OrderItemDto> orderItems = resolveOrderItems(userId, request);
        if (orderItems.isEmpty()) {
            throw new OrderException(HttpStatus.BAD_REQUEST, "Cannot place order with an empty cart");
        }

        Order order = createPendingOrder(userId, userEmail, request, orderItems);
        order = orderRepository.save(order);

        List<StockItemRequest> stockItems = orderItems.stream()
                .map(i -> new StockItemRequest(i.getProductId(), i.getQuantity()))
                .toList();

        // Saga Step 1: Reserve Inventory
        try {
            sagaResilienceClient.reserveInventory(stockItems);
        } catch (Exception ex) {
            order.setStatus("CANCELLED");
            order.setFailureReason("Inventory reservation failed: " + ex.getMessage());
            order = orderRepository.save(order);
            publishOrderEvent(order, "Order cancelled due to insufficient stock or inventory unavailability");
            throw new OrderException(HttpStatus.CONFLICT, order.getFailureReason());
        }

        // Saga Step 2: Process Payment
        PaymentResponse paymentResponse = sagaResilienceClient.executePayment(order, request);

        if (!"SUCCESS".equalsIgnoreCase(paymentResponse.getStatus())) {
            // Saga Compensating Action: Release reserved inventory
            compensateInventory(stockItems);
            order.setStatus("PAYMENT_FAILED");
            order.setTransactionId(paymentResponse.getTransactionId());
            order.setFailureReason(paymentResponse.getFailureReason() != null
                    ? paymentResponse.getFailureReason()
                    : "Payment failed");
            order = orderRepository.save(order);
            publishOrderEvent(order, "Payment failed for order " + order.getOrderNumber() + ". Stock released.");
            return toResponse(order);
        }

        // Saga Step 3: Confirm Inventory & Clear Cart
        confirmInventoryBestEffort(stockItems);
        clearCartBestEffort(userId);

        order.setStatus("CONFIRMED");
        order.setTransactionId(paymentResponse.getTransactionId());
        order = orderRepository.save(order);
        publishOrderEvent(order, "Order " + order.getOrderNumber() + " confirmed!");

        return toResponse(order);
    }

    public List<OrderResponse> getMyOrders(Long userId) {
        return orderRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(this::toResponse)
                .toList();
    }

    public List<OrderResponse> getAllOrders() {
        return orderRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(this::toResponse)
                .toList();
    }

    public OrderResponse trackOrder(String orderNumber) {
        Order order = orderRepository.findByOrderNumber(orderNumber)
                .orElseThrow(() -> new OrderException(HttpStatus.NOT_FOUND, "Order not found: " + orderNumber));
        return toResponse(order);
    }

    public OrderResponse updateOrderStatus(Long orderId, String status) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new OrderException(HttpStatus.NOT_FOUND, "Order not found: " + orderId));
        order.setStatus(status.toUpperCase());
        Order saved = orderRepository.save(order);
        publishOrderEvent(saved, "Order " + saved.getOrderNumber() + " status updated to " + saved.getStatus());
        return toResponse(saved);
    }

    private List<PlaceOrderRequest.OrderItemDto> resolveOrderItems(Long userId, PlaceOrderRequest request) {
        if (request.getItems() != null && !request.getItems().isEmpty()) {
            return request.getItems();
        }
        CartResponse cart = cartClient.getCart(userId);
        if (cart == null || cart.getItems() == null) {
            return List.of();
        }
        return cart.getItems().stream().map(c -> {
            PlaceOrderRequest.OrderItemDto dto = new PlaceOrderRequest.OrderItemDto();
            dto.setProductId(c.getProductId());
            dto.setProductName(c.getProductName());
            dto.setUnitPrice(c.getUnitPrice());
            dto.setQuantity(c.getQuantity());
            return dto;
        }).toList();
    }

    private Order createPendingOrder(Long userId, String userEmail, PlaceOrderRequest request,
                                     List<PlaceOrderRequest.OrderItemDto> itemDtos) {
        Order order = new Order();
        order.setOrderNumber("ORD-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        order.setUserId(userId);
        order.setUserEmail(userEmail);
        order.setShippingAddress(request.getShippingAddress());
        order.setPaymentMethod(request.getPaymentMethod());
        order.setStatus("PENDING");

        BigDecimal subtotal = BigDecimal.ZERO;
        for (PlaceOrderRequest.OrderItemDto dto : itemDtos) {
            OrderItem item = new OrderItem();
            item.setOrder(order);
            item.setProductId(dto.getProductId());
            item.setProductName(dto.getProductName());
            item.setUnitPrice(dto.getUnitPrice());
            item.setQuantity(dto.getQuantity());
            order.getItems().add(item);

            subtotal = subtotal.add(dto.getUnitPrice().multiply(BigDecimal.valueOf(dto.getQuantity())));
        }

        BigDecimal tax = subtotal.multiply(new BigDecimal("0.08"));
        BigDecimal shipping = subtotal.compareTo(new BigDecimal("100.00")) >= 0
                ? BigDecimal.ZERO
                : new BigDecimal("9.99");
        order.setTotalAmount(subtotal.add(tax).add(shipping).setScale(2, RoundingMode.HALF_UP));
        return order;
    }

    private void compensateInventory(List<StockItemRequest> stockItems) {
        try {
            inventoryClient.releaseStock(stockItems);
        } catch (Exception ex) {
            log.error("Failed to release inventory during Saga compensation: {}", ex.getMessage());
        }
    }

    private void confirmInventoryBestEffort(List<StockItemRequest> stockItems) {
        try {
            inventoryClient.confirmStock(stockItems);
        } catch (Exception ex) {
            log.warn("Inventory confirm call failed: {}", ex.getMessage());
        }
    }

    private void clearCartBestEffort(Long userId) {
        try {
            cartClient.clearCart(userId);
        } catch (Exception ex) {
            log.warn("Failed to clear cart for user {}: {}", userId, ex.getMessage());
        }
    }

    private void publishOrderEvent(Order order, String message) {
        try {
            OrderEvent event = new OrderEvent();
            event.setOrderId(order.getId());
            event.setOrderNumber(order.getOrderNumber());
            event.setUserId(order.getUserId());
            event.setUserEmail(order.getUserEmail());
            event.setTotalAmount(order.getTotalAmount());
            event.setStatus(order.getStatus());
            event.setMessage(message);
            kafkaTemplate.send(ORDER_TOPIC, order.getOrderNumber(), objectMapper.writeValueAsString(event));
        } catch (Exception ex) {
            log.warn("Failed to publish order event to Kafka: {}", ex.getMessage());
        }
    }

    private OrderResponse toResponse(Order order) {
        OrderResponse res = new OrderResponse();
        res.setId(order.getId());
        res.setOrderNumber(order.getOrderNumber());
        res.setUserId(order.getUserId());
        res.setUserEmail(order.getUserEmail());
        res.setShippingAddress(order.getShippingAddress());
        res.setPaymentMethod(order.getPaymentMethod());
        res.setStatus(order.getStatus());
        res.setTotalAmount(order.getTotalAmount());
        res.setTransactionId(order.getTransactionId());
        res.setFailureReason(order.getFailureReason());
        res.setCreatedAt(order.getCreatedAt());
        res.setUpdatedAt(order.getUpdatedAt());
        res.setItems(order.getItems().stream().map(i -> {
            OrderResponse.OrderItemResponse itemRes = new OrderResponse.OrderItemResponse();
            itemRes.setProductId(i.getProductId());
            itemRes.setProductName(i.getProductName());
            itemRes.setUnitPrice(i.getUnitPrice());
            itemRes.setQuantity(i.getQuantity());
            return itemRes;
        }).toList());
        return res;
    }
}
