package com.medibook.service;

import com.medibook.dto.*;
import com.medibook.entity.*;
import com.medibook.exception.BadRequestException;
import com.medibook.exception.ConflictException;
import com.medibook.exception.ResourceNotFoundException;
import com.medibook.repository.AppointmentRepository;
import com.medibook.repository.DoctorAvailabilityRepository;
import com.medibook.repository.DoctorRepository;
import com.medibook.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalTime;
import java.util.List;
import java.util.Objects;

@Service
@RequiredArgsConstructor
public class AdminService {

    private final UserRepository userRepository;
    private final DoctorRepository doctorRepository;
    private final DoctorAvailabilityRepository availabilityRepository;
    private final AppointmentRepository appointmentRepository;
    private final PasswordEncoder passwordEncoder;
    private final DoctorService doctorService;
    private final AppointmentService appointmentService;

    public AdminStatsResponse getStats() {
        return AdminStatsResponse.builder()
                .totalDoctors(doctorRepository.count())
                .totalPatients(userRepository.countByRole(Role.PATIENT))
                .totalAppointments(appointmentRepository.count())
                .pendingAppointments(appointmentRepository.countByStatus(AppointmentStatus.PENDING))
                .confirmedAppointments(appointmentRepository.countByStatus(AppointmentStatus.CONFIRMED))
                .completedAppointments(appointmentRepository.countByStatus(AppointmentStatus.COMPLETED))
                .cancelledAppointments(appointmentRepository.countByStatus(AppointmentStatus.CANCELLED))
                .build();
    }

    public List<AppointmentResponse> getAllAppointments() {
        return appointmentRepository.findAllByOrderByAppointmentDateDescStartTimeDesc()
                .stream()
                .map(appointmentService::toResponse)
                .toList();
    }

    public List<UserSummaryResponse> getAllPatients() {
        return userRepository.findByRoleOrderByCreatedAtDesc(Role.PATIENT)
                .stream()
                .map(u -> UserSummaryResponse.builder()
                        .id(u.getId())
                        .fullName(u.getFullName())
                        .email(u.getEmail())
                        .phone(u.getPhone())
                        .role(u.getRole())
                        .createdAt(u.getCreatedAt())
                        .build())
                .toList();
    }

    @Transactional
    public DoctorDetailResponse createDoctor(DoctorRequest request) {
        String email = request.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmail(email)) {
            throw new ConflictException("A user with this email already exists.");
        }
        if (request.getPassword() == null || request.getPassword().length() < 6) {
            throw new BadRequestException("A password of at least 6 characters is required when creating a doctor.");
        }

        User user = userRepository.save(Objects.requireNonNull(User.builder()
                .fullName(request.getFullName().trim())
                .email(email)
                .password(passwordEncoder.encode(request.getPassword()))
                .phone(request.getPhone() != null ? request.getPhone().trim() : null)
                .role(Role.DOCTOR)
                .build()));

        Doctor doctor = doctorRepository.save(Objects.requireNonNull(Doctor.builder()
                .user(user)
                .specialization(request.getSpecialization().trim())
                .experienceYears(request.getExperienceYears())
                .consultationFee(request.getConsultationFee())
                .clinicAddress(request.getClinicAddress() != null ? request.getClinicAddress().trim() : null)
                .bio(request.getBio() != null ? request.getBio().trim() : null)
                .build()));

        // Seed sensible default Mon-Fri schedule so the newly added doctor is immediately bookable
        for (DayOfWeek day : List.of(
                DayOfWeek.MONDAY, DayOfWeek.TUESDAY, DayOfWeek.WEDNESDAY,
                DayOfWeek.THURSDAY, DayOfWeek.FRIDAY
        )) {
            availabilityRepository.save(Objects.requireNonNull(DoctorAvailability.builder()
                    .doctor(doctor)
                    .dayOfWeek(day)
                    .startTime(LocalTime.of(9, 0))
                    .endTime(LocalTime.of(13, 0))
                    .slotDurationMinutes(30)
                    .build()));
        }

        return doctorService.toDoctorDetailResponse(doctor);
    }

    @Transactional
    public void deleteDoctor(Long doctorId) {
        Doctor doctor = doctorRepository.findById(Objects.requireNonNull(doctorId, "Doctor ID must not be null"))
                .orElseThrow(() -> new ResourceNotFoundException("Doctor not found with id: " + doctorId));

        User user = Objects.requireNonNull(doctor.getUser(), "Doctor user must not be null");
        appointmentRepository.deleteByDoctorId(doctorId);
        availabilityRepository.deleteByDoctorId(doctorId);
        doctorRepository.delete(doctor);
        userRepository.delete(user);
    }
}
