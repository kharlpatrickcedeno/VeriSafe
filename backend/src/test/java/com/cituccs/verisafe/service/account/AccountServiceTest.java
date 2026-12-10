package com.cituccs.verisafe.service.account;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import com.cituccs.verisafe.dto.account.ForgotPasswordRequest;
import com.cituccs.verisafe.dto.account.LoginRequest;
import com.cituccs.verisafe.entity.account.PasswordResetToken;
import com.cituccs.verisafe.entity.common.Role;
import com.cituccs.verisafe.entity.common.User;
import com.cituccs.verisafe.exception.UnauthorizedException;
import com.cituccs.verisafe.repository.account.PasswordResetTokenRepository;
import com.cituccs.verisafe.repository.common.UserRepository;

class AccountServiceTest {

    @Test
    void resetRequestStoresOnlyATokenHashAndEmailsTheRawToken() {
        UserRepository userRepository = org.mockito.Mockito.mock(UserRepository.class);
        PasswordResetTokenRepository tokenRepository = org.mockito.Mockito.mock(PasswordResetTokenRepository.class);
        PasswordHashService passwordHashService = org.mockito.Mockito.mock(PasswordHashService.class);
        PasswordResetEmailService emailService = org.mockito.Mockito.mock(PasswordResetEmailService.class);
        User user = new User("Test User", "person@example.test", Role.CAMPUS_USER);
        PasswordResetToken oldToken = new PasswordResetToken();
        oldToken.setUser(user);
        LocalDateTime beforeRequest = LocalDateTime.now();

        when(emailService.isConfigured()).thenReturn(true);
        when(userRepository.findByEmail("person@example.test")).thenReturn(Optional.of(user));
        when(tokenRepository.findByUser(user)).thenReturn(List.of(oldToken));
        when(tokenRepository.save(any(PasswordResetToken.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        AccountService service = new AccountService(
                userRepository, tokenRepository, passwordHashService, emailService, 30);
        var response = service.requestPasswordReset(new ForgotPasswordRequest(" Person@Example.Test "));

        ArgumentCaptor<PasswordResetToken> storedToken = ArgumentCaptor.forClass(PasswordResetToken.class);
        ArgumentCaptor<String> emailedToken = ArgumentCaptor.forClass(String.class);
        verify(tokenRepository).save(storedToken.capture());
        verify(emailService).sendResetLink(eq(user), emailedToken.capture());

        String rawToken = emailedToken.getValue();
        assertThat(rawToken).matches("[A-Za-z0-9_-]{43}");
        assertThat(storedToken.getValue().getTokenHash()).hasSize(64).isNotEqualTo(rawToken);
        assertThat(storedToken.getValue().getExpiresAt())
                .isAfter(beforeRequest.plusMinutes(29))
                .isBefore(beforeRequest.plusMinutes(31));
        assertThat(oldToken.getUsedAt()).isNotNull();
        assertThat(response.message())
                .isEqualTo("If an account exists for that email, reset instructions will be sent.");
    }

    @Test
    void unknownEmailGetsTheSameResetResponseWithoutCreatingAToken() {
        UserRepository userRepository = org.mockito.Mockito.mock(UserRepository.class);
        PasswordResetTokenRepository tokenRepository = org.mockito.Mockito.mock(PasswordResetTokenRepository.class);
        PasswordResetEmailService emailService = org.mockito.Mockito.mock(PasswordResetEmailService.class);
        when(emailService.isConfigured()).thenReturn(true);
        when(userRepository.findByEmail("unknown@example.test")).thenReturn(Optional.empty());

        AccountService service = new AccountService(
                userRepository,
                tokenRepository,
                org.mockito.Mockito.mock(PasswordHashService.class),
                emailService,
                30);

        var response = service.requestPasswordReset(new ForgotPasswordRequest("unknown@example.test"));

        assertThat(response.message())
                .isEqualTo("If an account exists for that email, reset instructions will be sent.");
        verify(tokenRepository, never()).save(any(PasswordResetToken.class));
        verify(emailService, never()).sendResetLink(any(), any());
    }

    @Test
    void missingSmtpConfigurationReturnsServiceUnavailableBeforeLookingUpEmail() {
        UserRepository userRepository = org.mockito.Mockito.mock(UserRepository.class);
        PasswordResetEmailService emailService = org.mockito.Mockito.mock(PasswordResetEmailService.class);
        when(emailService.isConfigured()).thenReturn(false);
        when(emailService.shouldLogResetLink()).thenReturn(false);
        AccountService service = new AccountService(
                userRepository,
                org.mockito.Mockito.mock(PasswordResetTokenRepository.class),
                org.mockito.Mockito.mock(PasswordHashService.class),
                emailService,
                30);

        assertThatThrownBy(() -> service.requestPasswordReset(new ForgotPasswordRequest("person@example.test")))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(error -> ((ResponseStatusException) error).getStatusCode())
                .isEqualTo(HttpStatus.SERVICE_UNAVAILABLE);
        verify(userRepository, never()).findByEmail(any());
    }

    @Test
    void missingSmtpConfigurationLogsTheResetLinkForLocalDevelopment() {
        UserRepository userRepository = org.mockito.Mockito.mock(UserRepository.class);
        PasswordResetTokenRepository tokenRepository = org.mockito.Mockito.mock(PasswordResetTokenRepository.class);
        PasswordResetEmailService emailService = org.mockito.Mockito.mock(PasswordResetEmailService.class);
        User user = new User("Test User", "person@example.test", Role.CAMPUS_USER);
        when(emailService.isConfigured()).thenReturn(false);
        when(emailService.shouldLogResetLink()).thenReturn(true);
        when(emailService.buildResetLink(any())).thenReturn("http://localhost:5173/forgot-password?token=raw");
        when(userRepository.findByEmail("person@example.test")).thenReturn(Optional.of(user));
        when(tokenRepository.findByUser(user)).thenReturn(List.of());
        when(tokenRepository.save(any(PasswordResetToken.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        AccountService service = new AccountService(
                userRepository,
                tokenRepository,
                org.mockito.Mockito.mock(PasswordHashService.class),
                emailService,
                30);

        var response = service.requestPasswordReset(new ForgotPasswordRequest("person@example.test"));

        assertThat(response.message())
                .isEqualTo("If an account exists for that email, reset instructions will be sent.");
        verify(tokenRepository).save(any(PasswordResetToken.class));
        verify(emailService).buildResetLink(any());
        verify(emailService, never()).sendResetLink(any(), any());
    }

    @Test
    void adminAccountsCannotUseTheCampusAndSecurityLoginFlow() {
        UserRepository userRepository = org.mockito.Mockito.mock(UserRepository.class);
        PasswordHashService passwordHashService = org.mockito.Mockito.mock(PasswordHashService.class);
        PasswordResetEmailService emailService = org.mockito.Mockito.mock(PasswordResetEmailService.class);
        User admin = new User("Admin User", "admin@example.test", Role.ADMIN);
        admin.setPasswordHash("stored-hash");
        when(userRepository.findByEmail("admin@example.test")).thenReturn(Optional.of(admin));
        when(passwordHashService.matches("correct-password", "stored-hash")).thenReturn(true);
        AccountService service = new AccountService(
                userRepository,
                org.mockito.Mockito.mock(PasswordResetTokenRepository.class),
                passwordHashService,
                emailService,
                30);

        assertThatThrownBy(() -> service.authenticate(new LoginRequest("admin@example.test", "correct-password")))
                .isInstanceOf(UnauthorizedException.class);
    }
}
