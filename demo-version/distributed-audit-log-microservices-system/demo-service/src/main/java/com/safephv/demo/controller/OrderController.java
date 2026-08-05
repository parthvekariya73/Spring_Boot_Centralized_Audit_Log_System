package com.safephv.demo.controller;

import com.safephv.audit.annotation.Auditable;
import com.safephv.demo.service.OrderService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/orders")
@Auditable
public class OrderController {

    private final OrderService orderService;

    @Autowired
    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> placeOrder(
            @RequestParam String customerId,
            @RequestParam String productId,
            @RequestParam int quantity) {

        Map<String, Object> response = orderService.createOrder(customerId, productId, quantity);
        return ResponseEntity.ok(response);
    }
}
