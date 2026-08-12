package com.auditmesh.demo;

import com.auditmesh.starter.annotation.EnableAuditMesh;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
@EnableAuditMesh
public class AuditMeshDemoApplication {
    public static void main(String[] args) {
        SpringApplication.run(AuditMeshDemoApplication.class, args);
    }
}
