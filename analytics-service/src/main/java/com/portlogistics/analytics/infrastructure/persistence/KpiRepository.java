package com.portlogistics.analytics.infrastructure.persistence;

import com.portlogistics.analytics.application.dto.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * Read-only aggregated SQL queries for operational KPIs.
 * Uses operations database (container, movement, location_slot, vessel tables).
 */
@Repository
public class KpiRepository {

    private static final String TEU_EXPR_C = "CASE WHEN c.size = '40' THEN 2 WHEN c.size = '20' THEN 1 ELSE 1 END";
    private static final String TEU_EXPR_CONTAINER = "CASE WHEN container.size = '40' THEN 2 WHEN container.size = '20' THEN 1 ELSE 1 END";

    private final JdbcTemplate jdbcTemplate;

    public KpiRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    /**
     * Containers currently inside terminal (status != GATED_OUT).
     */
    public ContainersInsideKpi findContainersInside() {
        String sql = """
            SELECT
                COUNT(*) AS cnt,
                COALESCE(SUM(""" + TEU_EXPR_CONTAINER + "), 0) AS teu " +
            "FROM container WHERE status != 'GATED_OUT'";
        return jdbcTemplate.queryForObject(sql, (rs, rowNum) ->
            new ContainersInsideKpi(rs.getLong("cnt"), rs.getLong("teu")));
    }

    public ContainersInsideKpi findContainersInsideByClient(Long clientId) {
        String sql = """
            SELECT
                COUNT(*) AS cnt,
                COALESCE(SUM(""" + TEU_EXPR_CONTAINER + "), 0) AS teu " +
            "FROM container WHERE status != 'GATED_OUT' AND client_id = ?";
        return jdbcTemplate.queryForObject(sql, (rs, rowNum) ->
                new ContainersInsideKpi(rs.getLong("cnt"), rs.getLong("teu")), clientId);
    }

    /**
     * Daily throughput (TEU in/out) for the last N days.
     */
    public List<DailyThroughputKpi> findDailyThroughput(int lastDays) {
        String sql = "SELECT DATE(m.completed_at) AS d, "
            + "COALESCE(SUM(CASE WHEN m.movement_type = 'GATE_IN' THEN " + TEU_EXPR_C + " ELSE 0 END), 0) AS teu_in, "
            + "COALESCE(SUM(CASE WHEN m.movement_type = 'GATE_OUT' THEN " + TEU_EXPR_C + " ELSE 0 END), 0) AS teu_out "
            + "FROM movement m JOIN container c ON c.id = m.container_id "
            + "WHERE m.status = 'COMPLETED' AND m.completed_at IS NOT NULL AND m.movement_type IN ('GATE_IN', 'GATE_OUT') "
            + "GROUP BY DATE(m.completed_at) ORDER BY d DESC LIMIT ?";
        return jdbcTemplate.query(sql, (rs, rowNum) ->
            new DailyThroughputKpi(
                rs.getDate("d").toLocalDate(),
                rs.getLong("teu_in"),
                rs.getLong("teu_out")), lastDays);
    }

    public List<DailyThroughputKpi> findDailyThroughputByClient(Long clientId, int lastDays) {
        String sql = "SELECT DATE(m.completed_at) AS d, "
            + "COALESCE(SUM(CASE WHEN m.movement_type = 'GATE_IN' THEN " + TEU_EXPR_C + " ELSE 0 END), 0) AS teu_in, "
            + "COALESCE(SUM(CASE WHEN m.movement_type = 'GATE_OUT' THEN " + TEU_EXPR_C + " ELSE 0 END), 0) AS teu_out "
            + "FROM movement m JOIN container c ON c.id = m.container_id "
            + "WHERE c.client_id = ? AND m.status = 'COMPLETED' AND m.completed_at IS NOT NULL AND m.movement_type IN ('GATE_IN', 'GATE_OUT') "
            + "GROUP BY DATE(m.completed_at) ORDER BY d DESC LIMIT ?";
        return jdbcTemplate.query(sql, (rs, rowNum) ->
            new DailyThroughputKpi(
                rs.getDate("d").toLocalDate(),
                rs.getLong("teu_in"),
                rs.getLong("teu_out")), clientId, lastDays);
    }

    /**
     * Yard occupancy: occupied / total (FREE + OCCUPIED slots only).
     */
    public YardOccupancyKpi findYardOccupancy() {
        String sql = """
            SELECT
                COUNT(*) AS total,
                COALESCE(SUM(CASE WHEN status = 'OCCUPIED' THEN 1 ELSE 0 END), 0) AS occupied
            FROM location_slot
            WHERE status IN ('FREE', 'OCCUPIED')
            """;
        return jdbcTemplate.queryForObject(sql, (rs, rowNum) -> {
            long total = rs.getLong("total");
            long occupied = rs.getLong("occupied");
            double rate = total > 0 ? (100.0 * occupied / total) : 0.0;
            return new YardOccupancyKpi(total, occupied, Math.round(rate * 100.0) / 100.0);
        });
    }

