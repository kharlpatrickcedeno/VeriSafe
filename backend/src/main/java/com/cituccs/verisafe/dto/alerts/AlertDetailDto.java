// Owner: Luyao
package com.cituccs.verisafe.dto.alerts;

import java.time.LocalDateTime;

import com.cituccs.verisafe.entity.alerts.AlertSeverity;
import com.cituccs.verisafe.entity.alerts.DeliveryStatus;

public record AlertDetailDto(
        Long alertId,
        Long reportId,
        String category,
        String title,
        String message,
        AlertSeverity severity,
        int radiusMeters,
        double latitude,
        double longitude,
        LocalDateTime createdAt,
        DeliveryStatus deliveryStatus) {
}
