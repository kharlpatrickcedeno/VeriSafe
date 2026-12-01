// Owner: Common
package com.cituccs.verisafe.config;

import java.lang.annotation.Documented;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;

/** On unless verisafe.features.reporting=false. For controllers, services and seeders, not entities or repositories. */
@Target({ ElementType.TYPE, ElementType.METHOD })
@Retention(RetentionPolicy.RUNTIME)
@Documented
@ConditionalOnProperty(prefix = "verisafe.features", name = "reporting", havingValue = "true", matchIfMissing = true)
public @interface ReportingFeature {
}
