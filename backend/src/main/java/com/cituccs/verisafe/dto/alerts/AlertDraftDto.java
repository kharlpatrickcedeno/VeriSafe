// Owner: Luyao
package com.cituccs.verisafe.dto.alerts;

import java.time.LocalDateTime;

import com.cituccs.verisafe.entity.alerts.AlertSeverity;

public record AlertDraftDto(
        Long reportId,
        String category,
        String description,
        double latitude,
        double longitude,
        LocalDateTime createdAt,
        String suggestedTitle,
        AlertSeverity suggestedSeverity,
        int defaultRadiusMeters,
        boolean alreadyHasAlert) {
}
