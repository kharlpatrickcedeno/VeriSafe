// Owner: Luyao
package com.cituccs.verisafe.repository.alerts;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.cituccs.verisafe.entity.alerts.Alert;
import com.cituccs.verisafe.entity.reporting.IncidentReport;

public interface AlertRepository extends JpaRepository<Alert, Long> {

    List<Alert> findByReport(IncidentReport report);

    List<Alert> findByCreatedAtAfter(LocalDateTime since);
}
