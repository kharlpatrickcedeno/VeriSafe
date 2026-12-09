// Owner: Luyao
package com.cituccs.verisafe.dto.alerts;

import java.util.List;

public record InboxDto(
        int unreadCount,
        List<InboxItemDto> items) {
}
