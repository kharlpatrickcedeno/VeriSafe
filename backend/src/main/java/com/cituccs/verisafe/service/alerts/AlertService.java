// Owner: Luyao
package com.cituccs.verisafe.service.alerts;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.cituccs.verisafe.config.AlertsFeature;
import com.cituccs.verisafe.config.AppSettings;
import com.cituccs.verisafe.dto.alerts.ActiveAlertDto;
import com.cituccs.verisafe.dto.alerts.AlertDetailDto;
import com.cituccs.verisafe.dto.alerts.AlertDraftDto;
import com.cituccs.verisafe.dto.alerts.AlertOverviewDto;
import com.cituccs.verisafe.dto.alerts.CreateAlertRequest;
import com.cituccs.verisafe.dto.alerts.DispatchResultDto;
import com.cituccs.verisafe.dto.alerts.FailedRecipientDto;
import com.cituccs.verisafe.dto.alerts.IncidentMapDto;
import com.cituccs.verisafe.dto.alerts.MapReportDto;
import com.cituccs.verisafe.dto.alerts.RecipientPreviewDto;
import com.cituccs.verisafe.dto.alerts.SentAlertDto;
import com.cituccs.verisafe.dto.alerts.UnalertedReportDto;
import com.cituccs.verisafe.entity.alerts.Alert;
import com.cituccs.verisafe.entity.alerts.AlertRecipient;
import com.cituccs.verisafe.entity.alerts.AlertSeverity;
import com.cituccs.verisafe.entity.alerts.DeliveryStatus;
import com.cituccs.verisafe.entity.common.Role;
import com.cituccs.verisafe.entity.common.User;
import com.cituccs.verisafe.entity.reporting.IncidentReport;
import com.cituccs.verisafe.entity.reporting.ReportStatus;
import com.cituccs.verisafe.entity.review.Priority;
import com.cituccs.verisafe.entity.review.ReportReview;
import com.cituccs.verisafe.exception.BadRequestException;
import com.cituccs.verisafe.exception.NotFoundException;
import com.cituccs.verisafe.repository.alerts.AlertRecipientRepository;
import com.cituccs.verisafe.repository.alerts.AlertRepository;
import com.cituccs.verisafe.repository.common.UserRepository;
import com.cituccs.verisafe.repository.reporting.IncidentReportRepository;
import com.cituccs.verisafe.repository.review.ReportReviewRepository;
import com.cituccs.verisafe.util.GeoUtils;

@AlertsFeature
@Service
public class AlertService {

    private static final int MIN_RADIUS_METERS = 50;
    private static final int MAX_RADIUS_METERS = 1000;
    private static final int DEFAULT_RADIUS_METERS = 200;

    private final AlertRepository alertRepository;
    private final AlertRecipientRepository alertRecipientRepository;
    private final IncidentReportRepository reportRepository;
    private final ReportReviewRepository reviewRepository;
    private final UserRepository userRepository;
    private final AppSettings settings;

    public AlertService(AlertRepository alertRepository, AlertRecipientRepository alertRecipientRepository,
            IncidentReportRepository reportRepository, ReportReviewRepository reviewRepository,
            UserRepository userRepository, AppSettings settings) {
        this.alertRepository = alertRepository;
        this.alertRecipientRepository = alertRecipientRepository;
        this.reportRepository = reportRepository;
        this.reviewRepository = reviewRepository;
        this.userRepository = userRepository;
        this.settings = settings;
    }

    /** Lists confirmed reports without an alert and all sent alerts with delivery counts. */
    @Transactional(readOnly = true)
    public AlertOverviewDto getOverview(User officer) {
        requireSecurity(officer);

        List<UnalertedReportDto> unalerted = reportRepository.findByStatus(ReportStatus.CONFIRMED).stream()
                .filter(report -> alertRepository.findByReport(report).isEmpty())
                .sorted(Comparator.comparing(IncidentReport::getCreatedAt).reversed())
                .map(report -> new UnalertedReportDto(
                        report.getReportId(),
                        report.getCategory().getName(),
                        report.getCategory().getSeverityWeight(),
                        suggestSeverity(report),
                        report.getDescription(),
                        report.getLatitude(),
                        report.getLongitude(),
                        report.getOccurredAt(),
                        report.getCreatedAt()))
                .toList();

        List<SentAlertDto> sentAlerts = alertRepository.findAll(Sort.by(Sort.Direction.DESC, "createdAt")).stream()
                .map(this::toSentAlertDto)
                .toList();

        return new AlertOverviewDto(unalerted, sentAlerts);
    }

    /** Returns prefill values for creating an alert from a confirmed report. */
    @Transactional(readOnly = true)
    public AlertDraftDto getDraft(User officer, Long reportId) {
        requireSecurity(officer);
        IncidentReport report = requireConfirmedReport(reportId);
        String categoryName = report.getCategory().getName();
        return new AlertDraftDto(
                report.getReportId(),
                categoryName,
                report.getDescription(),
                report.getLatitude(),
                report.getLongitude(),
                report.getCreatedAt(),
                categoryName + " reported on campus",
                suggestSeverity(report),
                DEFAULT_RADIUS_METERS,
                !alertRepository.findByReport(report).isEmpty());
    }

