package com.cituccs.verisafe.service.account;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.support.StaticListableBeanFactory;
import org.springframework.mail.MailSender;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.web.server.ResponseStatusException;

import com.cituccs.verisafe.entity.common.Role;
import com.cituccs.verisafe.entity.common.User;

class PasswordResetEmailServiceTest {

    @Test
    void sendsAResetLinkToTheAccountEmail() {
        MailSender mailSender = mock(MailSender.class);
        PasswordResetEmailService service = new PasswordResetEmailService(
                available(mailSender), "smtp.example.test", "no-reply@example.test", "https://verisafe.example/", 45, false);
        User user = new User("Test User", "user@example.test", Role.CAMPUS_USER);

        service.sendResetLink(user, "reset-token");

        ArgumentCaptor<SimpleMailMessage> message = ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(mailSender).send(message.capture());
        assertThat(message.getValue().getFrom()).isEqualTo("no-reply@example.test");
        assertThat(message.getValue().getTo()).containsExactly("user@example.test");
        assertThat(message.getValue().getText())
                .contains("https://verisafe.example/forgot-password?token=reset-token")
                .contains("45 minutes");
    }

    @Test
    void reportsMissingSmtpConfigurationInsteadOfSilentlyDroppingTheResetEmail() {
        PasswordResetEmailService service = new PasswordResetEmailService(
                available(mock(MailSender.class)), "", "", "http://localhost:5173", 30, false);
        User user = new User("Test User", "user@example.test", Role.CAMPUS_USER);

        assertThatThrownBy(() -> service.sendResetLink(user, "reset-token"))
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("MAIL_HOST");
    }

    @Test
    void buildsTheSameResetLinkForEmailAndForLocalLogging() {
        PasswordResetEmailService service = new PasswordResetEmailService(
                available(mock(MailSender.class)), "", "", "https://verisafe.example/", 30, true);

        assertThat(service.shouldLogResetLink()).isTrue();
        assertThat(service.buildResetLink("token with spaces"))
                .isEqualTo("https://verisafe.example/forgot-password?token=token+with+spaces");
    }

    private static ObjectProvider<MailSender> available(MailSender mailSender) {
        StaticListableBeanFactory beanFactory = new StaticListableBeanFactory();
        beanFactory.addBean("mailSender", mailSender);
        return beanFactory.getBeanProvider(MailSender.class);
    }
}
