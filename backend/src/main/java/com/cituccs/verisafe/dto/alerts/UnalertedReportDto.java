// Owner: Luyao
package com.cituccs.verisafe.dto.alerts;

import java.time.LocalDateTime;

import com.cituccs.verisafe.entity.alerts.AlertSeverity;

public record UnalertedReportDto(
        Long reportId,
        String category,
        int severityWeight,
        AlertSeverity suggestedSeverity,
        String description,
        double latitude,
        double longitude,
        LocalDateTime occurredAt,
        LocalDateTime createdAt) {
}
