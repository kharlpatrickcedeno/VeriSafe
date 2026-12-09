// Owner: Luyao
package com.cituccs.verisafe.repository.alerts;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.cituccs.verisafe.entity.alerts.Alert;
import com.cituccs.verisafe.entity.alerts.AlertRecipient;
import com.cituccs.verisafe.entity.common.User;

public interface AlertRecipientRepository extends JpaRepository<AlertRecipient, Long> {

    List<AlertRecipient> findByAlert(Alert alert);

    List<AlertRecipient> findByUser(User user);
}
