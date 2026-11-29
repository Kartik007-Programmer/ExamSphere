package com.examsphere.ai.Config;

import io.micrometer.core.instrument.config.validate.Validated;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtDecoders;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.util.Base64;

@Configuration
public class JwtConfig{
    @Bean
    SecretKey JwtSecretKey(@Value("${security.jwt.secret}") String secret){
        byte[] keybytes = secret.getBytes(StandardCharsets.UTF_8);
        if (keybytes.length < 32){
            throw new IllegalStateException("JWT secret must be at least 32 bytes");
        }
        return new SecretKeySpec(keybytes,"HmacSHA256");
    }

    @Bean
    JwtDecoder JwtDecoder(SecretKey JwtSecretKey, @Value("${security.jwt.issuer}") String issuer){
        NimbusJwtDecoder decoder = NimbusJwtDecoder
                .withSecretKey(JwtSecretKey)
                .build();
        decoder.setJwtValidator(JwtValidators.createDefaultWithIssuer(issuer));
        return decoder;
    }


}
