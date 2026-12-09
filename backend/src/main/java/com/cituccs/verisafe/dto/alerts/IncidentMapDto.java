// Owner: Luyao
package com.cituccs.verisafe.dto.alerts;

import java.util.List;

public record IncidentMapDto(
        List<MapReportDto> confirmedReports,
        List<ActiveAlertDto> activeAlerts) {
}
