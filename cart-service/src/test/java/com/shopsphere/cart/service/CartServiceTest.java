package com.shopsphere.cart.service;

import com.shopsphere.cart.client.ProductClient;
import com.shopsphere.cart.dto.AddToCartRequest;
import com.shopsphere.cart.dto.CartResponse;
import com.shopsphere.cart.dto.ProductDto;
import com.shopsphere.cart.entity.CartItem;
import com.shopsphere.cart.repository.CartItemRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CartServiceTest {

    @Mock
    private CartItemRepository cartItemRepository;

    @Mock
    private ProductClient productClient;

    @InjectMocks
    private CartService cartService;

    @Test
    void addToCart_ShouldCalculateTotalsProperly() {
        ProductDto product = new ProductDto();
        product.setId(1L);
        product.setName("Headphones");
        product.setPrice(new BigDecimal("100.00"));

        AddToCartRequest req = new AddToCartRequest();
        req.setProductId(1L);
        req.setQuantity(2);

        CartItem savedItem = new CartItem();
        savedItem.setUserId(1L);
        savedItem.setProductId(1L);
        savedItem.setProductName("Headphones");
        savedItem.setUnitPrice(new BigDecimal("100.00"));
        savedItem.setQuantity(2);

        when(productClient.getProductById(1L)).thenReturn(product);
        when(cartItemRepository.findByUserIdAndProductId(1L, 1L)).thenReturn(Optional.empty());
        when(cartItemRepository.save(any(CartItem.class))).thenReturn(savedItem);
        when(cartItemRepository.findByUserId(1L)).thenReturn(List.of(savedItem));

        CartResponse response = cartService.addToCart(1L, req);

        assertEquals(2, response.getTotalItems());
        assertEquals(new BigDecimal("200.00"), response.getSubtotal());
        assertEquals(new BigDecimal("0"), response.getShippingFee());
        assertEquals(new BigDecimal("216.00"), response.getGrandTotal());
    }
}
