package com.shopsphere.inventory.service;

import com.shopsphere.inventory.dto.StockItemRequest;
import com.shopsphere.inventory.entity.Inventory;
import com.shopsphere.inventory.exception.InsufficientStockException;
import com.shopsphere.inventory.repository.InventoryRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class InventoryServiceTest {

    @Mock
    private InventoryRepository inventoryRepository;

    @InjectMocks
    private InventoryService inventoryService;

    @Test
    void reserveStock_ShouldMoveAvailableToReserved() {
        Inventory inv = new Inventory();
        inv.setProductId(1L);
        inv.setAvailableQuantity(10);
        inv.setReservedQuantity(0);

        StockItemRequest req = new StockItemRequest();
        req.setProductId(1L);
        req.setQuantity(3);

        when(inventoryRepository.findByProductIdForUpdate(1L)).thenReturn(Optional.of(inv));

        inventoryService.reserveStock(List.of(req));

        assertEquals(7, inv.getAvailableQuantity());
        assertEquals(3, inv.getReservedQuantity());
        verify(inventoryRepository).save(inv);
    }

    @Test
    void reserveStock_WhenInsufficient_ShouldThrowConflict() {
        Inventory inv = new Inventory();
        inv.setProductId(1L);
        inv.setAvailableQuantity(1);
        inv.setReservedQuantity(0);

        StockItemRequest req = new StockItemRequest();
        req.setProductId(1L);
        req.setQuantity(5);

        when(inventoryRepository.findByProductIdForUpdate(1L)).thenReturn(Optional.of(inv));

        assertThrows(InsufficientStockException.class, () -> inventoryService.reserveStock(List.of(req)));
    }
}
