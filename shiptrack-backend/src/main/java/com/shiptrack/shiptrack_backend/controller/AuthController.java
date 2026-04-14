package com.shiptrack.shiptrack_backend.controller;

import com.shiptrack.shiptrack_backend.model.User;
import com.shiptrack.shiptrack_backend.repository.UserRepository;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin
public class AuthController {

    private final UserRepository userRepository;

    public AuthController(UserRepository userRepository) {
        this.userRepository = userRepository;
    }


    @PostMapping("/register")
    public String register(@RequestBody User user) {

        Optional<User> existing = userRepository.findByUsername(user.getUsername());

        if (existing.isPresent()) {
            return "Username already exists";
        }

        userRepository.save(user);
        return "User registered successfully";
    }


    @PostMapping("/login")
    public Map<String, String> login(@RequestBody User user) {

        Optional<User> dbUser = userRepository.findByUsername(user.getUsername());

        if (dbUser.isEmpty()) {
            return Map.of("error", "User not found");
        }

        User existing = dbUser.get();

        if (existing.isBlocked()) {
            return Map.of("error", "User account is blocked");
        }

        if (!existing.getPassword().equals(user.getPassword())) {
            return Map.of("error", "Wrong password");
        }

        return Map.of(
                "message", "Login success",
                "username", existing.getUsername(),
                "role", existing.getRole()
        );
    }
}
