package com.example.attendance_system.model;

import jakarta.persistence.*;
import java.time.OffsetDateTime;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "attendance_audit")
public class AttendanceAudit {
    @Id
    @Column(columnDefinition = "BINARY(16)")
    private UUID id;

    @Column(name="attendance_id", columnDefinition = "BINARY(16)")
    private UUID attendanceId;

    @Column(name="employee_id", columnDefinition = "BINARY(16)")
    private UUID employeeId;

    private LocalDate date;
    private String oldStatus;
    private String newStatus;
    private String changedBy;
    private OffsetDateTime changedAt;
    private String reason;

    public AttendanceAudit() { this.id = UUID.randomUUID(); this.changedAt = OffsetDateTime.now(); }
    // getters & setters

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public UUID getAttendanceId() {
        return attendanceId;
    }

    public void setAttendanceId(UUID attendanceId) {
        this.attendanceId = attendanceId;
    }

    public UUID getEmployeeId() {
        return employeeId;
    }

    public void setEmployeeId(UUID employeeId) {
        this.employeeId = employeeId;
    }

    public LocalDate getDate() {
        return date;
    }

    public void setDate(LocalDate date) {
        this.date = date;
    }

    public String getOldStatus() {
        return oldStatus;
    }

    public void setOldStatus(String oldStatus) {
        this.oldStatus = oldStatus;
    }

    public String getNewStatus() {
        return newStatus;
    }

    public void setNewStatus(String newStatus) {
        this.newStatus = newStatus;
    }

    public String getChangedBy() {
        return changedBy;
    }

    public void setChangedBy(String changedBy) {
        this.changedBy = changedBy;
    }

    public OffsetDateTime getChangedAt() {
        return changedAt;
    }

    public void setChangedAt(OffsetDateTime changedAt) {
        this.changedAt = changedAt;
    }

    public String getReason() {
        return reason;
    }

    public void setReason(String reason) {
        this.reason = reason;
    }
}
