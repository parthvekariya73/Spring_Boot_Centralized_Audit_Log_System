package com.auditmesh.demo.service;

import com.auditmesh.starter.annotation.Auditable;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.Map;
import java.util.Random;

@Service
@Auditable
public class OrderService {

    public Map<String, Object> processOrder(String customerId, String productId, int quantity) {
        double price = fetchProductPrice(productId);
        double total = price * quantity;

        String orderId = "ORD-" + Math.abs(new Random().nextLong());

        Map<String, Object> result = new HashMap<>();
        result.put("orderId", orderId);
        result.put("totalPrice", total);
        result.put("status", "CONFIRMED");
        return result;
    }

    public double fetchProductPrice(String productId) {
        return 49.99;
    }
}
