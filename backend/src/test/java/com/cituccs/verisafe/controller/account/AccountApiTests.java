package com.cituccs.verisafe.controller.account;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import com.cituccs.verisafe.dto.account.LoginRequest;
import com.cituccs.verisafe.dto.account.RegisterRequest;
import com.cituccs.verisafe.dto.account.ResetPasswordRequest;
import com.cituccs.verisafe.dto.account.UpdateProfileRequest;
import com.cituccs.verisafe.entity.account.PasswordResetToken;
import com.cituccs.verisafe.entity.common.Role;
import com.cituccs.verisafe.entity.common.User;
import com.cituccs.verisafe.repository.account.PasswordResetTokenRepository;
import com.cituccs.verisafe.repository.common.UserRepository;
import com.cituccs.verisafe.seed.common.UserSeeder;
import com.cituccs.verisafe.service.account.PasswordHashService;

@SpringBootTest(properties = "verisafe.features.account=true")
class AccountApiTests {

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordResetTokenRepository resetTokenRepository;

    @Autowired
    private PasswordHashService passwordHashService;

    private MockMvc mockMvc;
    private final List<String> testEmails = new ArrayList<>();

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
    }

    @AfterEach
    void cleanUpTestAccounts() {
        for (String email : testEmails) {
            userRepository.findByEmail(email).ifPresent(user -> {
                resetTokenRepository.deleteAll(resetTokenRepository.findByUser(user));
                userRepository.delete(user);
            });
        }
        testEmails.clear();
    }

    @Test
    void registrationCreatesCampusUserWithHashedPasswordAndSession() throws Exception {
        String email = uniqueEmail();
        String password = "StrongTestPassword123";

        MvcResult result = mockMvc.perform(post("/api/account/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json(new RegisterRequest("Test Account", email, password))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.email").value(email))
                .andExpect(jsonPath("$.role").value("CAMPUS_USER"))
                .andExpect(jsonPath("$.passwordHash").doesNotExist())
                .andReturn();

        User user = userRepository.findByEmail(email).orElseThrow();
        assertThat(user.getPasswordHash()).isNotEqualTo(password);
        assertThat(passwordHashService.matches(password, user.getPasswordHash())).isTrue();

        MockHttpSession session = sessionFrom(result);
        mockMvc.perform(get("/api/users/me").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.userId").value(user.getUserId()));
    }

    @Test
    void loginAuthenticatesStoredPasswordAndEstablishesSession() throws Exception {
        String email = uniqueEmail();
        String password = "LoginTestPassword123";
        User user = new User("Login Test", email, Role.CAMPUS_USER);
        user.setPasswordHash(passwordHashService.encode(password));
        userRepository.save(user);

        MvcResult result = mockMvc.perform(post("/api/account/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json(new LoginRequest(email.toUpperCase(), password))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.userId").value(user.getUserId()))
                .andExpect(jsonPath("$.passwordHash").doesNotExist())
                .andReturn();

        mockMvc.perform(get("/api/users/me").session(sessionFrom(result)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email));
    }

    @Test
    void seededOfficerSignsInWithTheDemoPassword() throws Exception {
        mockMvc.perform(post("/api/account/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json(new LoginRequest(UserSeeder.OFFICER_1_EMAIL, "verisafe123"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(UserSeeder.OFFICER_1_EMAIL))
                .andExpect(jsonPath("$.role").value("SECURITY"));
    }

    @Test
    void invalidCredentialsHaveTheSameResponse() throws Exception {
        String existingEmail = uniqueEmail();
        User user = new User("Login Test", existingEmail, Role.CAMPUS_USER);
        user.setPasswordHash(passwordHashService.encode("ActualPassword123"));
        userRepository.save(user);

        mockMvc.perform(post("/api/account/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json(new LoginRequest(existingEmail, "WrongPassword123"))))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Invalid email or password."));
        mockMvc.perform(post("/api/account/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json(new LoginRequest(uniqueEmail(), "WrongPassword123"))))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Invalid email or password."));
    }

    @Test
    void profileUpdateRequiresSessionAndUpdatesCurrentAccount() throws Exception {
        String email = uniqueEmail();
        MvcResult registration = mockMvc.perform(post("/api/account/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json(new RegisterRequest("Before Update", email, "ProfilePassword123"))))
                .andExpect(status().isCreated())
                .andReturn();

        mockMvc.perform(patch("/api/account/me")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json(new UpdateProfileRequest("After Update", uniqueEmail()))))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(patch("/api/account/me")
                .session(sessionFrom(registration))
                .contentType(MediaType.APPLICATION_JSON)
                .content(json(new UpdateProfileRequest("After Update", email.toUpperCase()))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("After Update"))
                .andExpect(jsonPath("$.email").value(email));
    }

    @Test
    void logoutInvalidatesTheAuthenticatedSession() throws Exception {
        MvcResult registration = mockMvc.perform(post("/api/account/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json(new RegisterRequest("Logout Test", uniqueEmail(), "LogoutPassword123"))))
                .andExpect(status().isCreated())
                .andReturn();
        MockHttpSession session = sessionFrom(registration);

        mockMvc.perform(post("/api/account/logout").session(session))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/users/me").session(session))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void logoutInvalidatesTheSecurityConsoleSession() throws Exception {
        String email = uniqueEmail();
        String password = "ConsolePassword123";
        User securityUser = new User("Console Test", email, Role.SECURITY);
        securityUser.setPasswordHash(passwordHashService.encode(password));
        userRepository.save(securityUser);

        MvcResult login = mockMvc.perform(post("/api/account/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json(new LoginRequest(email, password))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("SECURITY"))
                .andReturn();

        MockHttpSession session = sessionFrom(login);
        mockMvc.perform(get("/api/users/me").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("SECURITY"));
        mockMvc.perform(post("/api/account/logout").session(session))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/users/me").session(session))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void resetPasswordConsumesTheTokenAndChangesThePassword() throws Exception {
        String email = uniqueEmail();
        String oldPassword = "OldResetPassword123";
        String newPassword = "NewResetPassword123";
        String rawToken = "test-reset-token-value-01234567890123456789";
        User user = new User("Reset Test", email, Role.CAMPUS_USER);
        user.setPasswordHash(passwordHashService.encode(oldPassword));
        userRepository.save(user);

        PasswordResetToken token = new PasswordResetToken();
        token.setUser(user);
        token.setTokenHash(hashToken(rawToken));
        token.setExpiresAt(LocalDateTime.now().plusMinutes(10));
        token = resetTokenRepository.save(token);

        mockMvc.perform(post("/api/account/reset-password")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json(new ResetPasswordRequest(rawToken, newPassword))))
                .andExpect(status().isNoContent());

        User updatedUser = userRepository.findById(user.getUserId()).orElseThrow();
        assertThat(passwordHashService.matches(oldPassword, updatedUser.getPasswordHash())).isFalse();
        assertThat(passwordHashService.matches(newPassword, updatedUser.getPasswordHash())).isTrue();
        assertThat(resetTokenRepository.findById(token.getTokenId()).orElseThrow().getUsedAt()).isNotNull();
        mockMvc.perform(post("/api/account/reset-password")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json(new ResetPasswordRequest(rawToken, "AnotherPassword123"))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(containsString("invalid or expired")));
    }

    private String uniqueEmail() {
        String email = "account-" + UUID.randomUUID() + "@example.test";
        testEmails.add(email);
        return email;
    }

    private static String json(Object body) {
        if (body instanceof RegisterRequest request) {
            return "{\"name\":" + quote(request.name()) + ",\"email\":" + quote(request.email())
                    + ",\"password\":" + quote(request.password()) + "}";
        }
        if (body instanceof LoginRequest request) {
            return "{\"email\":" + quote(request.email()) + ",\"password\":" + quote(request.password()) + "}";
        }
        if (body instanceof UpdateProfileRequest request) {
            return "{\"name\":" + quote(request.name()) + ",\"email\":" + quote(request.email()) + "}";
        }
        if (body instanceof ResetPasswordRequest request) {
            return "{\"token\":" + quote(request.token()) + ",\"password\":" + quote(request.password()) + "}";
        }
        throw new IllegalArgumentException("Unsupported test request body: " + body.getClass().getName());
    }

    private static String quote(String value) {
        return "\"" + value.replace("\\", "\\\\").replace("\"", "\\\"") + "\"";
    }

    private static MockHttpSession sessionFrom(MvcResult result) {
        return (MockHttpSession) result.getRequest().getSession(false);
    }

    private static String hashToken(String rawToken) throws Exception {
        byte[] digest = MessageDigest.getInstance("SHA-256").digest(rawToken.getBytes(StandardCharsets.UTF_8));
        return HexFormat.of().formatHex(digest);
    }

}
