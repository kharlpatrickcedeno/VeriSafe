// Owner: Cedeño
package com.cituccs.verisafe.repository.review;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.cituccs.verisafe.entity.common.User;
import com.cituccs.verisafe.entity.reporting.IncidentReport;
import com.cituccs.verisafe.entity.review.FieldAssignment;

public interface FieldAssignmentRepository extends JpaRepository<FieldAssignment, Long> {

    List<FieldAssignment> findByOfficer(User officer);

    List<FieldAssignment> findByReport(IncidentReport report);
}
