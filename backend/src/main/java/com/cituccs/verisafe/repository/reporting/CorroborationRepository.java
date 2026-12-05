// Owner: Cedeño
package com.cituccs.verisafe.repository.reporting;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.cituccs.verisafe.entity.reporting.Corroboration;
import com.cituccs.verisafe.entity.reporting.IncidentReport;

public interface CorroborationRepository extends JpaRepository<Corroboration, Long> {

    /** Every row where the report is either side. Pass the same report twice. */
    List<Corroboration> findByPrimaryReportOrMatchingReport(IncidentReport primary, IncidentReport matching);
}
