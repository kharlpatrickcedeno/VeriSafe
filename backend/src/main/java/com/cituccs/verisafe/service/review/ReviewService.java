// Owner: Cedeño
package com.cituccs.verisafe.service.review;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.cituccs.verisafe.config.ReviewFeature;
import com.cituccs.verisafe.dto.review.AssignmentDto;
import com.cituccs.verisafe.dto.review.ConfirmRequest;
import com.cituccs.verisafe.dto.review.CorroborationDto;
import com.cituccs.verisafe.dto.review.DismissRequest;
import com.cituccs.verisafe.dto.review.QueueItemDto;
import com.cituccs.verisafe.dto.review.ReportDetailDto;
import com.cituccs.verisafe.dto.review.UpdateAssignmentRequest;
import com.cituccs.verisafe.entity.alerts.Notification;
import com.cituccs.verisafe.entity.alerts.NotificationType;
import com.cituccs.verisafe.entity.common.Role;
import com.cituccs.verisafe.entity.common.User;
import com.cituccs.verisafe.entity.reporting.Corroboration;
import com.cituccs.verisafe.entity.reporting.IncidentReport;
import com.cituccs.verisafe.entity.reporting.ReportStatus;
import com.cituccs.verisafe.entity.review.AssignmentStatus;
import com.cituccs.verisafe.entity.review.FieldAssignment;
import com.cituccs.verisafe.entity.review.Priority;
import com.cituccs.verisafe.entity.review.ReportReview;
import com.cituccs.verisafe.entity.review.ReviewDecision;
import com.cituccs.verisafe.exception.BadRequestException;
import com.cituccs.verisafe.exception.NotFoundException;
import com.cituccs.verisafe.repository.alerts.NotificationRepository;
import com.cituccs.verisafe.repository.common.UserRepository;
import com.cituccs.verisafe.repository.reporting.CorroborationRepository;
import com.cituccs.verisafe.repository.reporting.IncidentReportRepository;
import com.cituccs.verisafe.repository.reporting.ReportMediaRepository;
import com.cituccs.verisafe.repository.review.FieldAssignmentRepository;
import com.cituccs.verisafe.repository.review.ReportReviewRepository;

@ReviewFeature
@Service
public class ReviewService {

    private static final List<ReportStatus> QUEUE_STATUSES =
            List.of(ReportStatus.UNVERIFIED, ReportStatus.PENDING_REVIEW);
    private static final List<String> DISMISS_REASONS =
            List.of("False report", "Duplicate", "Insufficient information", "Other");

    private final IncidentReportRepository reportRepository;
    private final CorroborationRepository corroborationRepository;
    private final ReportMediaRepository mediaRepository;
    private final UserRepository userRepository;
    private final ReportReviewRepository reviewRepository;
    private final FieldAssignmentRepository assignmentRepository;
    private final NotificationRepository notificationRepository;

    public ReviewService(IncidentReportRepository reportRepository, CorroborationRepository corroborationRepository,
            ReportMediaRepository mediaRepository, UserRepository userRepository,
            ReportReviewRepository reviewRepository, FieldAssignmentRepository assignmentRepository,
            NotificationRepository notificationRepository) {
        this.reportRepository = reportRepository;
        this.corroborationRepository = corroborationRepository;
        this.mediaRepository = mediaRepository;
        this.userRepository = userRepository;
        this.reviewRepository = reviewRepository;
        this.assignmentRepository = assignmentRepository;
        this.notificationRepository = notificationRepository;
    }

    /** Lists reports waiting for review: most severe first, then most corroborated, then newest. */
    @Transactional(readOnly = true)
    public List<QueueItemDto> getQueue() {
        List<QueueItemDto> queue = new ArrayList<>();
        for (IncidentReport report : reportRepository.findByStatusIn(QUEUE_STATUSES)) {
            int corroborationCount = corroborationRepository.findByPrimaryReportOrMatchingReport(report, report).size();
            queue.add(new QueueItemDto(
                    report.getReportId(),
                    report.getCategory().getName(),
                    report.getCategory().getSeverityWeight(),
                    report.getStatus(),
                    corroborationCount,
                    reporterName(report),
                    report.getCreatedAt()));
        }
        queue.sort(Comparator.comparingInt(QueueItemDto::severityWeight).reversed()
                .thenComparing(Comparator.comparingInt(QueueItemDto::corroborationCount).reversed())
                .thenComparing(Comparator.comparing(QueueItemDto::createdAt).reversed()));
        return queue;
    }

    /** Returns one report with the reports that corroborate it. */
    @Transactional(readOnly = true)
    public ReportDetailDto getReport(Long reportId) {
        return toDetail(findReport(reportId));
    }

    /** Sets the report to CONFIRMED, saves the review, assigns the chosen officers and notifies the reporter. */
    @Transactional
    public ReportDetailDto confirm(User reviewer, Long reportId, ConfirmRequest request) {
        requireSecurity(reviewer);
        IncidentReport report = findReport(reportId);
        requireWaitingForReview(report);

        List<User> officers = new ArrayList<>();
        for (Long officerId : new LinkedHashSet<>(request.officerIds())) {
            User officer = userRepository.findById(officerId).orElse(null);
            if (officer == null || officer.getRole() != Role.SECURITY) {
                throw new BadRequestException("User " + officerId + " is not a security officer.");
            }
            officers.add(officer);
        }

        report.setStatus(ReportStatus.CONFIRMED);
        reportRepository.save(report);
        ReportReview review = reviewRepository.save(new ReportReview(report, reviewer, ReviewDecision.CONFIRMED,
                request.priority(), null, null));
        for (User officer : officers) {
            assignmentRepository.save(new FieldAssignment(report, officer, AssignmentStatus.ASSIGNED, null));
        }
        notificationRepository.save(notificationFor(review));
        return toDetail(report);
    }

