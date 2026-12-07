package com.shopsphere.inventory.config;

import com.shopsphere.inventory.entity.Inventory;
import com.shopsphere.inventory.repository.InventoryRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class DataSeeder implements CommandLineRunner {

    private final InventoryRepository inventoryRepository;

    public DataSeeder(InventoryRepository inventoryRepository) {
        this.inventoryRepository = inventoryRepository;
    }

    @Override
    public void run(String... args) {
        if (inventoryRepository.count() > 0) {
            return;
        }
        List<Inventory> initialStock = List.of(
                createStock(1L, 40),
                createStock(2L, 35),
                createStock(3L, 18),
                createStock(4L, 50),
                createStock(5L, 30),
                createStock(6L, 45),
                createStock(7L, 20),
                createStock(8L, 25)
        );
        inventoryRepository.saveAll(initialStock);
    }

    private Inventory createStock(Long productId, int qty) {
        Inventory inv = new Inventory();
        inv.setProductId(productId);
        inv.setAvailableQuantity(qty);
        inv.setReservedQuantity(0);
        return inv;
    }
}
