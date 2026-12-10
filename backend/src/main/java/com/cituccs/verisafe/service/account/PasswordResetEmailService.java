// Owner: Luyao
package com.cituccs.verisafe.service.account;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.MailSender;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;

import com.cituccs.verisafe.config.AccountFeature;
import com.cituccs.verisafe.entity.common.User;

@Service
@AccountFeature
public class PasswordResetEmailService {

    private final MailSender mailSender;
    private final String smtpHost;
    private final String fromAddress;
    private final String frontendUrl;
    private final long resetTokenTtlMinutes;
    private final boolean logResetLink;

    public PasswordResetEmailService(
            ObjectProvider<MailSender> mailSenderProvider,
            @Value("${spring.mail.host:}") String smtpHost,
            @Value("${verisafe.account.mail-from:}") String fromAddress,
            @Value("${verisafe.account.frontend-url:http://localhost:5173}") String frontendUrl,
            @Value("${verisafe.account.reset-token-ttl-minutes:30}") long resetTokenTtlMinutes,
            @Value("${verisafe.account.log-reset-link:true}") boolean logResetLink) {
        this.mailSender = mailSenderProvider.getIfAvailable();
        this.smtpHost = smtpHost;
        this.fromAddress = fromAddress;
        this.frontendUrl = frontendUrl.replaceAll("/+$", "");
        this.resetTokenTtlMinutes = resetTokenTtlMinutes;
        this.logResetLink = logResetLink;
    }

    boolean isConfigured() {
        return mailSender != null && StringUtils.hasText(smtpHost) && StringUtils.hasText(fromAddress);
    }

    /** When SMTP is unavailable, the reset link can be written to the backend log for local demos. */
    boolean shouldLogResetLink() {
        return logResetLink;
    }

    /** Builds the one-time link the account owner opens to choose a new password. */
    String buildResetLink(String rawToken) {
        return frontendUrl + "/forgot-password?token="
                + URLEncoder.encode(rawToken, StandardCharsets.UTF_8);
    }

    /** Sends a one-time password reset link to the account owner. */
    void sendResetLink(User user, String rawToken) {
        if (!isConfigured()) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE, "Password reset email is not configured. Set MAIL_HOST and MAIL_FROM.");
        }

        String link = buildResetLink(rawToken);
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(fromAddress);
        message.setTo(user.getEmail());
        message.setSubject("Reset your VeriSafe password");
        message.setText("Use this one-time link to reset your VeriSafe password:\n\n"
                + link + "\n\nThis link expires in " + resetTokenTtlMinutes
                + " minutes. If you did not request a reset, you can ignore this email.");
        mailSender.send(message);
    }
}
