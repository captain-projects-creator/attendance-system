package com.example.attendance_system.security;

import io.jsonwebtoken.*;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import io.jsonwebtoken.security.WeakKeyException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.security.Key;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Date;

@Component
public class JwtUtils {

    private final Key key;
    private final long jwtExpirationMs;

    /**
     * Constructor accepts app.jwtSecret which can be:
     *  - a Base64-encoded key with >= 32 bytes when decoded (recommended), or
     *  - a passphrase (any length). If passphrase is short, we derive a 256-bit key via SHA-256.
     *
     * Keep secret out of VCS; use environment variables / secrets manager in production.
     */
    public JwtUtils(@Value("${app.jwtSecret}") String jwtSecret,
                    @Value("${app.jwtExpirationMs:86400000}") long jwtExpirationMs) {
        this.jwtExpirationMs = jwtExpirationMs;
        this.key = buildKeyFromSecret(jwtSecret);
    }

    private Key buildKeyFromSecret(String secret) {
        // Try decode as Base64 first (common recommended approach)
        try {
            byte[] decoded = Decoders.BASE64.decode(secret);
            if (decoded.length >= 32) { // 32 bytes = 256 bits for HS256
                return Keys.hmacShaKeyFor(decoded);
            }
            // if decoded but too short, fall through to derive a 256-bit key
        } catch (Exception e) {
            // not valid Base64 — we will treat "secret" as a passphrase below
        }

        // If we reached here, either secret wasn't valid Base64 or decoded array was too short.
        // Derive a 256-bit key deterministically from the provided secret using SHA-256.
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hashed = digest.digest(secret.getBytes(StandardCharsets.UTF_8)); // 32 bytes
            return Keys.hmacShaKeyFor(hashed);
        } catch (NoSuchAlgorithmException ex) {
            // SHA-256 always exists on standard JVMs; this is a safeguard.
            throw new IllegalStateException("SHA-256 MessageDigest not available", ex);
        } catch (WeakKeyException wk) {
            // If for some unexpected reason the derived key is considered weak, throw with guidance.
            throw new IllegalArgumentException("Provided JWT secret is too weak. Provide a Base64-encoded 256-bit+ key instead.", wk);
        }
    }

    public String generateToken(String username) {
        Date now = new Date();
        Date exp = new Date(now.getTime() + jwtExpirationMs);
        return Jwts.builder()
                .setSubject(username)
                .setIssuedAt(now)
                .setExpiration(exp)
                .signWith(key, SignatureAlgorithm.HS256)
                .compact();
    }

    public String getUsernameFromJwt(String token) {
        return Jwts.parserBuilder().setSigningKey(key).build()
                .parseClaimsJws(token).getBody().getSubject();
    }

    public boolean validateJwtToken(String authToken) {
        try {
            Jwts.parserBuilder().setSigningKey(key).build().parseClaimsJws(authToken);
            return true;
        } catch (JwtException e) {
            return false;
        }
    }
}
