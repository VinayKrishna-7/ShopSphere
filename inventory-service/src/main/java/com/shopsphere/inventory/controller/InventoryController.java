package com.shopsphere.inventory.controller;

import com.shopsphere.inventory.dto.InventoryResponse;
import com.shopsphere.inventory.dto.StockItemRequest;
import com.shopsphere.inventory.service.InventoryService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/inventory")
@Tag(name = "Inventory", description = "Stock Tracking, Reservation, Confirmation and Release APIs")
public class InventoryController {

    private final InventoryService inventoryService;

    public InventoryController(InventoryService inventoryService) {
        this.inventoryService = inventoryService;
    }

    @GetMapping
    @Operation(summary = "List all inventory items")
    public ResponseEntity<List<InventoryResponse>> getAllInventory() {
        return ResponseEntity.ok(inventoryService.getAllInventory());
    }

    @GetMapping("/{productId}")
    @Operation(summary = "Get stock details for a product")
    public ResponseEntity<InventoryResponse> getStock(@PathVariable Long productId) {
        return ResponseEntity.ok(inventoryService.getStock(productId));
    }

    @PutMapping("/{productId}")
    @Operation(summary = "Set available stock for a product (Admin)")
    public ResponseEntity<InventoryResponse> updateStock(
            @PathVariable Long productId,
            @RequestBody Map<String, Integer> body) {
        int quantity = body.getOrDefault("availableQuantity", 0);
        return ResponseEntity.ok(inventoryService.updateStock(productId, quantity));
    }

    @PostMapping("/reserve")
    @Operation(summary = "Reserve stock during order Saga")
    public ResponseEntity<Map<String, String>> reserveStock(@Valid @RequestBody List<StockItemRequest> items) {
        inventoryService.reserveStock(items);
        return ResponseEntity.ok(Map.of("status", "RESERVED"));
    }

    @PostMapping("/confirm")
    @Operation(summary = "Confirm stock deduction after successful payment")
    public ResponseEntity<Map<String, String>> confirmStock(@Valid @RequestBody List<StockItemRequest> items) {
        inventoryService.confirmStock(items);
        return ResponseEntity.ok(Map.of("status", "CONFIRMED"));
    }

    @PostMapping("/release")
    @Operation(summary = "Compensating action to release reserved stock on payment failure")
    public ResponseEntity<Map<String, String>> releaseStock(@Valid @RequestBody List<StockItemRequest> items) {
        inventoryService.releaseStock(items);
        return ResponseEntity.ok(Map.of("status", "RELEASED"));
    }
}
