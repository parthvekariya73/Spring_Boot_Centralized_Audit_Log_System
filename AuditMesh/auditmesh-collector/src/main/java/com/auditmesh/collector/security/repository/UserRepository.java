package com.auditmesh.collector.security.repository;

import com.auditmesh.collector.security.entity.UserEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<UserEntity, Long> {

    Optional<UserEntity> findByUsernameAndStatus(String username, Integer status);

    Optional<UserEntity> findByUsername(String username);

    boolean existsByUsername(String username);

    @Modifying
    @Query("UPDATE UserEntity u SET u.lastLogin = :now WHERE u.userId = :userId")
    void updateLastLogin(@Param("userId") Long userId, @Param("now") Instant now);
}
