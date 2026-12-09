// Owner: Luyao
package com.cituccs.verisafe.controller.alerts;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.cituccs.verisafe.config.AlertsFeature;
import com.cituccs.verisafe.config.CurrentUser;
import com.cituccs.verisafe.dto.alerts.InboxDto;
import com.cituccs.verisafe.dto.alerts.InboxItemDto;
import com.cituccs.verisafe.entity.common.User;
import com.cituccs.verisafe.service.alerts.NotificationService;

@AlertsFeature
@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping
    public InboxDto inbox(@CurrentUser User user) {
        return notificationService.getInbox(user);
    }

    @PostMapping("/{notificationId}/read")
    public InboxItemDto markRead(@CurrentUser User user, @PathVariable Long notificationId) {
        return notificationService.markRead(user, notificationId);
    }
}
