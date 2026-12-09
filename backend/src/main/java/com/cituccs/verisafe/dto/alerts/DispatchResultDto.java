// Owner: Luyao
package com.cituccs.verisafe.dto.alerts;

import java.time.LocalDateTime;
import java.util.List;

import com.cituccs.verisafe.entity.alerts.AlertSeverity;

public record DispatchResultDto(
        Long alertId,
        Long reportId,
        String title,
        AlertSeverity severity,
        int radiusMeters,
        LocalDateTime createdAt,
        int recipientCount,
        int deliveredCount,
        int failedCount,
        List<FailedRecipientDto> failedUsers) {
}