    /** Sets the report to DISMISSED, saves the review with the reason and notifies the reporter. */
    @Transactional
    public ReportDetailDto dismiss(User reviewer, Long reportId, DismissRequest request) {
        requireSecurity(reviewer);
        if (!DISMISS_REASONS.contains(request.reason())) {
            throw new BadRequestException("Reason must be one of: " + String.join(", ", DISMISS_REASONS) + ".");
        }
        String reason = request.reason();
        if (reason.equals("Other")) {
            if (request.note() == null || request.note().isBlank()) {
                throw new BadRequestException("A note is required when the reason is Other.");
            }
            reason = "Other: " + request.note().trim();
        }

        IncidentReport report = findReport(reportId);
        requireWaitingForReview(report);
        report.setStatus(ReportStatus.DISMISSED);
        reportRepository.save(report);
        ReportReview review = reviewRepository.save(
                new ReportReview(report, reviewer, ReviewDecision.DISMISSED, null, reason, null));
        notificationRepository.save(notificationFor(review));
        return toDetail(report);
    }

    /** Lists the signed-in officer's field assignments. */
    @Transactional(readOnly = true)
    public List<AssignmentDto> getMyAssignments(User officer) {
        List<AssignmentDto> assignments = new ArrayList<>();
        for (FieldAssignment assignment : assignmentRepository.findByOfficer(officer)) {
            assignments.add(toAssignment(assignment));
        }
        return assignments;
    }

    /** Changes the status of an assignment, only for the officer it is assigned to. */
    @Transactional
    public AssignmentDto updateAssignment(User officer, Long assignmentId, UpdateAssignmentRequest request) {
        FieldAssignment assignment = assignmentRepository.findById(assignmentId)
                .filter(found -> found.getOfficer().getUserId().equals(officer.getUserId()))
                .orElseThrow(() -> new NotFoundException("No assignment with id " + assignmentId + "."));
        assignment.setStatus(request.status());
        return toAssignment(assignmentRepository.save(assignment));
    }

    /** Builds the unread notification that tells the reporter about a review, with the reason when dismissed. */
    public static Notification notificationFor(ReportReview review) {
        IncidentReport report = review.getReport();
        String displayId = String.format(Locale.ROOT, "CSR-%04d", report.getReportId());
        boolean confirmed = review.getDecision() == ReviewDecision.CONFIRMED;
        String message = confirmed
                ? "Your report " + displayId + " was confirmed. Security is responding."
                : "Your report " + displayId + " was dismissed. Reason: " + review.getReason() + ".";
        return new Notification(report.getUser(), report,
                confirmed ? NotificationType.REPORT_CONFIRMED : NotificationType.REPORT_DISMISSED,
                message, false, review.getReviewedAt());
    }

    private IncidentReport findReport(Long reportId) {
        return reportRepository.findById(reportId)
                .orElseThrow(() -> new NotFoundException("No incident report with id " + reportId + "."));
    }

    private void requireSecurity(User user) {
        if (user.getRole() != Role.SECURITY) {
            throw new BadRequestException("Only security officers can review reports.");
        }
    }

    private void requireWaitingForReview(IncidentReport report) {
        if (!QUEUE_STATUSES.contains(report.getStatus())) {
            throw new BadRequestException("Report " + report.getReportId() + " is already " + report.getStatus() + ".");
        }
    }

    private String reporterName(IncidentReport report) {
        return report.isAnonymousFlag() ? "Anonymous reporter" : report.getUser().getName();
    }

    private ReportDetailDto toDetail(IncidentReport report) {
        List<CorroborationDto> corroborations = new ArrayList<>();
        for (Corroboration link : corroborationRepository.findByPrimaryReportOrMatchingReport(report, report)) {
            IncidentReport other = link.getPrimaryReport().getReportId().equals(report.getReportId())
                    ? link.getMatchingReport()
                    : link.getPrimaryReport();
            corroborations.add(new CorroborationDto(
                    other.getReportId(),
                    other.getCategory().getName(),
                    other.getLatitude(),
                    other.getLongitude(),
                    link.getDistanceMeters(),
                    other.getCreatedAt()));
        }
        return new ReportDetailDto(
                report.getReportId(),
                report.getCategory().getName(),
                report.getCategory().getSeverityWeight(),
                report.getStatus(),
                report.getDescription(),
                report.getLatitude(),
                report.getLongitude(),
                reporterName(report),
                report.getOccurredAt(),
                report.getCreatedAt(),
                mediaRepository.findByReport(report).size(),
                corroborations);
    }

    private AssignmentDto toAssignment(FieldAssignment assignment) {
        IncidentReport report = assignment.getReport();
        Priority priority = reviewRepository.findFirstByReportOrderByReviewedAtDesc(report)
                .map(ReportReview::getPriorityLevel)
                .orElse(null);
        return new AssignmentDto(
                assignment.getAssignmentId(),
                report.getReportId(),
                report.getCategory().getName(),
                report.getLatitude(),
                report.getLongitude(),
                priority,
                assignment.getStatus());
    }
}
