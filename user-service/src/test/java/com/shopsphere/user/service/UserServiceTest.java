package com.shopsphere.user.service;

import com.shopsphere.user.dto.AuthResponse;
import com.shopsphere.user.dto.LoginRequest;
import com.shopsphere.user.dto.RegisterRequest;
import com.shopsphere.user.entity.User;
import com.shopsphere.user.exception.ApiException;
import com.shopsphere.user.repository.UserRepository;
import com.shopsphere.user.security.JwtService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtService jwtService;

    @InjectMocks
    private UserService userService;

    @Test
    void register_ShouldCreateUserAndReturnToken() {
        RegisterRequest req = new RegisterRequest();
        req.setFullName("Jane Doe");
        req.setEmail("jane@shopsphere.com");
        req.setPassword("secret123");

        when(userRepository.existsByEmail("jane@shopsphere.com")).thenReturn(false);
        when(passwordEncoder.encode("secret123")).thenReturn("encoded-pass");
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(1L);
            return u;
        });
        when(jwtService.generateToken(any(User.class))).thenReturn("mock-jwt");

        AuthResponse response = userService.register(req);

        assertEquals("mock-jwt", response.getToken());
        assertEquals("jane@shopsphere.com", response.getUser().getEmail());
        verify(userRepository).save(any(User.class));
    }

    @Test
    void login_WithInvalidPassword_ShouldThrowUnauthorized() {
        User user = new User();
        user.setEmail("jane@shopsphere.com");
        user.setPassword("encoded");

        LoginRequest req = new LoginRequest();
        req.setEmail("jane@shopsphere.com");
        req.setPassword("wrong");

        when(userRepository.findByEmail("jane@shopsphere.com")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("wrong", "encoded")).thenReturn(false);

        assertThrows(ApiException.class, () -> userService.login(req));
    }
}
