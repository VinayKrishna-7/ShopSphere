package com.shopsphere.inventory.exception;

import org.springframework.http.HttpStatus;

public class InsufficientStockException extends RuntimeException {
    private final HttpStatus status = HttpStatus.CONFLICT;

    public InsufficientStockException(String message) {
        super(message);
    }

    public HttpStatus getStatus() {
        return status;
    }
}
