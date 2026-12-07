package com.shopsphere.inventory.service;

import com.shopsphere.inventory.dto.InventoryResponse;
import com.shopsphere.inventory.dto.StockItemRequest;
import com.shopsphere.inventory.entity.Inventory;
import com.shopsphere.inventory.exception.InsufficientStockException;
import com.shopsphere.inventory.repository.InventoryRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class InventoryService {

    private final InventoryRepository inventoryRepository;

    public InventoryService(InventoryRepository inventoryRepository) {
        this.inventoryRepository = inventoryRepository;
    }

    public List<InventoryResponse> getAllInventory() {
        return inventoryRepository.findAll().stream().map(this::toResponse).toList();
    }

    public InventoryResponse getStock(Long productId) {
        Inventory inv = inventoryRepository.findByProductId(productId)
                .orElseThrow(() -> new IllegalArgumentException("Inventory not found for product: " + productId));
        return toResponse(inv);
    }

    @Transactional
    public InventoryResponse updateStock(Long productId, int quantity) {
        Inventory inv = inventoryRepository.findByProductId(productId)
                .orElseGet(() -> {
                    Inventory created = new Inventory();
                    created.setProductId(productId);
                    created.setReservedQuantity(0);
                    return created;
                });
        inv.setAvailableQuantity(Math.max(0, quantity));
        return toResponse(inventoryRepository.save(inv));
    }

    @Transactional
    public void reserveStock(List<StockItemRequest> items) {
        for (StockItemRequest item : items) {
            Inventory inv = inventoryRepository.findByProductIdForUpdate(item.getProductId())
                    .orElseThrow(() -> new InsufficientStockException(
                            "No inventory record for product ID: " + item.getProductId()));
            if (inv.getAvailableQuantity() < item.getQuantity()) {
                throw new InsufficientStockException(
                        "Insufficient stock for product ID " + item.getProductId()
                                + ". Available: " + inv.getAvailableQuantity()
                                + ", requested: " + item.getQuantity());
            }
            inv.setAvailableQuantity(inv.getAvailableQuantity() - item.getQuantity());
            inv.setReservedQuantity(inv.getReservedQuantity() + item.getQuantity());
            inventoryRepository.save(inv);
        }
    }

    @Transactional
    public void confirmStock(List<StockItemRequest> items) {
        for (StockItemRequest item : items) {
            Inventory inv = inventoryRepository.findByProductIdForUpdate(item.getProductId())
                    .orElseThrow(() -> new IllegalArgumentException("Inventory not found for product: " + item.getProductId()));
            int newReserved = Math.max(0, inv.getReservedQuantity() - item.getQuantity());
            inv.setReservedQuantity(newReserved);
            inventoryRepository.save(inv);
        }
    }

    @Transactional
    public void releaseStock(List<StockItemRequest> items) {
        for (StockItemRequest item : items) {
            inventoryRepository.findByProductIdForUpdate(item.getProductId()).ifPresent(inv -> {
                int toRelease = Math.min(inv.getReservedQuantity(), item.getQuantity());
                inv.setReservedQuantity(inv.getReservedQuantity() - toRelease);
                inv.setAvailableQuantity(inv.getAvailableQuantity() + toRelease);
                inventoryRepository.save(inv);
            });
        }
    }

    private InventoryResponse toResponse(Inventory inv) {
        InventoryResponse res = new InventoryResponse();
        res.setProductId(inv.getProductId());
        res.setAvailableQuantity(inv.getAvailableQuantity());
        res.setReservedQuantity(inv.getReservedQuantity());
        res.setInStock(inv.getAvailableQuantity() > 0);
        return res;
    }
}
