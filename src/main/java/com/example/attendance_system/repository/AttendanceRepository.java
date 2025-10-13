package com.example.attendance_system.repository;

import com.example.attendance_system.model.Attendance;
import com.example.attendance_system.model.Employee;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AttendanceRepository extends JpaRepository<Attendance, UUID> {
    Optional<Attendance> findByEmployeeAndDate(Employee employee, LocalDate date);
    List<Attendance> findByDate(LocalDate date);
    List<Attendance> findByEmployee_IdAndDateBetween(UUID employeeId, LocalDate from, LocalDate to);
    List<Attendance> findByDateBetween(LocalDate from, LocalDate to);
}
