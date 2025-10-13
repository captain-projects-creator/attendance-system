package com.example.attendance_system.repository;

import com.example.attendance_system.model.AttendanceAudit;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.UUID;

public interface AttendanceAuditRepository extends JpaRepository<AttendanceAudit, UUID> {
}
