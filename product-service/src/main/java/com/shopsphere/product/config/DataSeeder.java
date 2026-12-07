package com.shopsphere.product.config;

import com.shopsphere.product.entity.Category;
import com.shopsphere.product.entity.Product;
import com.shopsphere.product.repository.CategoryRepository;
import com.shopsphere.product.repository.ProductRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;

@Component
public class DataSeeder implements CommandLineRunner {

    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;

    public DataSeeder(CategoryRepository categoryRepository, ProductRepository productRepository) {
        this.categoryRepository = categoryRepository;
        this.productRepository = productRepository;
    }

    @Override
    public void run(String... args) {
        if (categoryRepository.count() > 0) {
            return;
        }

        Category electronics = saveCategory("Electronics", "Smartphones, laptops, audio, and smart gear");
        Category fashion = saveCategory("Fashion", "Apparel, footwear, and everyday essentials");
        Category home = saveCategory("Home & Living", "Modern furniture, kitchenware, and lighting");
        Category accessories = saveCategory("Accessories", "Watches, bags, and travel tech");

        if (productRepository.count() == 0) {
            productRepository.saveAll(List.of(
                    buildProduct("AeroSound Pro Wireless Headphones",
                            "Active noise cancelling over-ear headphones with 40-hour battery life and spatial audio.",
                            new BigDecimal("199.99"), "AeroSound",
                            "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600", 4.8, true, electronics),
                    buildProduct("PulseFit Smart Watch Series 5",
                            "AMOLED fitness tracker with heart rate, GPS, sleep tracking, and 7-day battery.",
                            new BigDecimal("249.00"), "PulseFit",
                            "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600", 4.7, true, electronics),
                    buildProduct("NovaBook Air 14 Laptop",
                            "Lightweight aluminum ultrabook with 16GB RAM, 512GB NVMe SSD, and vibrant Retina display.",
                            new BigDecimal("999.00"), "NovaTech",
                            "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=600", 4.9, true, electronics),
                    buildProduct("UrbanStride Running Sneakers",
                            "Breathable knit mesh running shoes with responsive foam cushioning for daily training.",
                            new BigDecimal("119.50"), "UrbanStride",
                            "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600", 4.6, true, fashion),
                    buildProduct("Classic Minimalist Denim Jacket",
                            "Tailored medium-wash organic cotton denim jacket built for year-round layering.",
                            new BigDecimal("89.00"), "NordicWear",
                            "https://images.unsplash.com/photo-1551028719-00167b16eac5?w=600", 4.5, false, fashion),
                    buildProduct("Lumina Smart Desk Lamp",
                            "Stepless dimmable LED desk lamp with wireless Qi charging pad and warm-to-cool modes.",
                            new BigDecimal("59.99"), "Lumina",
                            "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=600", 4.7, false, home),
                    buildProduct("BaristaBrew Espresso Maker",
                            "15-bar stainless steel espresso machine with steam wand for cafe-quality lattes.",
                            new BigDecimal("329.00"), "BaristaBrew",
                            "https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?w=600", 4.8, true, home),
                    buildProduct("Voyager Leather Tech Backpack",
                            "Water-resistant commuter backpack with padded 16-inch laptop sleeve and USB pass-through.",
                            new BigDecimal("139.00"), "Voyager",
                            "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600", 4.6, false, accessories)
            ));
        }
    }

    private Category saveCategory(String name, String desc) {
        Category c = new Category();
        c.setName(name);
        c.setDescription(desc);
        return categoryRepository.save(c);
    }

    private Product buildProduct(String name, String desc, BigDecimal price, String brand,
                                 String imageUrl, Double rating, boolean featured, Category category) {
        Product p = new Product();
        p.setName(name);
        p.setDescription(desc);
        p.setPrice(price);
        p.setBrand(brand);
        p.setImageUrl(imageUrl);
        p.setRating(rating);
        p.setFeatured(featured);
        p.setCategory(category);
        return p;
    }
}
