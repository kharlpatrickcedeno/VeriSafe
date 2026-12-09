// Owner: Luyao
package com.cituccs.verisafe.service.alerts;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.cituccs.verisafe.config.AlertsFeature;
import com.cituccs.verisafe.dto.alerts.InboxDto;
import com.cituccs.verisafe.dto.alerts.InboxItemDto;
import com.cituccs.verisafe.entity.alerts.Alert;
import com.cituccs.verisafe.entity.alerts.AlertRecipient;
import com.cituccs.verisafe.entity.alerts.DeliveryStatus;
import com.cituccs.verisafe.entity.alerts.Notification;
import com.cituccs.verisafe.entity.alerts.NotificationType;
import com.cituccs.verisafe.entity.common.User;
import com.cituccs.verisafe.exception.NotFoundException;
import com.cituccs.verisafe.repository.alerts.AlertRecipientRepository;
import com.cituccs.verisafe.repository.alerts.NotificationRepository;

@AlertsFeature
@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final AlertRecipientRepository alertRecipientRepository;

    public NotificationService(NotificationRepository notificationRepository,
            AlertRecipientRepository alertRecipientRepository) {
        this.notificationRepository = notificationRepository;
        this.alertRecipientRepository = alertRecipientRepository;
    }

    /** Lists the signed-in user's notifications and received alerts newest first, with unread count. */
    @Transactional(readOnly = true)
    public InboxDto getInbox(User user) {
        List<InboxItemDto> items = new ArrayList<>();

        for (Notification notification : notificationRepository.findByUserOrderByCreatedAtDesc(user)) {
            items.add(toNotificationItem(notification));
        }

        for (AlertRecipient recipient : alertRecipientRepository.findByUser(user)) {
            if (recipient.getDeliveryStatus() == DeliveryStatus.FAILED) {
                continue;
            }
            items.add(toAlertItem(recipient));
        }

        items.sort(Comparator.comparing(InboxItemDto::createdAt).reversed());
        int unreadCount = (int) items.stream().filter(item -> !item.read()).count();
        return new InboxDto(unreadCount, items);
    }

    /** Marks one of the signed-in user's notifications as read. */
    @Transactional
    public InboxItemDto markRead(User user, Long notificationId) {
        Notification notification = notificationRepository.findById(notificationId)
                .filter(found -> found.getUser().getUserId().equals(user.getUserId()))
                .orElseThrow(() -> new NotFoundException("No notification with id " + notificationId + "."));
        if (!notification.isRead()) {
            notification.setRead(true);
            notification = notificationRepository.save(notification);
        }
        return toNotificationItem(notification);
    }

    private InboxItemDto toNotificationItem(Notification notification) {
        String title = notification.getType() == NotificationType.REPORT_CONFIRMED
                ? "Report confirmed"
                : "Report dismissed";
        return new InboxItemDto(
                "NOTIFICATION",
                notification.getNotificationId(),
                notification.getReport().getReportId(),
                title,
                notification.getMessage(),
                null,
                notification.getType(),
                notification.isRead(),
                notification.getCreatedAt());
    }

    private InboxItemDto toAlertItem(AlertRecipient recipient) {
        Alert alert = recipient.getAlert();
        return new InboxItemDto(
                "ALERT",
                alert.getAlertId(),
                alert.getReport().getReportId(),
                alert.getTitle(),
                alert.getMessage(),
                alert.getSeverity(),
                null,
                recipient.getDeliveryStatus() == DeliveryStatus.READ,
                alert.getCreatedAt());
    }
}
