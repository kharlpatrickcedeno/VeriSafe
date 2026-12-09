// Owner: Luyao
package com.cituccs.verisafe.dto.alerts;

import java.time.LocalDateTime;

import com.cituccs.verisafe.entity.alerts.AlertSeverity;

public record ActiveAlertDto(
        Long alertId,
        Long reportId,
        String title,
        AlertSeverity severity,
        double latitude,
        double longitude,
        int radiusMeters,
        LocalDateTime createdAt) {
}
