// Owner: Cedeño
package com.cituccs.verisafe.dto.review;

import java.time.LocalDateTime;
import java.util.List;

import com.cituccs.verisafe.entity.reporting.ReportStatus;

public record ReportDetailDto(
        Long reportId,
        String category,
        int severityWeight,
        ReportStatus status,
        String description,
        double latitude,
        double longitude,
        String reporterName,
        LocalDateTime occurredAt,
        LocalDateTime createdAt,
        int mediaCount,
        List<CorroborationDto> corroborations) {
}
