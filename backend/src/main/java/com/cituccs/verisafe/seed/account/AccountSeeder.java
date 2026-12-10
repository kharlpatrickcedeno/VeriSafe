// Owner: Luyao
package com.cituccs.verisafe.seed.account;

import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.cituccs.verisafe.config.AccountFeature;
import com.cituccs.verisafe.entity.common.Role;
import com.cituccs.verisafe.entity.common.User;
import com.cituccs.verisafe.repository.common.UserRepository;
import com.cituccs.verisafe.service.account.PasswordHashService;

/** Gives every seeded non-admin account the demo password without overwriting an existing hash. */
@Component
@AccountFeature
@Order(5)
public class AccountSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AccountSeeder.class);

    private final UserRepository userRepository;
    private final PasswordHashService passwordHashService;
    private final String demoPassword;

    public AccountSeeder(UserRepository userRepository, PasswordHashService passwordHashService,
            @Value("${verisafe.account.demo-password:verisafe123}") String demoPassword) {
        this.userRepository = userRepository;
        this.passwordHashService = passwordHashService;
        this.demoPassword = demoPassword;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        List<User> users = userRepository.findAll().stream()
                .filter(user -> user.getRole() != Role.ADMIN)
                .filter(user -> user.getPasswordHash() == null || user.getPasswordHash().isBlank())
                .toList();
        if (users.isEmpty()) {
            log.info("AccountSeeder: every seeded non-admin account already has a password.");
            return;
        }

        // One hash shared by all, so startup runs the slow hashing once instead of once per user.
        String hash = passwordHashService.encode(demoPassword);
        users.forEach(user -> user.setPasswordHash(hash));
        userRepository.saveAll(users);
        log.info("AccountSeeder: set the demo password on {} seeded account(s).", users.size());
    }
}
