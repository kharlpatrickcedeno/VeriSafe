package com.cituccs.verisafe.config;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.core.env.StandardEnvironment;

// Switches are set explicitly so CI's VERISAFE_FEATURES_* environment variables don't affect these tests.
class FeatureSwitchTests {

    @ReportingFeature
    static class ReportingBean {
    }

    @ReviewFeature
    static class ReviewBean {
    }

    @AlertsFeature
    static class AlertsBean {
    }

    @AccountFeature
    static class AccountBean {
    }

    private final ApplicationContextRunner runner = new ApplicationContextRunner()
            .withUserConfiguration(ReportingBean.class, ReviewBean.class, AlertsBean.class, AccountBean.class);

    @Test
    void missingSwitchMeansOn() {
        runner
                .withInitializer(ctx -> ctx.getEnvironment().getPropertySources()
                        .remove(StandardEnvironment.SYSTEM_ENVIRONMENT_PROPERTY_SOURCE_NAME))
                .run(ctx -> {
                    assertThat(ctx).hasSingleBean(ReportingBean.class);
                    assertThat(ctx).hasSingleBean(ReviewBean.class);
                    assertThat(ctx).hasSingleBean(AlertsBean.class);
                    assertThat(ctx).hasSingleBean(AccountBean.class);
                });
    }

    @Test
    void falseTurnsOnlyThatFeatureOff() {
        runner.withPropertyValues(
                "verisafe.features.reporting=true",
                "verisafe.features.review=false",
                "verisafe.features.alerts=true",
                "verisafe.features.account=true")
                .run(ctx -> {
                    assertThat(ctx).doesNotHaveBean(ReviewBean.class);
                    assertThat(ctx).hasSingleBean(ReportingBean.class);
                    assertThat(ctx).hasSingleBean(AlertsBean.class);
                    assertThat(ctx).hasSingleBean(AccountBean.class);
                });
    }

    @Test
    void eachSwitchControlsItsOwnFeature() {
        runner.withPropertyValues(
                "verisafe.features.reporting=false",
                "verisafe.features.review=true",
                "verisafe.features.alerts=false",
                "verisafe.features.account=false")
                .run(ctx -> {
                    assertThat(ctx).doesNotHaveBean(ReportingBean.class);
                    assertThat(ctx).hasSingleBean(ReviewBean.class);
                    assertThat(ctx).doesNotHaveBean(AlertsBean.class);
                    assertThat(ctx).doesNotHaveBean(AccountBean.class);
                });
    }
}
