package com.shopsphere.order.client;

import com.shopsphere.order.dto.ExternalDtos.CartResponse;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;

@FeignClient(name = "cart-service")
public interface CartClient {

    @GetMapping("/api/cart")
    CartResponse getCart(@RequestHeader("X-User-Id") Long userId);

    @DeleteMapping("/api/cart")
    void clearCart(@RequestHeader("X-User-Id") Long userId);
}
