// Owner: Cedeño
package com.cituccs.verisafe.seed.review;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.junit.jupiter.EnabledIf;

import com.cituccs.verisafe.entity.alerts.Notification;
import com.cituccs.verisafe.entity.alerts.NotificationType;
import com.cituccs.verisafe.entity.common.User;
import com.cituccs.verisafe.repository.alerts.NotificationRepository;
import com.cituccs.verisafe.repository.common.UserRepository;
import com.cituccs.verisafe.seed.common.UserSeeder;

@SpringBootTest
@EnabledIf(expression = "${verisafe.features.review:true}", loadContext = true)
class ReviewSeederTest {

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private UserRepository userRepository;

    @Test
    @EnabledIf(expression = "${verisafe.features.reporting:true}", loadContext = true)
    void seedsANotificationForEachReviewedReport() {
        User demoUser = userRepository.findByEmail(UserSeeder.DEMO_USER_EMAIL).orElseThrow();
        List<Notification> notifications = notificationRepository.findAll();

        assertThat(notificationsFor(notifications, "Theft")).singleElement().satisfies(notification -> {
            assertThat(notification.getUser().getUserId()).isEqualTo(demoUser.getUserId());
            assertThat(notification.getType()).isEqualTo(NotificationType.REPORT_CONFIRMED);
            assertThat(notification.isRead()).isFalse();
        });
        assertThat(notificationsFor(notifications, "Facility Hazard")).singleElement().satisfies(notification -> {
            assertThat(notification.getUser().getUserId()).isEqualTo(demoUser.getUserId());
            assertThat(notification.getType()).isEqualTo(NotificationType.REPORT_DISMISSED);
            assertThat(notification.getMessage()).endsWith("was dismissed. Reason: Duplicate.");
            assertThat(notification.isRead()).isTrue();
        });
        assertThat(notificationsFor(notifications, "Fire/Smoke")).singleElement().satisfies(notification -> {
            assertThat(notification.getUser().getUserId())
                    .isEqualTo(notification.getReport().getUser().getUserId());
            assertThat(notification.getType()).isEqualTo(NotificationType.REPORT_CONFIRMED);
            assertThat(notification.isRead()).isFalse();
        });
    }

    private List<Notification> notificationsFor(List<Notification> notifications, String categoryName) {
        return notifications.stream()
                .filter(notification -> notification.getReport().getCategory().getName().equals(categoryName))
                .toList();
    }
}
