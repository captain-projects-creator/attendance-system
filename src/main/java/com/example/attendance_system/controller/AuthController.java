package com.example.attendance_system.controller;

import com.example.attendance_system.model.User;
import com.example.attendance_system.payload.JwtResponse;
import com.example.attendance_system.payload.LoginRequest;
import com.example.attendance_system.payload.RegisterRequest;
import com.example.attendance_system.repository.UserRepository;
import com.example.attendance_system.security.JwtUtils;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;               // <-- import
import org.springframework.security.core.AuthenticationException; // <-- import
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Optional;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "*")
public class AuthController {

    private final AuthenticationManager authManager;
    private final UserRepository userRepo;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtils jwtUtils;

    public AuthController(AuthenticationManager authManager,
                          UserRepository userRepo,
                          PasswordEncoder passwordEncoder,
                          JwtUtils jwtUtils) {
        this.authManager = authManager;
        this.userRepo = userRepo;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtils = jwtUtils;
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody RegisterRequest req) {
        if (req.getUsername() == null || req.getPassword() == null) {
            return ResponseEntity.badRequest().body("username and password required");
        }
        if (userRepo.existsByUsername(req.getUsername())) {
            return ResponseEntity.badRequest().body("Username already taken");
        }
        User u = new User();
        u.setUsername(req.getUsername());
        u.setPassword(passwordEncoder.encode(req.getPassword()));
        u.setFullName(req.getFullName());
        u.setRole("ROLE_USER");
        u.setEnabled(true);
        userRepo.save(u);
        return ResponseEntity.ok("User registered");
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest req) {
        try {
            // attempt authentication (this will throw AuthenticationException on failure)
            Authentication auth = authManager.authenticate(
                    new UsernamePasswordAuthenticationToken(req.getUsername(), req.getPassword())
            );

            // if successful, issue JWT
            String jwt = jwtUtils.generateToken(req.getUsername());

            Optional<User> maybeUser = userRepo.findByUsername(req.getUsername());
            if (maybeUser.isEmpty()) {
                // This should not happen because authentication succeeded, but handle gracefully
                return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body("User record not found");
            }
            User user = maybeUser.get();
            JwtResponse response = new JwtResponse(jwt, user.getUsername(), user.getRole());
            return ResponseEntity.ok(response);

        } catch (AuthenticationException ex) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Invalid username/password");
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body("Login error: " + ex.getMessage());
        }
    }
}