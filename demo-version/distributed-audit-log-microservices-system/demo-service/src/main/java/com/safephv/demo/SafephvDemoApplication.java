package com.safephv.demo;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.ComponentScan;

@SpringBootApplication
@ComponentScan(basePackages = {"com.safephv.demo", "com.safephv.audit"})
public class SafephvDemoApplication {
    public static void main(String[] args) {
        SpringApplication.run(SafephvDemoApplication.class, args);
    }
}
