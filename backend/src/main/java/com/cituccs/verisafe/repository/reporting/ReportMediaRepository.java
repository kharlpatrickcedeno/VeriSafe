// Owner: Hermosada
package com.cituccs.verisafe.repository.reporting;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.cituccs.verisafe.entity.reporting.IncidentReport;
import com.cituccs.verisafe.entity.reporting.ReportMedia;

public interface ReportMediaRepository extends JpaRepository<ReportMedia, Long> {

    List<ReportMedia> findByReport(IncidentReport report);
}
