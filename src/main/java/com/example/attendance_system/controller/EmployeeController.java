package com.example.attendance_system.controller;

import com.example.attendance_system.model.Employee;
import com.example.attendance_system.repository.EmployeeRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("/api/employees")
@CrossOrigin(origins = "*")
public class EmployeeController {
    private final EmployeeRepository repo;
    public EmployeeController(EmployeeRepository repo) { this.repo = repo; }

    @GetMapping
    public List<Employee> list() { return repo.findAll(); }

    @PostMapping
    public Employee create(@RequestBody Employee e) { return repo.save(e); }

    @PutMapping("/{id}")
    public ResponseEntity<Employee> update(@PathVariable UUID id, @RequestBody Employee payload) {
        Optional<Employee> maybe = repo.findById(id);
        if (maybe.isEmpty()) return ResponseEntity.notFound().build();
        Employee e = maybe.get();
        e.setEmployeeNumber(payload.getEmployeeNumber());
        e.setFirstName(payload.getFirstName());
        e.setLastName(payload.getLastName());
        e.setTeam(payload.getTeam());
        e.setActive(payload.isActive());
        repo.save(e);
        return ResponseEntity.ok(e);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        if (!repo.existsById(id)) return ResponseEntity.notFound().build();
        repo.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}