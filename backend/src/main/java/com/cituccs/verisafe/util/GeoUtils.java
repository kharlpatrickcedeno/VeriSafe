// Owner: Common
package com.cituccs.verisafe.util;

public final class GeoUtils {

    private static final double EARTH_RADIUS_M = 6_371_000;
    private static final double METERS_PER_DEGREE = 111_320;

    private GeoUtils() {
    }

    /** Great-circle distance in meters. */
    public static double haversineMeters(double lat1, double lng1, double lat2, double lng2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLng = Math.toRadians(lng2 - lng1);
        double a = Math.pow(Math.sin(dLat / 2), 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2)) * Math.pow(Math.sin(dLng / 2), 2);
        return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(a));
    }

    /** Moves a point by meters north/east (negative = south/west). Returns {lat, lng}. */
    public static double[] offsetMeters(double lat, double lng, double northM, double eastM) {
        double newLat = lat + northM / METERS_PER_DEGREE;
        double newLng = lng + eastM / (METERS_PER_DEGREE * Math.cos(Math.toRadians(lat)));
        return new double[] { newLat, newLng };
    }
}
