// Owner: Luyao
package com.cituccs.verisafe.seed.account;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import com.cituccs.verisafe.config.AccountFeature;

@Component
@AccountFeature
@Order(5)
public class AccountSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AccountSeeder.class);

    @Override
    public void run(ApplicationArguments args) {
        log.info("AccountSeeder: demo credentials and password reset tokens are not seeded.");
    }
}
