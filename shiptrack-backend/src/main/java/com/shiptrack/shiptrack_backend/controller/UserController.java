package com.shiptrack.shiptrack_backend.controller;

import com.shiptrack.shiptrack_backend.dto.UserStatusUpdateRequest;
import com.shiptrack.shiptrack_backend.model.User;
import com.shiptrack.shiptrack_backend.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/users")
@CrossOrigin(origins = "http://localhost:5173")
public class UserController {

    private final UserRepository userRepository;

    public UserController(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @GetMapping
    public List<User> getUsers() {
        return userRepository.findAllByOrderByUsernameAsc();
    }

    @PutMapping("/{id}/status")
    public User updateUserStatus(@PathVariable Long id, @RequestBody UserStatusUpdateRequest request) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        user.setBlocked(request.isBlocked());
        return userRepository.save(user);
    }
}
