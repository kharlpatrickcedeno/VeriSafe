// Owner: Cedeño
package com.cituccs.verisafe.dto.review;

import java.time.LocalDateTime;

public record CorroborationDto(
        Long reportId,
        String category,
        double latitude,
        double longitude,
        double distanceMeters,
        LocalDateTime createdAt) {
}
