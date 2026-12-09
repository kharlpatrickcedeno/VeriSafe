// Owner: Luyao
package com.cituccs.verisafe.dto.alerts;

public record RecipientPreviewDto(
        int recipientCount,
        int deliverableCount,
        int failedCount) {
}
