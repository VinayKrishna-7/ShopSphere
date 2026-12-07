package com.shopsphere.order.client;

import com.shopsphere.order.dto.ExternalDtos.StockItemRequest;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

import java.util.List;
import java.util.Map;

@FeignClient(name = "inventory-service")
public interface InventoryClient {

    @PostMapping("/api/inventory/reserve")
    Map<String, String> reserveStock(@RequestBody List<StockItemRequest> items);

    @PostMapping("/api/inventory/confirm")
    Map<String, String> confirmStock(@RequestBody List<StockItemRequest> items);

    @PostMapping("/api/inventory/release")
    Map<String, String> releaseStock(@RequestBody List<StockItemRequest> items);
}
