package com.auditmesh.demo.service;

import com.auditmesh.starter.annotation.AuditableClass;
import com.auditmesh.starter.annotation.FunctionType;
import com.auditmesh.starter.annotation.NotAuditableFunction;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.Map;
import java.util.Random;

@Service
@AuditableClass(functionType = FunctionType.SERVICE, businessContext = "ORDER_CORE_SERVICE")
public class OrderService {

    public Map<String, Object> processOrder(String customerId, String productId, int quantity) {
        double price = fetchProductPrice(productId);
        double total = price * quantity;

        String orderId = "ORD-" + Math.abs(new Random().nextLong());

        Map<String, Object> result = new HashMap<>();
        result.put("orderId", orderId);
        result.put("customerId", customerId);
        result.put("totalPrice", total);
        result.put("status", "CONFIRMED");
        return result;
    }

    public Map<String, Object> getOrderDetails(String orderId) {
        Map<String, Object> result = new HashMap<>();
        result.put("orderId", orderId);
        result.put("status", "SHIPPED");
        result.put("trackingNumber", "TRK-998877");
        return result;
    }

    @NotAuditableFunction(reason = "Internal pricing calculation - noisy helper method excluded from audit")
    public double fetchProductPrice(String productId) {
        return 49.99;
    }
}
