// Owner: Common
package com.cituccs.verisafe.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

@Component
public class FeatureSwitchLogger {

    private static final Logger log = LoggerFactory.getLogger(FeatureSwitchLogger.class);

    private final AppSettings settings;

    public FeatureSwitchLogger(AppSettings settings) {
        this.settings = settings;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void logFeatures() {
        AppSettings.Features f = settings.features();
        log.info("VeriSafe features: reporting={}, review={}, alerts={}, account={}",
                onOff(f.reporting()), onOff(f.review()), onOff(f.alerts()), onOff(f.account()));
    }

    private static String onOff(boolean enabled) {
        return enabled ? "ON" : "OFF";
    }
}
