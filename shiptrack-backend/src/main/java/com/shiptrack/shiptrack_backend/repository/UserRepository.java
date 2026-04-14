package com.shiptrack.shiptrack_backend.repository;

import com.shiptrack.shiptrack_backend.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    List<User> findAllByOrderByUsernameAsc();
    Optional<User> findByUsername(String username);
}
