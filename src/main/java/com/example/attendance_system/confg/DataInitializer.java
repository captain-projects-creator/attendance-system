package com.example.attendance_system.confg;

import com.example.attendance_system.model.User;
import com.example.attendance_system.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class DataInitializer {

    @Bean
    CommandLineRunner initAdmin(UserRepository userRepository, PasswordEncoder encoder) {
        return args -> {
            // create admin only if username 'admin' is not already present
            if (userRepository.findByUsername("admin").isEmpty()) {
                User admin = new User();
                admin.setUsername("admin");
                admin.setPassword(encoder.encode("admin@123")); // encoded password
                admin.setRole("ROLE_ADMIN");
                admin.setEnabled(true); // set enabled if your entity has an enabled field
                userRepository.save(admin);
                System.out.println("✅ Admin user created (username=admin, password=admin@123)");
            } else {
                System.out.println("ℹ️ Admin user already exists, skipping creation.");
            }
        };
    }
}
