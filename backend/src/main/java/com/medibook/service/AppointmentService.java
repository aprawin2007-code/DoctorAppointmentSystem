package com.medibook.service;

import com.medibook.dto.AppointmentRequest;
import com.medibook.dto.AppointmentResponse;
import com.medibook.entity.*;
import com.medibook.exception.BadRequestException;
import com.medibook.exception.ConflictException;
import com.medibook.exception.ForbiddenException;
import com.medibook.exception.ResourceNotFoundException;
import com.medibook.repository.AppointmentRepository;
import com.medibook.repository.DoctorRepository;
import com.medibook.repository.UserRepository;
import com.medibook.security.CustomUserDetails;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Objects;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class AppointmentService {

    private final AppointmentRepository appointmentRepository;
    private final DoctorRepository doctorRepository;
    private final UserRepository userRepository;
    private final DoctorService doctorService;

    @Transactional
    public AppointmentResponse bookAppointment(AppointmentRequest request, CustomUserDetails currentUser) {
        User patient = userRepository.findById(Objects.requireNonNull(currentUser.getId(), "User ID must not be null"))
                .orElseThrow(() -> new ResourceNotFoundException("Patient account not found."));

        Doctor doctor = doctorRepository.findById(Objects.requireNonNull(request.getDoctorId(), "Doctor ID must not be null"))
                .orElseThrow(() -> new ResourceNotFoundException("Doctor not found with id: " + request.getDoctorId()));

        LocalDate date = request.getAppointmentDate();
        LocalTime startTime = request.getStartTime();

        if (date.isBefore(LocalDate.now())) {
            throw new BadRequestException("Cannot book an appointment in the past.");
        }
        if (date.equals(LocalDate.now()) && !startTime.isAfter(LocalTime.now())) {
            throw new BadRequestException("Selected time slot has already passed today.");
        }

        if (!doctorService.isSlotWithinSchedule(doctor.getId(), date, startTime)) {
            throw new BadRequestException("The selected time slot is not within the doctor's availability schedule.");
        }

        Optional<Appointment> existingOpt = appointmentRepository
                .findByDoctorIdAndAppointmentDateAndStartTime(doctor.getId(), date, startTime);

        Appointment saved;
        if (existingOpt.isPresent()) {
            Appointment existing = existingOpt.get();
            if (existing.getStatus() != AppointmentStatus.CANCELLED) {
                throw new ConflictException("This time slot is already booked. Please choose another slot.");
            }
            // Reuse cancelled slot row so DB unique constraint (doctor_id, appointment_date, start_time) stays enforced
            existing.setPatient(patient);
            existing.setStatus(AppointmentStatus.PENDING);
            existing.setSymptoms(request.getSymptoms() != null ? request.getSymptoms().trim() : null);
            existing.setCreatedAt(LocalDateTime.now());
            saved = appointmentRepository.save(existing);
        } else {
            Appointment appointment = Appointment.builder()
                    .patient(patient)
                    .doctor(doctor)
                    .appointmentDate(date)
                    .startTime(startTime)
                    .status(AppointmentStatus.PENDING)
                    .symptoms(request.getSymptoms() != null ? request.getSymptoms().trim() : null)
                    .build();
            saved = appointmentRepository.save(Objects.requireNonNull(appointment));
        }

        return toResponse(saved);
    }

    public List<AppointmentResponse> getPatientAppointments(CustomUserDetails currentUser) {
        return appointmentRepository
                .findByPatientIdOrderByAppointmentDateDescStartTimeDesc(currentUser.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public List<AppointmentResponse> getDoctorAppointments(CustomUserDetails currentUser) {
        Doctor doctor = doctorRepository.findByUserId(currentUser.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Doctor profile not found for current user."));

        return appointmentRepository
                .findByDoctorIdOrderByAppointmentDateDescStartTimeDesc(doctor.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public AppointmentResponse updateStatus(Long appointmentId, AppointmentStatus newStatus, CustomUserDetails currentUser) {
        Appointment appointment = appointmentRepository.findById(Objects.requireNonNull(appointmentId, "Appointment ID must not be null"))
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found with id: " + appointmentId));

        AppointmentStatus currentStatus = appointment.getStatus();
        Role role = currentUser.getRole();

        if (role == Role.PATIENT) {
            if (!appointment.getPatient().getId().equals(currentUser.getId())) {
                throw new ForbiddenException("You can only modify your own appointments.");
            }
            if (newStatus != AppointmentStatus.CANCELLED) {
                throw new ForbiddenException("Patients are only allowed to cancel their appointments.");
            }
            if (currentStatus == AppointmentStatus.COMPLETED) {
                throw new BadRequestException("Completed appointments cannot be cancelled.");
            }
            if (currentStatus == AppointmentStatus.CANCELLED) {
                throw new BadRequestException("Appointment is already cancelled.");
            }
        } else if (role == Role.DOCTOR) {
            if (!appointment.getDoctor().getUser().getId().equals(currentUser.getId())) {
                throw new ForbiddenException("You can only manage appointments assigned to you.");
            }
            validateDoctorStatusTransition(currentStatus, newStatus);
        } else if (role == Role.ADMIN) {
            if (newStatus == currentStatus) {
                throw new BadRequestException("Appointment already has status " + newStatus + ".");
            }
        }

        appointment.setStatus(newStatus);
        return toResponse(appointmentRepository.save(appointment));
    }

    private void validateDoctorStatusTransition(AppointmentStatus current, AppointmentStatus target) {
        if (current == target) {
            throw new BadRequestException("Appointment is already " + target + ".");
        }
        if (current == AppointmentStatus.CANCELLED || current == AppointmentStatus.COMPLETED) {
            throw new BadRequestException("Cannot change status of a " + current + " appointment.");
        }
        if (target == AppointmentStatus.PENDING) {
            throw new BadRequestException("Cannot revert an appointment back to PENDING.");
        }
    }

    public AppointmentResponse toResponse(Appointment a) {
        return AppointmentResponse.builder()
                .id(a.getId())
                .patientId(a.getPatient().getId())
                .patientName(a.getPatient().getFullName())
                .patientEmail(a.getPatient().getEmail())
                .patientPhone(a.getPatient().getPhone())
                .doctorId(a.getDoctor().getId())
                .doctorName(a.getDoctor().getUser().getFullName())
                .doctorSpecialization(a.getDoctor().getSpecialization())
                .clinicAddress(a.getDoctor().getClinicAddress())
                .consultationFee(a.getDoctor().getConsultationFee())
                .appointmentDate(a.getAppointmentDate())
                .startTime(a.getStartTime())
                .status(a.getStatus())
                .symptoms(a.getSymptoms())
                .createdAt(a.getCreatedAt())
                .build();
    }
}
