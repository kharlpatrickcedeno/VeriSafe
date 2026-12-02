// Owner: Common
package com.cituccs.verisafe.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;
import org.springframework.validation.annotation.Validated;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

/** The verisafe.* properties. Keep frontend/src/core/config.js in sync. */
@Validated
@ConfigurationProperties(prefix = "verisafe")
public record AppSettings(
        @DefaultValue Features features,
        @NotNull @Valid Corroboration corroboration,
        @NotNull @Valid Campus campus,
        @NotNull @Valid Alerts alerts) {

    public record Features(
            @DefaultValue("true") boolean reporting,
            @DefaultValue("true") boolean review,
            @DefaultValue("true") boolean alerts,
            @DefaultValue("true") boolean account) {
    }

    public record Corroboration(
            @Positive int radiusM,
            @Positive int windowMin,
            @Positive int minMatchingReports) {
    }

    public record Campus(
            double centerLat,
            double centerLng,
            @Positive int onCampusRadiusM) {
    }

    public record Alerts(
            @Positive int activeHours) {
    }
}
