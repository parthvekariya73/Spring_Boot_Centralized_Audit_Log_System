package com.auditmesh.demo.controller;

import com.auditmesh.demo.service.OrderService;
import com.auditmesh.starter.annotation.AuditableClass;
import com.auditmesh.starter.annotation.BusinessRequest;
import com.auditmesh.starter.annotation.FunctionType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/orders")
@AuditableClass(functionType = FunctionType.CONTROLLER, businessContext = "ORDER_MANAGEMENT")
public class OrderController {

    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @PostMapping
    @BusinessRequest("CREATE_ORDER_TRANSACTION")
    public ResponseEntity<Map<String, Object>> createOrder(
            @RequestParam("customerId") String customerId,
            @RequestParam("productId") String productId,
            @RequestParam("quantity") int quantity) {
        return ResponseEntity.ok(orderService.processOrder(customerId, productId, quantity));
    }

    @GetMapping("/{orderId}")
    public ResponseEntity<Map<String, Object>> getOrder(
            @PathVariable("orderId") String orderId) {
        return ResponseEntity.ok(orderService.getOrderDetails(orderId));
    }
}
