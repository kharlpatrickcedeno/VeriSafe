package com.cituccs.verisafe.controller.common;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import com.cituccs.verisafe.entity.common.User;
import com.cituccs.verisafe.repository.common.UserRepository;
import com.cituccs.verisafe.seed.common.UserSeeder;

// With accounts off, the "Sign in as" picker lists users and X-User-Id picks the user.
@SpringBootTest(properties = "verisafe.features.account=false")
class UserApiAccountOffTests {

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private UserRepository userRepository;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
    }

    @Test
    void userListNeedsNoSignIn() throws Exception {
        mockMvc.perform(get("/api/users"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(14))
                .andExpect(jsonPath("$[0].name").value("Juan Dela Cruz"));

        mockMvc.perform(get("/api/users").param("role", "SECURITY"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(3));
    }

    @Test
    void userIdHeaderResolvesThatUser() throws Exception {
        User ramon = userRepository.findByEmail(UserSeeder.OFFICER_1_EMAIL).orElseThrow();

        mockMvc.perform(get("/api/users/me").header("X-User-Id", ramon.getUserId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.userId").value(ramon.getUserId()))
                .andExpect(jsonPath("$.role").value("SECURITY"));
    }

    @Test
    void missingHeaderStillGives401OnMe() throws Exception {
        mockMvc.perform(get("/api/users/me"))
                .andExpect(status().isUnauthorized());
    }
}