    public YardOccupancyKpi findYardOccupancyByClient(Long clientId) {
        String sql = """
            SELECT
                (SELECT COUNT(*) FROM location_slot WHERE status IN ('FREE', 'OCCUPIED')) AS total,
                COALESCE((
                    SELECT COUNT(DISTINCT c.current_location_slot_id)
                    FROM container c
                    WHERE c.client_id = ? AND c.status = 'IN_YARD' AND c.current_location_slot_id IS NOT NULL
                ), 0) AS occupied
            """;
        return jdbcTemplate.queryForObject(sql, (rs, rowNum) -> {
            long total = rs.getLong("total");
            long occupied = rs.getLong("occupied");
            double rate = total > 0 ? (100.0 * occupied / total) : 0.0;
            return new YardOccupancyKpi(total, occupied, Math.round(rate * 100.0) / 100.0);
        }, clientId);
    }

    /**
     * Vessel load factor: TEU loaded per vessel (completed LOAD movements).
     */
    public List<VesselLoadFactorKpi> findVesselLoadFactor() {
        String sql = "SELECT v.id AS vessel_id, v.vessel_name, v.voyage_number, COUNT(m.id) AS containers_loaded, "
            + "COALESCE(SUM(" + TEU_EXPR_C + "), 0) AS teu_loaded "
            + "FROM vessel v LEFT JOIN movement m ON m.vessel_id = v.id AND m.movement_type = 'LOAD' AND m.status = 'COMPLETED' "
            + "LEFT JOIN container c ON c.id = m.container_id GROUP BY v.id, v.vessel_name, v.voyage_number ORDER BY teu_loaded DESC";
        return jdbcTemplate.query(sql, (rs, rowNum) ->
            new VesselLoadFactorKpi(
                rs.getLong("vessel_id"),
                rs.getString("vessel_name"),
                rs.getString("voyage_number"),
                rs.getLong("containers_loaded"),
                rs.getLong("teu_loaded")));
    }

    public List<VesselLoadFactorKpi> findVesselLoadFactorByClient(Long clientId) {
        String sql = "SELECT v.id AS vessel_id, v.vessel_name, v.voyage_number, COUNT(m.id) AS containers_loaded, "
            + "COALESCE(SUM(" + TEU_EXPR_C + "), 0) AS teu_loaded "
            + "FROM vessel v LEFT JOIN movement m ON m.vessel_id = v.id AND m.movement_type = 'LOAD' AND m.status = 'COMPLETED' "
            + "LEFT JOIN container c ON c.id = m.container_id AND c.client_id = ? "
            + "GROUP BY v.id, v.vessel_name, v.voyage_number ORDER BY teu_loaded DESC";
        return jdbcTemplate.query(sql, (rs, rowNum) ->
            new VesselLoadFactorKpi(
                rs.getLong("vessel_id"),
                rs.getString("vessel_name"),
                rs.getString("voyage_number"),
                rs.getLong("containers_loaded"),
                rs.getLong("teu_loaded")), clientId);
    }

    /**
     * Average dwell time (hours) for containers that have been gated out.
     */
    public AverageDwellTimeKpi findAverageDwellTime() {
        String sql = """
            SELECT
                AVG(TIMESTAMPDIFF(HOUR, received_at, gated_out_at)) AS avg_hours,
                COUNT(*) AS cnt
            FROM container
            WHERE status = 'GATED_OUT' AND received_at IS NOT NULL AND gated_out_at IS NOT NULL
            """;
        return jdbcTemplate.queryForObject(sql, (rs, rowNum) -> {
            double avg = rs.getObject("avg_hours") != null ? rs.getDouble("avg_hours") : 0.0;
            long cnt = rs.getLong("cnt");
            return new AverageDwellTimeKpi(Math.round(avg * 100.0) / 100.0, cnt);
        });
    }

    public AverageDwellTimeKpi findAverageDwellTimeByClient(Long clientId) {
        String sql = """
            SELECT
                AVG(TIMESTAMPDIFF(HOUR, received_at, gated_out_at)) AS avg_hours,
                COUNT(*) AS cnt
            FROM container
            WHERE client_id = ? AND status = 'GATED_OUT' AND received_at IS NOT NULL AND gated_out_at IS NOT NULL
            """;
        return jdbcTemplate.queryForObject(sql, (rs, rowNum) -> {
            double avg = rs.getObject("avg_hours") != null ? rs.getDouble("avg_hours") : 0.0;
            long cnt = rs.getLong("cnt");
            return new AverageDwellTimeKpi(Math.round(avg * 100.0) / 100.0, cnt);
        }, clientId);
    }
}
