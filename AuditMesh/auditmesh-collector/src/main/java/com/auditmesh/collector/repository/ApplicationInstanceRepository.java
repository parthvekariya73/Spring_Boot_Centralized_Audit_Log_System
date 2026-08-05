package com.auditmesh.collector.repository;

import com.auditmesh.collector.entity.ApplicationInstanceEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ApplicationInstanceRepository extends JpaRepository<ApplicationInstanceEntity, String> {
}
