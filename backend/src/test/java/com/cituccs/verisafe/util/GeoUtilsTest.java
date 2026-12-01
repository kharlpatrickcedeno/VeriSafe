package com.cituccs.verisafe.util;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

import org.junit.jupiter.api.Test;

class GeoUtilsTest {

    private static final double LAT = 10.29578;
    private static final double LNG = 123.88046;

    @Test
    void samePointIsZeroMeters() {
        assertThat(GeoUtils.haversineMeters(LAT, LNG, LAT, LNG)).isEqualTo(0.0);
    }

    @Test
    void oneDegreeOfLatitudeIsAbout111Km() {
        assertThat(GeoUtils.haversineMeters(0, 0, 1, 0)).isCloseTo(111_195, within(1.0));
    }

    @Test
    void cebuToMandaueIsAbout4Km() {
        assertThat(GeoUtils.haversineMeters(10.3157, 123.8854, 10.3236, 123.9223)).isCloseTo(4_130, within(30.0));
    }

    @Test
    void distanceIsSymmetric() {
        double ab = GeoUtils.haversineMeters(LAT, LNG, 10.2963, 123.8811);
        double ba = GeoUtils.haversineMeters(10.2963, 123.8811, LAT, LNG);
        assertThat(ab).isEqualTo(ba);
    }

    @Test
    void offsetMetersMovesTheRequestedDistance() {
        double[] north = GeoUtils.offsetMeters(LAT, LNG, 25, 0);
        double[] south = GeoUtils.offsetMeters(LAT, LNG, -25, 0);
        assertThat(GeoUtils.haversineMeters(north[0], north[1], south[0], south[1])).isCloseTo(50, within(0.5));

        double[] east = GeoUtils.offsetMeters(LAT, LNG, 0, 100);
        assertThat(GeoUtils.haversineMeters(LAT, LNG, east[0], east[1])).isCloseTo(100, within(0.5));
    }
}
