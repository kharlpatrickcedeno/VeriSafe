// Owner: Common
package com.cituccs.verisafe.seed.common;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.cituccs.verisafe.config.AppSettings;
import com.cituccs.verisafe.entity.common.Role;
import com.cituccs.verisafe.entity.common.User;
import com.cituccs.verisafe.repository.common.UserRepository;
import com.cituccs.verisafe.util.GeoUtils;

/** Users from the prototype's seed.ts. Order: users 1, reporting 2, review 3, alerts 4, account 5. */
@Component
@Order(1)
public class UserSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(UserSeeder.class);

    public static final String DEMO_USER_EMAIL = "juan.cruz@cit.edu";
    public static final String OFFICER_1_EMAIL = "ramon.villanueva@cit.edu";
    public static final String OFFICER_2_EMAIL = "liza.ocampo@cit.edu";
    public static final String OFFICER_3_EMAIL = "dennis.abella@cit.edu";
    public static final String NO_DEVICE_TOKEN_EMAIL = "joshua.tan@cit.edu";

    private record SeedUser(String name, String email, int northM, int eastM, boolean hasDeviceToken) {
    }

    private static final List<SeedUser> CAMPUS_USERS = List.of(
            new SeedUser("Juan Dela Cruz", DEMO_USER_EMAIL, 40, -30, true),
            new SeedUser("Maria Santos", "maria.santos@cit.edu", 90, 40, true),
            new SeedUser("Paolo Reyes", "paolo.reyes@cit.edu", -70, 50, true),
            new SeedUser("Angela Mendoza", "angela.mendoza@cit.edu", 120, -60, true),
            new SeedUser("Mark Villareal", "mark.villareal@cit.edu", -100, -40, true),
            new SeedUser("Kristine Bautista", "kristine.bautista@cit.edu", 20, 80, true),
            new SeedUser("Joshua Tan", NO_DEVICE_TOKEN_EMAIL, -20, 20, false),
            new SeedUser("Bea Castillo", "bea.castillo@cit.edu", 140, 10, true),
            new SeedUser("Carlo Navarro", "carlo.navarro@cit.edu", -120, 30, true),
            new SeedUser("Nicole Garcia", "nicole.garcia@cit.edu", 60, -90, true),
            new SeedUser("Rafael Lim", "rafael.lim@cit.edu", -60, -80, true));

    private static final List<SeedUser> OFFICERS = List.of(
            new SeedUser("Officer Ramon Villanueva", OFFICER_1_EMAIL, 0, 0, true),
            new SeedUser("Officer Liza Ocampo", OFFICER_2_EMAIL, 0, 0, true),
            new SeedUser("Officer Dennis Abella", OFFICER_3_EMAIL, 0, 0, true));

    private final UserRepository userRepository;
    private final AppSettings settings;

    public UserSeeder(UserRepository userRepository, AppSettings settings) {
        this.userRepository = userRepository;
        this.settings = settings;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (userRepository.count() > 0) {
            log.info("UserSeeder: users already present, skipping.");
            return;
        }

        LocalDateTime createdAt = LocalDateTime.now().minusDays(30);
        List<User> users = new ArrayList<>();
        for (int i = 0; i < CAMPUS_USERS.size(); i++) {
            SeedUser s = CAMPUS_USERS.get(i);
            users.add(build(s, Role.CAMPUS_USER, s.hasDeviceToken() ? "device-" + (i + 1) : null, createdAt));
        }
        for (int i = 0; i < OFFICERS.size(); i++) {
            users.add(build(OFFICERS.get(i), Role.SECURITY, "device-officer-" + (i + 1), createdAt));
        }

        userRepository.saveAll(users);
        log.info("UserSeeder: inserted {} users.", users.size());
    }

    private User build(SeedUser s, Role role, String deviceToken, LocalDateTime createdAt) {
        double[] location = GeoUtils.offsetMeters(
                settings.campus().centerLat(), settings.campus().centerLng(), s.northM(), s.eastM());
        User user = new User(s.name(), s.email(), role);
        user.setLatitude(location[0]);
        user.setLongitude(location[1]);
        user.setDeviceToken(deviceToken);
        user.setCreatedAt(createdAt);
        return user;
    }
}
