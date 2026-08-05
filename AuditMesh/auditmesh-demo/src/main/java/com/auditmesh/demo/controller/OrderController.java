package com.auditmesh.demo.controller;

import com.auditmesh.demo.service.OrderService;
import com.auditmesh.starter.annotation.Auditable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/orders")
@Auditable
public class OrderController {

    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> createOrder(
            @RequestParam String customerId,
            @RequestParam String productId,
            @RequestParam int quantity) {
        return ResponseEntity.ok(orderService.processOrder(customerId, productId, quantity));
    }
}
