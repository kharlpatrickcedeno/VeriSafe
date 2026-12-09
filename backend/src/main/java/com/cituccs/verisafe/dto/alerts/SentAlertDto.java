// Owner: Luyao
package com.cituccs.verisafe.dto.alerts;

import java.time.LocalDateTime;

import com.cituccs.verisafe.entity.alerts.AlertSeverity;

public record SentAlertDto(
        Long alertId,
        Long reportId,
        String title,
        String message,
        AlertSeverity severity,
        int radiusMeters,
        String createdByName,
        int recipientCount,
        int deliveredCount,
        int failedCount,
        LocalDateTime createdAt) {
}
