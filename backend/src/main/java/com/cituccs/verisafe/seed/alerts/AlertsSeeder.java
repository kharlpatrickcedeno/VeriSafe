// Owner: Luyao
package com.cituccs.verisafe.seed.alerts;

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

import com.cituccs.verisafe.config.AlertsFeature;
import com.cituccs.verisafe.entity.alerts.Alert;
import com.cituccs.verisafe.entity.alerts.AlertRecipient;
import com.cituccs.verisafe.entity.alerts.AlertSeverity;
import com.cituccs.verisafe.entity.alerts.DeliveryStatus;
import com.cituccs.verisafe.entity.common.Role;
import com.cituccs.verisafe.entity.common.User;
import com.cituccs.verisafe.entity.reporting.IncidentReport;
import com.cituccs.verisafe.entity.reporting.ReportStatus;
import com.cituccs.verisafe.repository.alerts.AlertRecipientRepository;
import com.cituccs.verisafe.repository.alerts.AlertRepository;
import com.cituccs.verisafe.repository.common.UserRepository;
import com.cituccs.verisafe.repository.reporting.IncidentReportRepository;
import com.cituccs.verisafe.seed.common.UserSeeder;
import com.cituccs.verisafe.util.GeoUtils;

@AlertsFeature
@Component
@Order(4)
public class AlertsSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AlertsSeeder.class);

    private static final int SEED_ALERT_RADIUS_METERS = 300;
    private static final String SEED_ALERT_TITLE = "Fire/Smoke near the gym";
    private static final String SEED_ALERT_MESSAGE =
            "Smoke reported at the electrical room beside the gym. Stay away from the area and follow staff instructions.";

    private final AlertRepository alertRepository;
    private final AlertRecipientRepository alertRecipientRepository;
    private final IncidentReportRepository reportRepository;
    private final UserRepository userRepository;

    public AlertsSeeder(AlertRepository alertRepository, AlertRecipientRepository alertRecipientRepository,
            IncidentReportRepository reportRepository, UserRepository userRepository) {
        this.alertRepository = alertRepository;
        this.alertRecipientRepository = alertRecipientRepository;
        this.reportRepository = reportRepository;
        this.userRepository = userRepository;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (alertRepository.count() > 0) {
            log.info("AlertsSeeder: alerts already present, skipping.");
            return;
        }

        IncidentReport fire = findReport("Fire/Smoke", ReportStatus.CONFIRMED);
        if (fire == null) {
            log.warn("AlertsSeeder: no confirmed Fire/Smoke report found, skipping.");
            return;
        }

        User villanueva = userRepository.findByEmail(UserSeeder.OFFICER_1_EMAIL).orElseThrow();
        LocalDateTime alertTime = fire.getCreatedAt().plusMinutes(10);

        Alert alert = alertRepository.save(new Alert(
                fire,
                villanueva,
                SEED_ALERT_TITLE,
                SEED_ALERT_MESSAGE,
                AlertSeverity.CRITICAL,
                SEED_ALERT_RADIUS_METERS,
                alertTime));

        List<AlertRecipient> recipients = new ArrayList<>();
        for (User user : userRepository.findByRole(Role.CAMPUS_USER)) {
            if (user.getLatitude() == null || user.getLongitude() == null) {
                continue;
            }
            double distance = GeoUtils.haversineMeters(
                    fire.getLatitude(), fire.getLongitude(), user.getLatitude(), user.getLongitude());
            if (distance <= SEED_ALERT_RADIUS_METERS) {
                DeliveryStatus status = resolveDeliveryStatus(user);
                recipients.add(new AlertRecipient(alert, user, status, alertTime));
            }
        }

        alertRecipientRepository.saveAll(recipients);
        log.info("AlertsSeeder: inserted {} alert and {} alert recipients.",
                alertRepository.count(), alertRecipientRepository.count());
    }

    private DeliveryStatus resolveDeliveryStatus(User user) {
        if (user.getDeviceToken() == null) {
            return DeliveryStatus.FAILED;
        }
        if (UserSeeder.DEMO_USER_EMAIL.equals(user.getEmail())) {
            return DeliveryStatus.READ;
        }
        return DeliveryStatus.DELIVERED;
    }

    private IncidentReport findReport(String categoryName, ReportStatus status) {
        for (IncidentReport report : reportRepository.findByStatus(status)) {
            if (report.getCategory().getName().equals(categoryName)) {
                return report;
            }
        }
        return null;
    }
}
