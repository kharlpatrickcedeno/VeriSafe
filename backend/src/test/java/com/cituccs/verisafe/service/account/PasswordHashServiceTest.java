package com.cituccs.verisafe.service.account;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class PasswordHashServiceTest {

    @Test
    void hashesPasswordsAndRejectsMismatches() {
        PasswordHashService service = new PasswordHashService();
        String hash = service.encode("PasswordForTest123");

        assertThat(hash).startsWith("pbkdf2-sha256$");
        assertThat(hash).doesNotContain("PasswordForTest123");
        assertThat(service.matches("PasswordForTest123", hash)).isTrue();
        assertThat(service.matches("WrongPassword123", hash)).isFalse();
        assertThat(service.matches("PasswordForTest123", null)).isFalse();
    }
}
