package com.cituccs.verisafe.controller.common;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import org.springframework.mock.web.MockHttpSession;

import com.cituccs.verisafe.config.CurrentUserArgumentResolver;
import com.cituccs.verisafe.entity.common.User;
import com.cituccs.verisafe.repository.common.UserRepository;
import com.cituccs.verisafe.seed.common.UserSeeder;

// Plain @SpringBootTest + MockMvc from the context, so all test classes share one app and one H2 database.
@SpringBootTest(properties = "verisafe.features.account=true")
class UserApiTests {

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private UserSeeder userSeeder;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
    }

    @Test
    void seederRunsOnceAndNeverDuplicates() {
        assertThat(userRepository.count()).isEqualTo(14);
        userSeeder.run(new DefaultApplicationArguments());
        assertThat(userRepository.count()).isEqualTo(14);
        assertThat(userRepository.findByEmail(UserSeeder.NO_DEVICE_TOKEN_EMAIL).orElseThrow().getDeviceToken()).isNull();
    }

    @Test
    void meReturnsTheUserInTheAuthenticatedSession() throws Exception {
        User ramon = userRepository.findByEmail(UserSeeder.OFFICER_1_EMAIL).orElseThrow();

        mockMvc.perform(get("/api/users/me").session(sessionFor(ramon.getUserId())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.userId").value(ramon.getUserId()))
                .andExpect(jsonPath("$.name").value("Officer Ramon Villanueva"))
                .andExpect(jsonPath("$.email").value(UserSeeder.OFFICER_1_EMAIL))
                .andExpect(jsonPath("$.role").value("SECURITY"))
                .andExpect(jsonPath("$.createdAt").isString())
                .andExpect(jsonPath("$.deviceToken").doesNotExist());
    }

    @Test
    void missingSessionGives401InApiErrorShape() throws Exception {
        mockMvc.perform(get("/api/users/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.message").value("Not signed in."))
                .andExpect(jsonPath("$.fieldErrors").isMap())
                .andExpect(jsonPath("$.timestamp").isString());
    }

    @Test
    void unknownSessionUserGives401() throws Exception {
        mockMvc.perform(get("/api/users/me").session(sessionFor(999999L)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("The account session is invalid."));
    }

    @Test
    void userIdHeaderCannotImpersonateWhenAccountAuthIsEnabled() throws Exception {
        User ramon = userRepository.findByEmail(UserSeeder.OFFICER_1_EMAIL).orElseThrow();
        mockMvc.perform(get("/api/users/me").header("X-User-Id", ramon.getUserId()))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Not signed in."));
    }

    @Test
    void userDirectoryRequiresAuthentication() throws Exception {
        mockMvc.perform(get("/api/users"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Not signed in."));
    }

    @Test
    void userDirectoryIsSecurityOnlyAndOmitsPrivateFields() throws Exception {
        User ramon = userRepository.findByEmail(UserSeeder.OFFICER_1_EMAIL).orElseThrow();

        mockMvc.perform(get("/api/users").session(sessionFor(ramon.getUserId())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(14))
                .andExpect(jsonPath("$[0].name").value("Juan Dela Cruz"))
                .andExpect(jsonPath("$[0].role").value("CAMPUS_USER"))
                .andExpect(jsonPath("$[0].email").doesNotExist())
                .andExpect(jsonPath("$[0].latitude").doesNotExist())
                .andExpect(jsonPath("$[0].longitude").doesNotExist())
                .andExpect(jsonPath("$[0].deviceToken").doesNotExist());
    }

    @Test
    void campusUserCannotBrowseTheUserDirectory() throws Exception {
        User campusUser = userRepository.findByEmail(UserSeeder.DEMO_USER_EMAIL).orElseThrow();

        mockMvc.perform(get("/api/users").session(sessionFor(campusUser.getUserId())))
                .andExpect(status().isForbidden());
    }

    @Test
    void filtersByRoleVillanuevaFirst() throws Exception {
        User ramon = userRepository.findByEmail(UserSeeder.OFFICER_1_EMAIL).orElseThrow();
        MockHttpSession session = sessionFor(ramon.getUserId());

        mockMvc.perform(get("/api/users").session(session).param("role", "SECURITY"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(3))
                .andExpect(jsonPath("$[0].name").value("Officer Ramon Villanueva"));

        mockMvc.perform(get("/api/users").session(session).param("role", "CAMPUS_USER"))
                .andExpect(jsonPath("$.length()").value(11));
    }

    @Test
    void unknownRoleGives400ListingTheAllowedValues() throws Exception {
        User ramon = userRepository.findByEmail(UserSeeder.OFFICER_1_EMAIL).orElseThrow();
        mockMvc.perform(get("/api/users").session(sessionFor(ramon.getUserId())).param("role", "BOSS"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value(containsString("CAMPUS_USER, SECURITY, ADMIN")));
    }

    @Test
    void unknownApiPathGives404InApiErrorShape() throws Exception {
        mockMvc.perform(get("/api/does-not-exist"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.fieldErrors").isMap());
    }

    private static MockHttpSession sessionFor(Long userId) {
        MockHttpSession session = new MockHttpSession();
        session.setAttribute(CurrentUserArgumentResolver.SESSION_USER_ID_ATTRIBUTE, userId);
        return session;
    }
}
