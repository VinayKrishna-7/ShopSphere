package com.shopsphere.order.service;

import com.shopsphere.order.client.InventoryClient;
import com.shopsphere.order.client.PaymentClient;
import com.shopsphere.order.dto.ExternalDtos.PaymentRequest;
import com.shopsphere.order.dto.ExternalDtos.PaymentResponse;
import com.shopsphere.order.dto.ExternalDtos.StockItemRequest;
import com.shopsphere.order.dto.PlaceOrderRequest;
import com.shopsphere.order.entity.Order;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class SagaResilienceClient {

    private final InventoryClient inventoryClient;
    private final PaymentClient paymentClient;

    public SagaResilienceClient(InventoryClient inventoryClient, PaymentClient paymentClient) {
        this.inventoryClient = inventoryClient;
        this.paymentClient = paymentClient;
    }

    @CircuitBreaker(name = "inventoryServiceCB")
    public void reserveInventory(List<StockItemRequest> stockItems) {
        inventoryClient.reserveStock(stockItems);
    }

    @CircuitBreaker(name = "paymentServiceCB", fallbackMethod = "paymentFallback")
    public PaymentResponse executePayment(Order order, PlaceOrderRequest request) {
        PaymentRequest payReq = new PaymentRequest();
        payReq.setOrderId(order.getId());
        payReq.setOrderNumber(order.getOrderNumber());
        payReq.setUserId(order.getUserId());
        payReq.setUserEmail(order.getUserEmail());
        payReq.setAmount(order.getTotalAmount());
        payReq.setPaymentMethod(request.getPaymentMethod());
        payReq.setCardLastFour(request.getCardLastFour());
        payReq.setSimulateFailure(request.isSimulatePaymentFailure());
        return paymentClient.processPayment(payReq);
    }

    public PaymentResponse paymentFallback(Order order, PlaceOrderRequest request, Throwable ex) {
        PaymentResponse fallback = new PaymentResponse();
        fallback.setStatus("FAILED");
        fallback.setFailureReason("Payment service unavailable (Circuit Breaker triggered): " + ex.getMessage());
        return fallback;
    }
}
