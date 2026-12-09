// Owner: Luyao
package com.cituccs.verisafe.dto.alerts;

import java.util.List;

public record AlertOverviewDto(
        List<UnalertedReportDto> unalertedReports,
        List<SentAlertDto> sentAlerts) {
}
