package com.shopsphere.cart.service;

import com.shopsphere.cart.client.ProductClient;
import com.shopsphere.cart.dto.*;
import com.shopsphere.cart.entity.CartItem;
import com.shopsphere.cart.repository.CartItemRepository;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

@Service
public class CartService {

    private static final BigDecimal TAX_RATE = new BigDecimal("0.08");
    private static final BigDecimal FREE_SHIPPING_THRESHOLD = new BigDecimal("100.00");
    private static final BigDecimal STANDARD_SHIPPING = new BigDecimal("9.99");

    private final CartItemRepository cartItemRepository;
    private final ProductClient productClient;

    public CartService(CartItemRepository cartItemRepository, ProductClient productClient) {
        this.cartItemRepository = cartItemRepository;
        this.productClient = productClient;
    }

    @Cacheable(value = "carts", key = "#userId")
    public CartResponse getCart(Long userId) {
        List<CartItem> items = cartItemRepository.findByUserId(userId);
        return buildCartResponse(userId, items);
    }

    @Transactional
    @CacheEvict(value = "carts", key = "#userId")
    @CircuitBreaker(name = "productServiceCB", fallbackMethod = "addToCartFallback")
    public CartResponse addToCart(Long userId, AddToCartRequest request) {
        ProductDto product = productClient.getProductById(request.getProductId());
        return saveOrUpdateCartItem(userId, request.getProductId(), product.getName(),
                product.getImageUrl(), product.getPrice(), request.getQuantity());
    }

    @Transactional
    @CacheEvict(value = "carts", key = "#userId")
    public CartResponse addToCartFallback(Long userId, AddToCartRequest request, Throwable throwable) {
        if (request.getProductName() == null || request.getUnitPrice() == null) {
            throw new IllegalStateException("Product service is currently unavailable. Please try again later.");
        }
        return saveOrUpdateCartItem(userId, request.getProductId(), request.getProductName(),
                request.getImageUrl(), request.getUnitPrice(), request.getQuantity());
    }

    @Transactional
    @CacheEvict(value = "carts", key = "#userId")
    public CartResponse updateQuantity(Long userId, Long productId, int quantity) {
        if (quantity <= 0) {
            cartItemRepository.deleteByUserIdAndProductId(userId, productId);
        } else {
            CartItem item = cartItemRepository.findByUserIdAndProductId(userId, productId)
                    .orElseThrow(() -> new IllegalArgumentException("Item not found in cart"));
            item.setQuantity(quantity);
            cartItemRepository.save(item);
        }
        return buildCartResponse(userId, cartItemRepository.findByUserId(userId));
    }

    @Transactional
    @CacheEvict(value = "carts", key = "#userId")
    public CartResponse removeItem(Long userId, Long productId) {
        cartItemRepository.deleteByUserIdAndProductId(userId, productId);
        return buildCartResponse(userId, cartItemRepository.findByUserId(userId));
    }

    @Transactional
    @CacheEvict(value = "carts", key = "#userId")
    public void clearCart(Long userId) {
        cartItemRepository.deleteByUserId(userId);
    }

    private CartResponse saveOrUpdateCartItem(Long userId, Long productId, String name,
                                              String imageUrl, BigDecimal price, int quantity) {
        CartItem item = cartItemRepository.findByUserIdAndProductId(userId, productId)
                .orElseGet(() -> {
                    CartItem newItem = new CartItem();
                    newItem.setUserId(userId);
                    newItem.setProductId(productId);
                    newItem.setQuantity(0);
                    return newItem;
                });

        item.setProductName(name);
        item.setImageUrl(imageUrl);
        item.setUnitPrice(price);
        item.setQuantity(item.getQuantity() + quantity);
        cartItemRepository.save(item);

        return buildCartResponse(userId, cartItemRepository.findByUserId(userId));
    }

    private CartResponse buildCartResponse(Long userId, List<CartItem> items) {
        List<CartItemDto> dtos = items.stream().map(item -> {
            CartItemDto dto = new CartItemDto();
            dto.setProductId(item.getProductId());
            dto.setProductName(item.getProductName());
            dto.setImageUrl(item.getImageUrl());
            dto.setUnitPrice(item.getUnitPrice());
            dto.setQuantity(item.getQuantity());
            dto.setLineTotal(item.getUnitPrice().multiply(BigDecimal.valueOf(item.getQuantity()))
                    .setScale(2, RoundingMode.HALF_UP));
            return dto;
        }).toList();

        BigDecimal subtotal = dtos.stream()
                .map(CartItemDto::getLineTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);

        BigDecimal tax = subtotal.multiply(TAX_RATE).setScale(2, RoundingMode.HALF_UP);
        BigDecimal shipping = subtotal.compareTo(BigDecimal.ZERO) == 0
                || subtotal.compareTo(FREE_SHIPPING_THRESHOLD) >= 0
                ? BigDecimal.ZERO
                : STANDARD_SHIPPING;
        BigDecimal grandTotal = subtotal.add(tax).add(shipping).setScale(2, RoundingMode.HALF_UP);

        CartResponse response = new CartResponse();
        response.setUserId(userId);
        response.setItems(dtos);
        response.setTotalItems(dtos.stream().mapToInt(CartItemDto::getQuantity).sum());
        response.setSubtotal(subtotal);
        response.setTax(tax);
        response.setShippingFee(shipping);
        response.setGrandTotal(grandTotal);
        return response;
    }
}
