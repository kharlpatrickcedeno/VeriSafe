// Owner: Cedeño
package com.cituccs.verisafe.seed.review;

import java.time.LocalDateTime;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.cituccs.verisafe.config.ReviewFeature;
import com.cituccs.verisafe.entity.common.User;
import com.cituccs.verisafe.entity.reporting.IncidentReport;
import com.cituccs.verisafe.entity.reporting.ReportStatus;
import com.cituccs.verisafe.entity.review.AssignmentStatus;
import com.cituccs.verisafe.entity.review.FieldAssignment;
import com.cituccs.verisafe.entity.review.Priority;
import com.cituccs.verisafe.entity.review.ReportReview;
import com.cituccs.verisafe.entity.review.ReviewDecision;
import com.cituccs.verisafe.repository.common.UserRepository;
import com.cituccs.verisafe.repository.reporting.IncidentReportRepository;
import com.cituccs.verisafe.repository.review.FieldAssignmentRepository;
import com.cituccs.verisafe.repository.review.ReportReviewRepository;
import com.cituccs.verisafe.seed.common.UserSeeder;

@ReviewFeature
@Component
@Order(3)
public class ReviewSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(ReviewSeeder.class);

    private final ReportReviewRepository reviewRepository;
    private final FieldAssignmentRepository assignmentRepository;
    private final IncidentReportRepository reportRepository;
    private final UserRepository userRepository;

    public ReviewSeeder(ReportReviewRepository reviewRepository, FieldAssignmentRepository assignmentRepository,
            IncidentReportRepository reportRepository, UserRepository userRepository) {
        this.reviewRepository = reviewRepository;
        this.assignmentRepository = assignmentRepository;
        this.reportRepository = reportRepository;
        this.userRepository = userRepository;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (reviewRepository.count() > 0) {
            log.info("ReviewSeeder: reviews already present, skipping.");
            return;
        }

        User villanueva = userRepository.findByEmail(UserSeeder.OFFICER_1_EMAIL).orElseThrow();
        User ocampo = userRepository.findByEmail(UserSeeder.OFFICER_2_EMAIL).orElseThrow();
        LocalDateTime now = LocalDateTime.now();

        // Review times from the prototype's seed.ts: 1 hour after the Theft and Facility Hazard reports,
        // 6 minutes after the Fire/Smoke report.
        IncidentReport theft = findReport("Theft", ReportStatus.CONFIRMED);
        if (theft != null) {
            LocalDateTime reviewedAt = now.minusMinutes(25 * 60);
            reviewRepository.save(new ReportReview(theft, villanueva, ReviewDecision.CONFIRMED, Priority.HIGH,
                    null, reviewedAt));
            assignmentRepository.save(new FieldAssignment(theft, villanueva, AssignmentStatus.EN_ROUTE, reviewedAt));
        }

        IncidentReport fire = findReport("Fire/Smoke", ReportStatus.CONFIRMED);
        if (fire != null) {
            LocalDateTime reviewedAt = now.minusMinutes(5 * 60 - 6);
            reviewRepository.save(new ReportReview(fire, villanueva, ReviewDecision.CONFIRMED, Priority.CRITICAL,
                    null, reviewedAt));
            assignmentRepository.save(new FieldAssignment(fire, villanueva, AssignmentStatus.ON_SCENE, reviewedAt));
            assignmentRepository.save(new FieldAssignment(fire, ocampo, AssignmentStatus.ASSIGNED, reviewedAt));
        }

        IncidentReport hazard = findReport("Facility Hazard", ReportStatus.DISMISSED);
        if (hazard != null) {
            reviewRepository.save(new ReportReview(hazard, ocampo, ReviewDecision.DISMISSED, null,
                    "Duplicate", now.minusMinutes(19 * 60)));
        }

        log.info("ReviewSeeder: inserted {} reviews and {} field assignments.",
                reviewRepository.count(), assignmentRepository.count());
    }

    private IncidentReport findReport(String categoryName, ReportStatus status) {
        for (IncidentReport report : reportRepository.findByStatus(status)) {
            if (report.getCategory().getName().equals(categoryName)) {
                return report;
            }
        }
        log.warn("ReviewSeeder: no {} report with status {}, skipping its review.", categoryName, status);
        return null;
    }
}
