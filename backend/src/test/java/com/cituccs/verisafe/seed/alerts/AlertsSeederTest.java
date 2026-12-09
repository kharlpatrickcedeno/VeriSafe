// Owner: Luyao
package com.cituccs.verisafe.seed.alerts;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDateTime;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.junit.jupiter.EnabledIf;

import com.cituccs.verisafe.entity.alerts.Alert;
import com.cituccs.verisafe.entity.alerts.AlertRecipient;
import com.cituccs.verisafe.entity.alerts.AlertSeverity;
import com.cituccs.verisafe.entity.alerts.DeliveryStatus;
import com.cituccs.verisafe.entity.common.User;
import com.cituccs.verisafe.entity.reporting.IncidentReport;
import com.cituccs.verisafe.entity.reporting.ReportStatus;
import com.cituccs.verisafe.repository.alerts.AlertRecipientRepository;
import com.cituccs.verisafe.repository.alerts.AlertRepository;
import com.cituccs.verisafe.repository.alerts.NotificationRepository;
import com.cituccs.verisafe.repository.common.UserRepository;
import com.cituccs.verisafe.repository.reporting.IncidentReportRepository;
import com.cituccs.verisafe.seed.common.UserSeeder;

@SpringBootTest
@EnabledIf(expression = "${verisafe.features.alerts:true}", loadContext = true)
class AlertsSeederTest {

    @Autowired
    private AlertRepository alertRepository;

    @Autowired
    private AlertRecipientRepository alertRecipientRepository;

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private IncidentReportRepository reportRepository;

    @Autowired
    private UserRepository userRepository;

    @Test
    void repositoriesAreWiredWhenAlertsEnabled() {
        User demoUser = userRepository.findByEmail(UserSeeder.DEMO_USER_EMAIL).orElseThrow();

        assertThat(alertRecipientRepository.findByUser(demoUser)).isNotNull();
        assertThat(notificationRepository.findByUserOrderByCreatedAtDesc(demoUser)).isNotNull();
    }

    @Test
    @EnabledIf(expression = "${verisafe.features.reporting:true}", loadContext = true)
    void seedsFireSmokeAlertAndLeavesTheftWithoutAlert() {
        List<Alert> alerts = alertRepository.findAll();
        assertThat(alerts).hasSize(1);

        Alert alert = alerts.get(0);
        assertThat(alert.getTitle()).isEqualTo("Fire/Smoke near the gym");
        assertThat(alert.getSeverity()).isEqualTo(AlertSeverity.CRITICAL);
        assertThat(alert.getRadiusMeters()).isEqualTo(300);
        assertThat(alert.getCreatedBy().getEmail()).isEqualTo(UserSeeder.OFFICER_1_EMAIL);
        assertThat(alert.getReport().getCategory().getName()).isEqualTo("Fire/Smoke");

        assertThat(alertRepository.findByCreatedAtAfter(LocalDateTime.now().minusHours(24)))
                .extracting(Alert::getAlertId)
                .containsExactly(alert.getAlertId());

        IncidentReport theft = reportRepository.findByStatus(ReportStatus.CONFIRMED).stream()
                .filter(report -> report.getCategory().getName().equals("Theft"))
                .findFirst()
                .orElseThrow();
        assertThat(alertRepository.findByReport(theft)).isEmpty();

        List<AlertRecipient> recipients = alertRecipientRepository.findByAlert(alert);
        assertThat(recipients).isNotEmpty();
        assertThat(recipients)
                .filteredOn(r -> r.getUser().getEmail().equals(UserSeeder.DEMO_USER_EMAIL))
                .singleElement()
                .extracting(AlertRecipient::getDeliveryStatus)
                .isEqualTo(DeliveryStatus.READ);
        assertThat(recipients)
                .filteredOn(r -> r.getUser().getEmail().equals(UserSeeder.NO_DEVICE_TOKEN_EMAIL))
                .singleElement()
                .extracting(AlertRecipient::getDeliveryStatus)
                .isEqualTo(DeliveryStatus.FAILED);
        assertThat(recipients)
                .filteredOn(r -> !r.getUser().getEmail().equals(UserSeeder.DEMO_USER_EMAIL)
                        && !r.getUser().getEmail().equals(UserSeeder.NO_DEVICE_TOKEN_EMAIL))
                .allMatch(r -> r.getDeliveryStatus() == DeliveryStatus.DELIVERED);
    }
}
