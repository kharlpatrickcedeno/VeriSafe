// Owner: Luyao
package com.cituccs.verisafe.dto.alerts;

import java.time.LocalDateTime;

import com.cituccs.verisafe.entity.alerts.AlertSeverity;
import com.cituccs.verisafe.entity.alerts.NotificationType;

public record InboxItemDto(
        String kind,
        Long id,
        Long reportId,
        String title,
        String message,
        AlertSeverity severity,
        NotificationType notificationType,
        boolean read,
        LocalDateTime createdAt) {
}
