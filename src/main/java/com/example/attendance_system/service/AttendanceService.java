package com.example.attendance_system.service;

import com.example.attendance_system.model.Attendance;
import com.example.attendance_system.model.AttendanceAudit;
import com.example.attendance_system.model.Employee;
import com.example.attendance_system.repository.AttendanceAuditRepository;
import com.example.attendance_system.repository.AttendanceRepository;
import com.example.attendance_system.repository.EmployeeRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.*;

@Service
public class AttendanceService {
    private final AttendanceRepository attendanceRepository;
    private final EmployeeRepository employeeRepository;
    private final AttendanceAuditRepository auditRepository;

    public AttendanceService(AttendanceRepository attendanceRepository,
                             EmployeeRepository employeeRepository,
                             AttendanceAuditRepository auditRepository) {
        this.attendanceRepository = attendanceRepository;
        this.employeeRepository = employeeRepository;
        this.auditRepository = auditRepository;
    }

    public List<Map<String, Object>> getAttendanceForDate(LocalDate date) {
        List<Employee> employees = employeeRepository.findAll();
        List<Attendance> attendanceList = attendanceRepository.findByDate(date);
        Map<UUID, Attendance> map = new HashMap<>();
        for (Attendance a : attendanceList) map.put(a.getEmployee().getId(), a);

        List<Map<String, Object>> out = new ArrayList<>();
        for (Employee e : employees) {
            Map<String, Object> row = new HashMap<>();
            row.put("employee", e);
            row.put("attendance", map.get(e.getId()));
            out.add(row);
        }
        return out;
    }

    public Map<LocalDate, List<Attendance>> getAttendanceForMonth(int year, int monthZeroBased) {
        // monthZeroBased: 0=January ... 11=December (match JS)
        LocalDate start = LocalDate.of(year, monthZeroBased + 1, 1);
        LocalDate end = start.withDayOfMonth(start.lengthOfMonth());

        List<Attendance> list = attendanceRepository.findByDateBetween(start, end);
        Map<LocalDate, List<Attendance>> out = new HashMap<>();
        for (Attendance a : list) {
            out.computeIfAbsent(a.getDate(), d -> new ArrayList<>()).add(a);
        }
        return out;
    }

    @Transactional
    public List<Attendance> upsertBulk(LocalDate date, List<Map<String, Object>> updates, String recordedBy) {
        List<Attendance> result = new ArrayList<>();
        for (Map<String, Object> u : updates) {
            UUID employeeId = UUID.fromString((String) u.get("employeeId"));
            String status = (String) u.get("status");
            String leaveReason = (String) u.getOrDefault("leaveReason", null);
            String notes = (String) u.getOrDefault("notes", null);

            Optional<Employee> maybeEmp = employeeRepository.findById(employeeId);
            if (maybeEmp.isEmpty()) continue; // skip invalid

            Employee emp = maybeEmp.get();
            Optional<Attendance> maybeA = attendanceRepository.findByEmployeeAndDate(emp, date);

            Attendance attendance;
            String oldStatus = null;
            if (maybeA.isPresent()) {
                attendance = maybeA.get();
                oldStatus = attendance.getStatus();
                attendance.setStatus(status);
                attendance.setLeaveReason(leaveReason);
                attendance.setNotes(notes);
                attendance.setRecordedBy(recordedBy);
                attendance.setRecordedAt(java.time.OffsetDateTime.now());
            } else {
                attendance = new Attendance();
                attendance.setEmployee(emp);
                attendance.setDate(date);
                attendance.setStatus(status);
                attendance.setLeaveReason(leaveReason);
                attendance.setNotes(notes);
                attendance.setRecordedBy(recordedBy);
                attendance.setRecordedAt(java.time.OffsetDateTime.now());
            }
            attendanceRepository.save(attendance);

            // audit
            AttendanceAudit audit = new AttendanceAudit();
            audit.setAttendanceId(attendance.getId());
            audit.setEmployeeId(emp.getId());
            audit.setDate(date);
            audit.setOldStatus(oldStatus);
            audit.setNewStatus(status);
            audit.setChangedBy(recordedBy);
            auditRepository.save(audit);

            result.add(attendance);
        }
        return result;
    }
}
