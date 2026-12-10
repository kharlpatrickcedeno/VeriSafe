// Owner: Luyao
package com.cituccs.verisafe.service.account;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Locale;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.mail.MailException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.cituccs.verisafe.config.AccountFeature;
import com.cituccs.verisafe.dto.account.AccountMessageDto;
import com.cituccs.verisafe.dto.account.ChangePasswordRequest;
import com.cituccs.verisafe.dto.account.ForgotPasswordRequest;
import com.cituccs.verisafe.dto.account.LoginRequest;
import com.cituccs.verisafe.dto.account.RegisterRequest;
import com.cituccs.verisafe.dto.account.ResetPasswordRequest;
import com.cituccs.verisafe.dto.account.UpdateProfileRequest;
import com.cituccs.verisafe.entity.account.PasswordResetToken;
import com.cituccs.verisafe.entity.common.Role;
import com.cituccs.verisafe.entity.common.User;
import com.cituccs.verisafe.exception.BadRequestException;
import com.cituccs.verisafe.exception.UnauthorizedException;
import com.cituccs.verisafe.repository.account.PasswordResetTokenRepository;
import com.cituccs.verisafe.repository.common.UserRepository;

@Service
@AccountFeature
public class AccountService {

    private static final Logger log = LoggerFactory.getLogger(AccountService.class);
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final String RESET_REQUEST_MESSAGE =
            "If an account exists for that email, reset instructions will be sent.";

    private final UserRepository userRepository;
    private final PasswordResetTokenRepository resetTokenRepository;
    private final PasswordHashService passwordHashService;
    private final PasswordResetEmailService resetEmailService;
    private final long resetTokenTtlMinutes;

    public AccountService(
            UserRepository userRepository,
            PasswordResetTokenRepository resetTokenRepository,
            PasswordHashService passwordHashService,
            PasswordResetEmailService resetEmailService,
            @Value("${verisafe.account.reset-token-ttl-minutes:30}") long resetTokenTtlMinutes) {
        if (resetTokenTtlMinutes < 1) {
            throw new IllegalArgumentException("Password reset token lifetime must be at least one minute.");
        }
        this.userRepository = userRepository;
        this.resetTokenRepository = resetTokenRepository;
        this.passwordHashService = passwordHashService;
        this.resetEmailService = resetEmailService;
        this.resetTokenTtlMinutes = resetTokenTtlMinutes;
    }

    /** Registers a campus-user account and stores only its salted password hash. */
    @Transactional
    public User register(RegisterRequest request) {
        String email = normalizeEmail(request.email());
        if (userRepository.findByEmail(email).isPresent()) {
            throw new BadRequestException("An account already exists for this email.");
        }

        User user = new User(request.name().trim(), email, Role.CAMPUS_USER);
        user.setPasswordHash(passwordHashService.encode(request.password()));
        return userRepository.save(user);
    }

    /** Verifies credentials and returns the matching account without exposing password data. */
    @Transactional(readOnly = true)
    public User authenticate(LoginRequest request) {
        User user = userRepository.findByEmail(normalizeEmail(request.email())).orElse(null);
        String hash = user == null ? null : user.getPasswordHash();
        boolean passwordMatches = passwordHashService.matches(request.password(), hash);
        if (!passwordMatches || user == null || user.getRole() == Role.ADMIN) {
            throw new UnauthorizedException("Invalid email or password.");
        }
        return user;
    }

    /** Changes the signed-in user's password after checking their current password. */
    @Transactional
    public void changePassword(User user, ChangePasswordRequest request) {
        if (!passwordHashService.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new BadRequestException("Current password is incorrect.");
        }
        if (passwordHashService.matches(request.newPassword(), user.getPasswordHash())) {
            throw new BadRequestException("New password must be different from the current password.");
        }

        user.setPasswordHash(passwordHashService.encode(request.newPassword()));
        userRepository.save(user);
        markOutstandingResetTokensUsed(user, LocalDateTime.now());
    }

    /** Updates the current user's display name and unique email address. */
    @Transactional
    public User updateProfile(User user, UpdateProfileRequest request) {
        String email = normalizeEmail(request.email());
        User existing = userRepository.findByEmail(email).orElse(null);
        if (existing != null && !existing.getUserId().equals(user.getUserId())) {
            throw new BadRequestException("An account already exists for this email.");
        }

        user.setName(request.name().trim());
        user.setEmail(email);
        return userRepository.save(user);
    }

    /** Creates and emails a one-time token without revealing whether the email is registered. */
    @Transactional
    public AccountMessageDto requestPasswordReset(ForgotPasswordRequest request) {
        boolean emailConfigured = resetEmailService.isConfigured();
        if (!emailConfigured && !resetEmailService.shouldLogResetLink()) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE, "Password reset email is not configured. Set MAIL_HOST and MAIL_FROM.");
        }

        User user = userRepository.findByEmail(normalizeEmail(request.email())).orElse(null);
        if (user == null) {
            return new AccountMessageDto(RESET_REQUEST_MESSAGE);
        }

        LocalDateTime now = LocalDateTime.now();
        markOutstandingResetTokensUsed(user, now);

        String rawToken = createResetToken();
        PasswordResetToken resetToken = new PasswordResetToken();
        resetToken.setUser(user);
        resetToken.setTokenHash(hashResetToken(rawToken));
        resetToken.setExpiresAt(now.plusMinutes(resetTokenTtlMinutes));
        resetTokenRepository.save(resetToken);

        if (!emailConfigured) {
            log.warn("Password reset email is not configured. Reset link for {}: {}",
                    user.getEmail(), resetEmailService.buildResetLink(rawToken));
            return new AccountMessageDto(RESET_REQUEST_MESSAGE);
        }

        try {
            resetEmailService.sendResetLink(user, rawToken);
        } catch (MailException e) {
            log.error("Password reset email delivery failed for user {}", user.getUserId(), e);
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Unable to deliver password reset email.");
        }

        return new AccountMessageDto(RESET_REQUEST_MESSAGE);
    }

    /** Replaces a password using a valid, unexpired, unused reset token. */
    @Transactional
    public void resetPassword(ResetPasswordRequest request) {
        LocalDateTime now = LocalDateTime.now();
        PasswordResetToken token = resetTokenRepository.findByTokenHashForUpdate(hashResetToken(request.token()))
                .filter(candidate -> candidate.getUsedAt() == null && candidate.getExpiresAt().isAfter(now))
                .orElseThrow(() -> new BadRequestException("Reset token is invalid or expired."));

        User user = token.getUser();
        user.setPasswordHash(passwordHashService.encode(request.password()));
        userRepository.save(user);
        markOutstandingResetTokensUsed(user, now);
    }

    private void markOutstandingResetTokensUsed(User user, LocalDateTime now) {
        for (PasswordResetToken token : resetTokenRepository.findByUser(user)) {
            if (token.getUsedAt() == null) {
                token.setUsedAt(now);
            }
        }
    }

    private static String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private static String createResetToken() {
        byte[] tokenBytes = new byte[32];
        SECURE_RANDOM.nextBytes(tokenBytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(tokenBytes);
    }

    private static String hashResetToken(String rawToken) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest(rawToken.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("The SHA-256 algorithm is unavailable.", e);
        }
    }
}
