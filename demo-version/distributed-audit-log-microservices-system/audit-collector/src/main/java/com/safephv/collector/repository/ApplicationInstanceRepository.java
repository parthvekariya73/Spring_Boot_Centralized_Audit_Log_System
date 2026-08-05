package com.safephv.collector.repository;

import com.safephv.collector.entity.ApplicationInstanceEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ApplicationInstanceRepository extends JpaRepository<ApplicationInstanceEntity, String> {
}
