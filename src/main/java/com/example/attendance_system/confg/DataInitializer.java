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
            if (userRepository.findByUsername("admin").isEmpty()) {
                User admin = new User();
                admin.setUsername("adminn");
                admin.setPassword(encoder.encode("admin@123")); // Password: admin123
                admin.setRole("ROLE_ADMIN");
                userRepository.save(admin);
                System.out.println("✅ Admin user created (username=admin, password=admin123)");
            }
        };
    }
}
