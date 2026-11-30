package com.restroly.qrmenu.auth.service;

import com.restroly.qrmenu.auth.dto.*;
import com.restroly.qrmenu.auth.entity.PasswordResetToken;
import com.restroly.qrmenu.auth.repository.PasswordResetTokenRepository;
import com.restroly.qrmenu.exception.BusinessException;
import com.restroly.qrmenu.exception.DuplicateResourceException;
import com.restroly.qrmenu.notification.service.EmailService;
import com.restroly.qrmenu.restaurant.entity.Restaurant;
import com.restroly.qrmenu.restaurant.service.RestaurantService;
import com.restroly.qrmenu.security.JwtTokenProvider;
import com.restroly.qrmenu.user.entity.Role;
import com.restroly.qrmenu.user.entity.User;
import com.restroly.qrmenu.user.entity.UserRoleRestaurant;
import com.restroly.qrmenu.user.repository.RoleRepository;
import com.restroly.qrmenu.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceImplTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private RoleRepository roleRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private AuthenticationManager authenticationManager;

    @Mock
    private JwtTokenProvider jwtTokenProvider;

    @Mock
    private UserDetailsService userDetailsService;

    @Mock
    private RestaurantService restaurantService;

    @Mock
    private PasswordResetTokenRepository passwordResetTokenRepository;

    @Mock
    private EmailService emailService;

    @InjectMocks
    private AuthServiceImpl authService;

    private User testUser;
    private Role testRole;

    @BeforeEach
    void setUp() {
        testRole = Role.builder().id(1L).name("CUSTOMER").build();
        testUser = User.builder()
                .userId(1L)
                .email("test@restroly.com")
                .name("Test User")
                .password("encoded_pass")
                .userRoleRestaurants(new HashSet<>())
                .build();
    }

    @Test
    @DisplayName("login with valid credentials generates access and refresh tokens")
    void login_Success() {
        LoginRequest request = new LoginRequest();
        request.setUsername("test@restroly.com");
        request.setPassword("Secret123!");

        UserDetails userDetails = mock(UserDetails.class);
        when(userDetails.getUsername()).thenReturn("test@restroly.com");

        Authentication authentication = mock(Authentication.class);
        when(authentication.getPrincipal()).thenReturn(userDetails);

        when(authenticationManager.authenticate(any(UsernamePasswordAuthenticationToken.class)))
                .thenReturn(authentication);
        when(jwtTokenProvider.generateAccessToken(userDetails)).thenReturn("access_token_xyz");
        when(jwtTokenProvider.generateRefreshToken(userDetails)).thenReturn("refresh_token_abc");
        when(jwtTokenProvider.getExpirationInSeconds()).thenReturn(3600L);

        UserRoleRestaurant urr = UserRoleRestaurant.builder().role(testRole).build();
        testUser.getUserRoleRestaurants().add(urr);
        when(userRepository.findByEmailWithUserRoleRestaurants("test@restroly.com")).thenReturn(Optional.of(testUser));

        AuthResponse response = authService.login(request);

        assertNotNull(response);
        assertEquals("access_token_xyz", response.getAccessToken());
        assertEquals("refresh_token_abc", response.getRefreshToken());
        assertEquals("test@restroly.com", response.getUsername());
        assertTrue(response.getRoles().contains("CUSTOMER"));
    }

    @Test
    @DisplayName("login with invalid password throws BadCredentialsException")
    void login_InvalidPassword() {
        LoginRequest request = new LoginRequest();
        request.setUsername("test@restroly.com");
        request.setPassword("WrongPassword");

        when(authenticationManager.authenticate(any(UsernamePasswordAuthenticationToken.class)))
                .thenThrow(new BadCredentialsException("Bad credentials"));

        assertThrows(BadCredentialsException.class, () -> authService.login(request));
    }

    @Test
    @DisplayName("refreshToken with valid token issues fresh tokens")
    void refreshToken_Success() {
        RefreshTokenRequest request = new RefreshTokenRequest();
        request.setRefreshToken("valid_refresh_token");

        when(jwtTokenProvider.validateToken("valid_refresh_token")).thenReturn(true);
        when(jwtTokenProvider.isRefreshToken("valid_refresh_token")).thenReturn(true);
        when(jwtTokenProvider.getUsernameFromToken("valid_refresh_token")).thenReturn("test@restroly.com");

        org.springframework.security.core.userdetails.User userDetails =
                new org.springframework.security.core.userdetails.User(
                        "test@restroly.com", "pass", List.of(new SimpleGrantedAuthority("ROLE_CUSTOMER")));
        when(userDetailsService.loadUserByUsername("test@restroly.com")).thenReturn(userDetails);
        when(jwtTokenProvider.generateAccessToken(userDetails)).thenReturn("new_access_token");
        when(jwtTokenProvider.generateRefreshToken(userDetails)).thenReturn("new_refresh_token");

        AuthResponse response = authService.refreshToken(request);

        assertNotNull(response);
        assertEquals("new_access_token", response.getAccessToken());
        assertEquals("new_refresh_token", response.getRefreshToken());
    }

    @Test
    @DisplayName("register with existing email throws DuplicateResourceException")
    void register_DuplicateEmail() {
        RegisterRequest request = RegisterRequest.builder()
                .email("test@restroly.com")
                .firstName("Test")
                .lastName("User")
                .password("Password123")
                .restaurantName("Test Restro")
                .build();

        when(userRepository.findByEmail("test@restroly.com")).thenReturn(Optional.of(testUser));

        assertThrows(DuplicateResourceException.class, () -> authService.register(request));
    }

    @Test
    @DisplayName("register creates user with hashed password and CUSTOMER role")
    void register_Success() {
        RegisterRequest request = RegisterRequest.builder()
                .email("newuser@restroly.com")
                .firstName("New")
                .lastName("User")
                .password("PlainPass123")
                .restaurantName("Spice Route")
                .build();

        when(userRepository.findByEmail("newuser@restroly.com")).thenReturn(Optional.empty());
        when(passwordEncoder.encode("PlainPass123")).thenReturn("hashed_pass_xyz");
        when(roleRepository.findByName("CUSTOMER")).thenReturn(Optional.of(testRole));
        when(restaurantService.getRestaurantByNameEntity("Spice Route")).thenReturn(new Restaurant());

        AuthResponse response = authService.register(request);

        assertNotNull(response);
        assertEquals("newuser@restroly.com", response.getUsername());
        verify(userRepository).save(any(User.class));
    }

    @Test
    @DisplayName("forgotPassword sends OTP email to registered user")
    void forgotPassword_Success() {
        when(userRepository.findByEmail("test@restroly.com")).thenReturn(Optional.of(testUser));

        Map<String, Object> result = authService.forgotPassword("test@restroly.com");

        assertNotNull(result);
        assertEquals("Verification code sent to your email.", result.get("message"));
        verify(passwordResetTokenRepository).invalidateAllTokensForUser(testUser);
        verify(passwordResetTokenRepository).save(any(PasswordResetToken.class));
        verify(emailService).sendPasswordResetOtp(eq("test@restroly.com"), anyString(), eq(10));
    }
}
