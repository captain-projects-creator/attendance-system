package com.example.attendance_system.controller;

import com.example.attendance_system.model.Attendance;
import com.example.attendance_system.service.AttendanceService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.*;

@RestController
@RequestMapping("/api/attendance")
@CrossOrigin(origins = "*")
public class AttendanceController {
    private final AttendanceService service;

    public AttendanceController(AttendanceService service) { this.service = service; }

    @GetMapping
    public List<Map<String,Object>> getForDate(@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return service.getAttendanceForDate(date);
    }

    // Bulk upsert
    // Expected body: { "date": "2025-10-13", "recordedBy": "hr", "updates": [ { "employeeId":"uuid", "status":"present", "leaveReason": "", "notes": "" }, ... ] }
    @PostMapping
    public List<Attendance> upsertBulk(@RequestBody Map<String,Object> body) {
        String dateStr = (String) body.get("date");
        LocalDate date = LocalDate.parse(dateStr);
        String recordedBy = (String) body.getOrDefault("recordedBy", "system");
        List<Map<String,Object>> updates = (List<Map<String,Object>>) body.get("updates");
        return service.upsertBulk(date, updates, recordedBy);
    }


    @GetMapping("/month")
    public Map<String, List<Map<String, Object>>> getMonth(
            @RequestParam int year,
            @RequestParam int month // zero-based month (0..11)
    ) {
        Map<LocalDate, List<Attendance>> byDate = service.getAttendanceForMonth(year, month);
        // convert to serializable structure: date string -> list of attendance DTOs
        Map<String, List<Map<String, Object>>> out = new HashMap<>();
        for (Map.Entry<LocalDate, List<Attendance>> e : byDate.entrySet()) {
            List<Map<String, Object>> rows = new ArrayList<>();
            for (Attendance a : e.getValue()) {
                Map<String,Object> r = new HashMap<>();
                r.put("id", a.getId());
                // include employee basic fields
                Map<String,Object> emp = new HashMap<>();
                emp.put("id", a.getEmployee().getId());
                emp.put("employeeNumber", a.getEmployee().getEmployeeNumber());
                emp.put("firstName", a.getEmployee().getFirstName());
                emp.put("lastName", a.getEmployee().getLastName());
                emp.put("team", a.getEmployee().getTeam());
                r.put("employee", emp);
                r.put("status", a.getStatus());
                r.put("leaveReason", a.getLeaveReason());
                r.put("notes", a.getNotes());
                out.computeIfAbsent(e.getKey().toString(), k -> new ArrayList<>()).add(r);
            }
        }
        return out;
    }

}