    /** Counts campus users within the given alert radius of a confirmed report. */
    @Transactional(readOnly = true)
    public RecipientPreviewDto previewRecipients(User officer, Long reportId, int radiusMeters) {
        requireSecurity(officer);
        validateRadius(radiusMeters);
        IncidentReport report = requireConfirmedReport(reportId);

        List<User> recipients = findCampusUsersWithinRadius(report, radiusMeters);
        int failed = (int) recipients.stream().filter(user -> user.getDeviceToken() == null).count();
        int deliverable = recipients.size() - failed;
        return new RecipientPreviewDto(recipients.size(), deliverable, failed);
    }

    /** Creates an alert for a confirmed report and dispatches it to campus users within range. */
    @Transactional
    public DispatchResultDto dispatch(User officer, CreateAlertRequest request) {
        requireSecurity(officer);
        validateRadius(request.radiusMeters());
        IncidentReport report = requireConfirmedReport(request.reportId());

        Alert alert = alertRepository.save(new Alert(
                report,
                officer,
                request.title().trim(),
                request.message().trim(),
                request.severity(),
                request.radiusMeters(),
                null));

        LocalDateTime deliveredAt = alert.getCreatedAt();
        List<User> inRange = findCampusUsersWithinRadius(report, request.radiusMeters());
        List<AlertRecipient> recipientRows = new ArrayList<>(inRange.size());
        List<FailedRecipientDto> failedUsers = new ArrayList<>();
        int deliveredCount = 0;

        for (User user : inRange) {
            boolean hasToken = user.getDeviceToken() != null && !user.getDeviceToken().isBlank();
            DeliveryStatus status = hasToken ? DeliveryStatus.DELIVERED : DeliveryStatus.FAILED;
            recipientRows.add(new AlertRecipient(alert, user, status, deliveredAt));
            if (hasToken) {
                deliveredCount++;
            } else {
                failedUsers.add(new FailedRecipientDto(user.getUserId(), user.getName()));
            }
        }
        alertRecipientRepository.saveAll(recipientRows);

        return new DispatchResultDto(
                alert.getAlertId(),
                report.getReportId(),
                alert.getTitle(),
                alert.getSeverity(),
                alert.getRadiusMeters(),
                alert.getCreatedAt(),
                recipientRows.size(),
                deliveredCount,
                failedUsers.size(),
                failedUsers);
    }

    /** Returns confirmed reports (without reporter details) and active alerts for the campus map. */
    @Transactional(readOnly = true)
    public IncidentMapDto getIncidentMap() {
        List<MapReportDto> confirmedReports = reportRepository.findByStatus(ReportStatus.CONFIRMED).stream()
                .sorted(Comparator.comparing(IncidentReport::getCreatedAt).reversed())
                .map(report -> new MapReportDto(
                        report.getReportId(),
                        report.getCategory().getName(),
                        report.getCategory().getSeverityWeight(),
                        report.getLatitude(),
                        report.getLongitude(),
                        report.getCreatedAt()))
                .toList();

        LocalDateTime cutoff = LocalDateTime.now().minusHours(settings.alerts().activeHours());
        List<ActiveAlertDto> activeAlerts = alertRepository.findByCreatedAtAfter(cutoff).stream()
                .sorted(Comparator.comparing(Alert::getCreatedAt).reversed())
                .map(alert -> new ActiveAlertDto(
                        alert.getAlertId(),
                        alert.getReport().getReportId(),
                        alert.getTitle(),
                        alert.getSeverity(),
                        alert.getReport().getLatitude(),
                        alert.getReport().getLongitude(),
                        alert.getRadiusMeters(),
                        alert.getCreatedAt()))
                .toList();

        return new IncidentMapDto(confirmedReports, activeAlerts);
    }

    /** Returns active unread alerts delivered to the signed-in user for in-app banner display. */
    @Transactional(readOnly = true)
    public List<AlertDetailDto> getIncomingAlerts(User user) {
        LocalDateTime cutoff = LocalDateTime.now().minusHours(settings.alerts().activeHours());
        return alertRecipientRepository.findByUser(user).stream()
                .filter(recipient -> recipient.getDeliveryStatus() == DeliveryStatus.DELIVERED)
                .filter(recipient -> recipient.getAlert().getCreatedAt().isAfter(cutoff))
                .sorted(Comparator.comparing((AlertRecipient r) -> r.getAlert().getCreatedAt()).reversed())
                .map(recipient -> toAlertDetailDto(recipient.getAlert(), recipient.getDeliveryStatus()))
                .toList();
    }

