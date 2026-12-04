// Owner: Hermosada
package com.cituccs.verisafe.repository.reporting;

import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.cituccs.verisafe.entity.common.User;
import com.cituccs.verisafe.entity.reporting.IncidentReport;
import com.cituccs.verisafe.entity.reporting.ReportStatus;

public interface IncidentReportRepository extends JpaRepository<IncidentReport, Long> {

    List<IncidentReport> findByStatusIn(Collection<ReportStatus> statuses);

    List<IncidentReport> findByStatus(ReportStatus status);

    List<IncidentReport> findByUserOrderByCreatedAtDesc(User user);
}
