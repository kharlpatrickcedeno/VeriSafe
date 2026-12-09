// Owner: Luyao
package com.cituccs.verisafe.dto.alerts;

import java.time.LocalDateTime;

public record MapReportDto(
        Long reportId,
        String category,
        int severityWeight,
        double latitude,
        double longitude,
        LocalDateTime createdAt) {
}