    /** Returns full details for one alert along with the signed-in user's delivery status if targeted. */
    @Transactional(readOnly = true)
    public AlertDetailDto getAlertDetail(User user, Long alertId) {
        Alert alert = findAlert(alertId);
        DeliveryStatus status = findRecipient(alert, user)
                .map(AlertRecipient::getDeliveryStatus)
                .orElse(null);
        return toAlertDetailDto(alert, status);
    }

    /** Marks a delivered alert as READ for the signed-in recipient. */
    @Transactional
    public AlertDetailDto markAlertRead(User user, Long alertId) {
        Alert alert = findAlert(alertId);
        AlertRecipient recipient = findRecipient(alert, user).orElse(null);
        if (recipient != null && recipient.getDeliveryStatus() == DeliveryStatus.DELIVERED) {
            recipient.setDeliveryStatus(DeliveryStatus.READ);
            alertRecipientRepository.save(recipient);
        }
        return toAlertDetailDto(alert, recipient == null ? null : recipient.getDeliveryStatus());
    }

    private SentAlertDto toSentAlertDto(Alert alert) {
        List<AlertRecipient> recipients = alertRecipientRepository.findByAlert(alert);
        int failedCount = (int) recipients.stream()
                .filter(r -> r.getDeliveryStatus() == DeliveryStatus.FAILED)
                .count();
        int deliveredCount = recipients.size() - failedCount;
        return new SentAlertDto(
                alert.getAlertId(),
                alert.getReport().getReportId(),
                alert.getTitle(),
                alert.getMessage(),
                alert.getSeverity(),
                alert.getRadiusMeters(),
                alert.getCreatedBy().getName(),
                recipients.size(),
                deliveredCount,
                failedCount,
                alert.getCreatedAt());
    }

    private AlertDetailDto toAlertDetailDto(Alert alert, DeliveryStatus deliveryStatus) {
        IncidentReport report = alert.getReport();
        return new AlertDetailDto(
                alert.getAlertId(),
                report.getReportId(),
                report.getCategory().getName(),
                alert.getTitle(),
                alert.getMessage(),
                alert.getSeverity(),
                alert.getRadiusMeters(),
                report.getLatitude(),
                report.getLongitude(),
                alert.getCreatedAt(),
                deliveryStatus);
    }

    private List<User> findCampusUsersWithinRadius(IncidentReport report, int radiusMeters) {
        List<User> matching = new ArrayList<>();
        for (User user : userRepository.findByRole(Role.CAMPUS_USER)) {
            if (user.getLatitude() == null || user.getLongitude() == null) {
                continue;
            }
            double distance = GeoUtils.haversineMeters(
                    report.getLatitude(), report.getLongitude(), user.getLatitude(), user.getLongitude());
            if (distance <= radiusMeters) {
                matching.add(user);
            }
        }
        return matching;
    }

    private AlertSeverity suggestSeverity(IncidentReport report) {
        Priority priority = reviewRepository.findFirstByReportOrderByReviewedAtDesc(report)
                .map(ReportReview::getPriorityLevel)
                .orElse(null);
        if (priority != null) {
            return switch (priority) {
                case CRITICAL -> AlertSeverity.CRITICAL;
                case HIGH, MEDIUM -> AlertSeverity.WARNING;
                case LOW -> AlertSeverity.ADVISORY;
            };
        }
        int weight = report.getCategory().getSeverityWeight();
        if (weight >= 5) {
            return AlertSeverity.CRITICAL;
        }
        if (weight >= 3) {
            return AlertSeverity.WARNING;
        }
        return AlertSeverity.ADVISORY;
    }

    private Alert findAlert(Long alertId) {
        return alertRepository.findById(alertId)
                .orElseThrow(() -> new NotFoundException("No alert with id " + alertId + "."));
    }

    private java.util.Optional<AlertRecipient> findRecipient(Alert alert, User user) {
        return alertRecipientRepository.findByAlert(alert).stream()
                .filter(recipient -> recipient.getUser().getUserId().equals(user.getUserId()))
                .findFirst();
    }

    private IncidentReport requireConfirmedReport(Long reportId) {
        IncidentReport report = reportRepository.findById(reportId)
                .orElseThrow(() -> new NotFoundException("No incident report with id " + reportId + "."));
        if (report.getStatus() != ReportStatus.CONFIRMED) {
            throw new BadRequestException("Alerts can only be created for confirmed reports.");
        }
        return report;
    }

    private void requireSecurity(User user) {
        if (user.getRole() != Role.SECURITY) {
            throw new BadRequestException("Only security officers can manage alerts.");
        }
    }

    private void validateRadius(int radiusMeters) {
        if (radiusMeters < MIN_RADIUS_METERS || radiusMeters > MAX_RADIUS_METERS) {
            throw new BadRequestException("Alert radius must be between "
                    + MIN_RADIUS_METERS + " and " + MAX_RADIUS_METERS + " meters.");
        }
    }
}
