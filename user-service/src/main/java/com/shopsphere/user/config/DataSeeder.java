package com.shopsphere.user.config;

import com.shopsphere.user.entity.User;
import com.shopsphere.user.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class DataSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public DataSeeder(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        if (!userRepository.existsByEmail("admin@shopsphere.com")) {
            User admin = new User();
            admin.setFullName("ShopSphere Admin");
            admin.setEmail("admin@shopsphere.com");
            admin.setPassword(passwordEncoder.encode("admin123"));
            admin.setPhone("+1-555-0100");
            admin.setAddress("100 Commerce Blvd, San Francisco, CA");
            admin.setRole("ROLE_ADMIN");
            userRepository.save(admin);
        }

        if (!userRepository.existsByEmail("john@shopsphere.com")) {
            User customer = new User();
            customer.setFullName("John Doe");
            customer.setEmail("john@shopsphere.com");
            customer.setPassword(passwordEncoder.encode("password123"));
            customer.setPhone("+1-555-0199");
            customer.setAddress("42 Market Street, Austin, TX");
            customer.setRole("ROLE_USER");
            userRepository.save(customer);
        }
    }
}
