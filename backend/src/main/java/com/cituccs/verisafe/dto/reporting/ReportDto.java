// Owner: Hermosada
package com.cituccs.verisafe.dto.reporting;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;

import com.cituccs.verisafe.entity.reporting.IncidentReport;
import com.cituccs.verisafe.entity.reporting.ReportStatus;

public record ReportDto(
        Long reportId,
        String displayId,
        CategoryDto category,
        String description,
        double latitude,
        double longitude,
        boolean anonymousFlag,
        ReportStatus status,
        LocalDateTime occurredAt,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        int corroborationCount,
        LocalDateTime pendingReviewAt,
        List<ReportMediaDto> media) {

    public static ReportDto from(IncidentReport report, int corroborationCount,
            LocalDateTime pendingReviewAt, List<ReportMediaDto> media) {
        return new ReportDto(
                report.getReportId(),
                String.format(Locale.ROOT, "CSR-%04d", report.getReportId()),
                CategoryDto.from(report.getCategory()),
                report.getDescription(),
                report.getLatitude(),
                report.getLongitude(),
                report.isAnonymousFlag(),
                report.getStatus(),
                report.getOccurredAt(),
                report.getCreatedAt(),
                report.getUpdatedAt(),
                corroborationCount,
                pendingReviewAt,
                List.copyOf(media));
    }
}
