// Owner: Cedeño
package com.cituccs.verisafe.dto.review;

import java.time.LocalDateTime;

import com.cituccs.verisafe.entity.reporting.ReportStatus;

public record QueueItemDto(
        Long reportId,
        String category,
        int severityWeight,
        ReportStatus status,
        int corroborationCount,
        String reporterName,
        LocalDateTime createdAt) {
}
