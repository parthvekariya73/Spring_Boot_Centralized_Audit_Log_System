package com.safephv.demo.service;

import com.safephv.audit.annotation.Auditable;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.Map;

@Service
@Auditable
public class OrderService {

    public Map<String, Object> createOrder(String customerId, String productId, int quantity) {
        // Business logic
        validateStock(productId, quantity);
        double totalPrice = calculatePrice(productId, quantity);

        Map<String, Object> result = new HashMap<>();
        result.put("orderId", "ORD-" + System.currentTimeMillis());
        result.put("status", "CONFIRMED");
        result.put("totalPrice", totalPrice);
        return result;
    }

    public void validateStock(String productId, int quantity) {
        if (quantity > 100) {
            throw new IllegalArgumentException("Requested quantity exceeds maximum stock limit of 100");
        }
    }

    public double calculatePrice(String productId, int quantity) {
        return 49.99 * quantity;
    }
}
