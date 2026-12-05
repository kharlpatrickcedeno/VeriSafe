// Owner: Hermosada
package com.cituccs.verisafe.repository.reporting;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.cituccs.verisafe.entity.reporting.IncidentCategory;

public interface IncidentCategoryRepository extends JpaRepository<IncidentCategory, Long> {

    Optional<IncidentCategory> findByName(String name);
}
