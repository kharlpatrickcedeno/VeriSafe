package com.cituccs.verisafe.seed.account;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import com.cituccs.verisafe.entity.common.Role;
import com.cituccs.verisafe.entity.common.User;
import com.cituccs.verisafe.repository.common.UserRepository;
import com.cituccs.verisafe.service.account.PasswordHashService;

class AccountSeederTest {

    @Test
    void setsTheDemoPasswordOnSeededNonAdminAccountsOnly() throws Exception {
        UserRepository userRepository = mock(UserRepository.class);
        PasswordHashService passwordHashService = mock(PasswordHashService.class);
        User campusUser = user("Campus User", Role.CAMPUS_USER);
        User officer = user("Officer", Role.SECURITY);
        User admin = user("Admin", Role.ADMIN);
        User alreadySet = user("Already Set", Role.CAMPUS_USER);
        alreadySet.setPasswordHash("existing-hash");

        when(userRepository.findAll()).thenReturn(List.of(campusUser, officer, admin, alreadySet));
        when(passwordHashService.encode("verisafe123")).thenReturn("demo-hash");

        new AccountSeeder(userRepository, passwordHashService, "verisafe123").run(null);

        assertThat(campusUser.getPasswordHash()).isEqualTo("demo-hash");
        assertThat(officer.getPasswordHash()).isEqualTo("demo-hash");
        assertThat(admin.getPasswordHash()).isNull();
        assertThat(alreadySet.getPasswordHash()).isEqualTo("existing-hash");

        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<User>> saved = ArgumentCaptor.forClass(List.class);
        verify(userRepository).saveAll(saved.capture());
        assertThat(saved.getValue()).containsExactlyInAnyOrder(campusUser, officer);
    }

    @Test
    void leavesAccountsAloneWhenEveryNonAdminAccountAlreadyHasAPassword() throws Exception {
        UserRepository userRepository = mock(UserRepository.class);
        PasswordHashService passwordHashService = mock(PasswordHashService.class);
        User campusUser = user("Campus User", Role.CAMPUS_USER);
        campusUser.setPasswordHash("existing-hash");

        when(userRepository.findAll()).thenReturn(List.of(campusUser));

        new AccountSeeder(userRepository, passwordHashService, "verisafe123").run(null);

        verify(passwordHashService, never()).encode("verisafe123");
        verify(userRepository, never()).saveAll(anyList());
    }

    private static User user(String name, Role role) {
        return new User(name, name.toLowerCase().replace(' ', '.') + "@example.test", role);
    }
}
