// Owner: Luyao
package com.cituccs.verisafe.repository.alerts;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.cituccs.verisafe.entity.alerts.Notification;
import com.cituccs.verisafe.entity.common.User;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    List<Notification> findByUserOrderByCreatedAtDesc(User user);
}
