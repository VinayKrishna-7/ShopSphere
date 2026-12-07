package com.shopsphere.order.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.shopsphere.order.client.CartClient;
import com.shopsphere.order.client.InventoryClient;
import com.shopsphere.order.dto.ExternalDtos.PaymentResponse;
import com.shopsphere.order.dto.OrderResponse;
import com.shopsphere.order.dto.PlaceOrderRequest;
import com.shopsphere.order.entity.Order;
import com.shopsphere.order.repository.OrderRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.kafka.core.KafkaTemplate;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class OrderServiceTest {

    @Mock
    private OrderRepository orderRepository;
    @Mock
    private InventoryClient inventoryClient;
    @Mock
    private SagaResilienceClient sagaResilienceClient;
    @Mock
    private CartClient cartClient;
    @Mock
    private KafkaTemplate<String, String> kafkaTemplate;
    @Mock
    private ObjectMapper objectMapper;

    @InjectMocks
    private OrderService orderService;

    private PlaceOrderRequest sampleOrderRequest() {
        PlaceOrderRequest.OrderItemDto item = new PlaceOrderRequest.OrderItemDto();
        item.setProductId(1L);
        item.setProductName("Headphones");
        item.setUnitPrice(new BigDecimal("150.00"));
        item.setQuantity(1);

        PlaceOrderRequest req = new PlaceOrderRequest();
        req.setShippingAddress("42 Market St");
        req.setPaymentMethod("CARD");
        req.setItems(List.of(item));
        return req;
    }

    @Test
    void placeOrder_WhenPaymentSucceeds_ShouldConfirmOrderAndClearCart() {
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> {
            Order o = inv.getArgument(0);
            if (o.getId() == null) o.setId(1L);
            return o;
        });

        PaymentResponse payRes = new PaymentResponse();
        payRes.setStatus("SUCCESS");
        payRes.setTransactionId("TXN-123");
        when(sagaResilienceClient.executePayment(any(), any())).thenReturn(payRes);

        OrderResponse response = orderService.placeOrder(1L, "john@shopsphere.com", sampleOrderRequest());

        assertEquals("CONFIRMED", response.getStatus());
        assertEquals("TXN-123", response.getTransactionId());
        verify(sagaResilienceClient).reserveInventory(any());
        verify(inventoryClient).confirmStock(any());
        verify(cartClient).clearCart(1L);
    }

    @Test
    void placeOrder_WhenPaymentFails_ShouldCompensateAndReleaseStock() {
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> {
            Order o = inv.getArgument(0);
            if (o.getId() == null) o.setId(2L);
            return o;
        });

        PaymentResponse payRes = new PaymentResponse();
        payRes.setStatus("FAILED");
        payRes.setFailureReason("Card declined");
        when(sagaResilienceClient.executePayment(any(), any())).thenReturn(payRes);

        OrderResponse response = orderService.placeOrder(1L, "john@shopsphere.com", sampleOrderRequest());

        assertEquals("PAYMENT_FAILED", response.getStatus());
        verify(sagaResilienceClient).reserveInventory(any());
        verify(inventoryClient).releaseStock(any());
        verify(inventoryClient, never()).confirmStock(any());
    }
}
