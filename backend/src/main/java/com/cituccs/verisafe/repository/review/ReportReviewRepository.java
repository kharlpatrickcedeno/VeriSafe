// Owner: Cedeño
package com.cituccs.verisafe.repository.review;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.cituccs.verisafe.entity.reporting.IncidentReport;
import com.cituccs.verisafe.entity.review.ReportReview;

public interface ReportReviewRepository extends JpaRepository<ReportReview, Long> {

    Optional<ReportReview> findFirstByReportOrderByReviewedAtDesc(IncidentReport report);
}
