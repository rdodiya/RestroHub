package com.restroly.qrmenu.security;

import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import jakarta.annotation.PostConstruct;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Date;
import java.util.HexFormat;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import javax.crypto.SecretKey;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Component;

@Component
@Slf4j
public class JwtTokenProvider {

  @Value("${security.jwt.secret}")
  private String jwtSecret;

  @Value("${security.jwt.expiration}")
  private long jwtExpiration;

  @Value("${security.jwt.refresh-expiration:604800000}")
  private long refreshExpiration;

  private SecretKey key;

  /**
   * SHA-256 of secrets that were published in this repository (old config fallback, README,
   * scripts). Stored as hashes so the values are not repeated here.
   */
  private static final Set<String> KNOWN_DEFAULT_SECRET_HASHES =
      Set.of(
          "6d785958214de2d7b4866dd44600621c72d9e08c0208f22c2ac7b9b9f3b678d2",
          "d506af7743be6392becced4f45f3dc66fa8de2f4c85ee8e8f8854d79b141155f",
          "7b2e68d59006e4eac5ed5a63b13e69e75144a49937f54df80b61379d8e50a306",
          "06af6588f8dbf335e68ccd8794d8005ee2451f7174ea61818b0b6bddbfcecc20");

  @PostConstruct
  public void init() {
    if (jwtSecret == null || jwtSecret.isBlank()) {
      throw new IllegalStateException(
          "JWT secret must be configured via the JWT_SECRET environment variable.");
    }
    if (isKnownDefault(jwtSecret)) {
      throw new IllegalStateException(
          "JWT_SECRET is a published default value. Generate a new one (openssl rand -hex 32).");
    }
    this.key = Keys.hmacShaKeyFor(jwtSecret.getBytes(StandardCharsets.UTF_8));
  }

  static boolean isKnownDefault(String secret) {
    try {
      byte[] hash =
          MessageDigest.getInstance("SHA-256")
              .digest(secret.trim().getBytes(StandardCharsets.UTF_8));
      return KNOWN_DEFAULT_SECRET_HASHES.contains(HexFormat.of().formatHex(hash));
    } catch (NoSuchAlgorithmException e) {
      throw new IllegalStateException(e);
    }
  }

  public String generateToken(Authentication authentication) {
    UserDetails userDetails = (UserDetails) authentication.getPrincipal();
    return generateAccessToken(userDetails);
  }

  public String generateAccessToken(UserDetails userDetails) {
    Date now = new Date();
    Date expiryDate = new Date(now.getTime() + jwtExpiration);

    List<String> roles =
        userDetails.getAuthorities().stream()
            .map(GrantedAuthority::getAuthority)
            .collect(Collectors.toList());

    return Jwts.builder()
        .id(UUID.randomUUID().toString())
        .subject(userDetails.getUsername())
        .claim("roles", roles)
        .issuedAt(now)
        .expiration(expiryDate)
        .signWith(key)
        .compact();
  }

  public String generateRefreshToken(UserDetails userDetails) {
    Date now = new Date();
    Date expiryDate = new Date(now.getTime() + refreshExpiration);

    return Jwts.builder()
        .id(UUID.randomUUID().toString())
        .subject(userDetails.getUsername())
        .claim("type", "refresh")
        .issuedAt(now)
        .expiration(expiryDate)
        .signWith(key)
        .compact();
  }

  public String getUsernameFromToken(String token) {
    Claims claims = Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
    return claims.getSubject();
  }

  @SuppressWarnings("unchecked")
  public List<String> getRolesFromToken(String token) {
    Claims claims = Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
    return claims.get("roles", List.class);
  }

  public boolean validateToken(String token) {
    try {
      Jwts.parser().verifyWith(key).build().parseSignedClaims(token);
      return true;
    } catch (MalformedJwtException ex) {
      log.error("Invalid JWT token");
    } catch (ExpiredJwtException ex) {
      log.error("Expired JWT token");
    } catch (UnsupportedJwtException ex) {
      log.error("Unsupported JWT token");
    } catch (IllegalArgumentException ex) {
      log.error("JWT claims string is empty");
    }
    return false;
  }

  public boolean isRefreshToken(String token) {
    try {
      Claims claims = Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
      return "refresh".equals(claims.get("type", String.class));
    } catch (Exception ex) {
      return false;
    }
  }

  public long getExpirationInSeconds() {
    return jwtExpiration / 1000;
  }

  public long getRefreshExpirationInSeconds() {
    return refreshExpiration / 1000;
  }
}
