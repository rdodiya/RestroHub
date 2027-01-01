package com.restroly.qrmenu.security;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

class JwtTokenProviderTest {

  private static JwtTokenProvider withSecret(String secret) {
    JwtTokenProvider provider = new JwtTokenProvider();
    ReflectionTestUtils.setField(provider, "jwtSecret", secret);
    return provider;
  }

  @Test
  void startupFailsWithoutSecret() {
    assertThrows(IllegalStateException.class, () -> withSecret(null).init());
    assertThrows(IllegalStateException.class, () -> withSecret("  ").init());
  }

  @Test
  void startupFailsOnPublishedPlaceholderSecret() {
    // Placeholder that run_local.sh used to offer as its default.
    assertThrows(
        IllegalStateException.class,
        () -> withSecret("your-256-bit-secret-key-for-local-development-change-in-prod").init());
  }

  @Test
  void startupAcceptsAFreshSecret() {
    assertDoesNotThrow(() -> withSecret("a3f1c9e07b5d42e8a61f0c3b9d7e25f4a8c6b1e3d5f7092").init());
  }
}
