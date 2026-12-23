package com.medibook.service;

import com.medibook.dto.*;
import com.medibook.entity.*;
import com.medibook.exception.BadRequestException;
import com.medibook.exception.ForbiddenException;
import com.medibook.exception.ResourceNotFoundException;
import com.medibook.repository.AppointmentRepository;
import com.medibook.repository.DoctorAvailabilityRepository;
import com.medibook.repository.DoctorRepository;
import com.medibook.security.CustomUserDetails;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class DoctorService {

    private final DoctorRepository doctorRepository;
    private final DoctorAvailabilityRepository availabilityRepository;
    private final AppointmentRepository appointmentRepository;

    public List<DoctorResponse> getAllDoctors(String specialization) {
        List<Doctor> doctors;
        if (specialization != null && !specialization.trim().isEmpty()) {
            doctors = doctorRepository.findBySpecializationIgnoreCaseContaining(specialization.trim());
        } else {
            doctors = doctorRepository.findAll();
        }
        return doctors.stream()
                .map(this::toDoctorResponse)
                .toList();
    }

    public DoctorDetailResponse getDoctorById(Long id) {
        Doctor doctor = findDoctor(id);
        return toDoctorDetailResponse(doctor);
    }

    public DoctorDetailResponse getDoctorByUserId(Long userId) {
        Doctor doctor = doctorRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Doctor profile not found for current user."));
        return toDoctorDetailResponse(doctor);
    }

    public List<AvailabilityResponse> getDoctorAvailability(Long doctorId) {
        findDoctor(doctorId);
        return availabilityRepository.findByDoctorIdOrderByDayOfWeekAscStartTimeAsc(doctorId)
                .stream()
                .map(this::toAvailabilityResponse)
                .toList();
    }

    public List<SlotResponse> getAvailableSlots(Long doctorId, LocalDate date) {
        findDoctor(doctorId);
        DayOfWeek dayOfWeek = date.getDayOfWeek();

        List<DoctorAvailability> schedules = availabilityRepository
                .findByDoctorIdAndDayOfWeekOrderByStartTimeAsc(doctorId, dayOfWeek);

        if (schedules.isEmpty()) {
            return List.of();
        }

        Set<LocalTime> bookedStartTimes = appointmentRepository
                .findByDoctorIdAndAppointmentDateAndStatusNot(doctorId, date, AppointmentStatus.CANCELLED)
                .stream()
                .map(appt -> appt.getStartTime())
                .collect(Collectors.toSet());

        boolean isToday = date.equals(LocalDate.now());
        LocalTime now = LocalTime.now();

        Map<LocalTime, SlotResponse> slotsMap = new TreeMap<>();
        for (DoctorAvailability schedule : schedules) {
            int duration = schedule.getSlotDurationMinutes();
            LocalTime current = schedule.getStartTime();
            while (!current.plusMinutes(duration).isAfter(schedule.getEndTime())) {
                boolean isBooked = bookedStartTimes.contains(current);
                boolean isPastToday = isToday && !current.isAfter(now);
                if (!isBooked && !isPastToday) {
                    slotsMap.putIfAbsent(current, SlotResponse.builder()
                            .startTime(current)
                            .endTime(current.plusMinutes(duration))
                            .available(true)
                            .build());
                }
                current = current.plusMinutes(duration);
            }
        }

        return new ArrayList<>(slotsMap.values());
    }

    @Transactional
    public AvailabilityResponse addAvailability(Long doctorId, AvailabilityRequest request, CustomUserDetails currentUser) {
        Doctor doctor = findDoctor(doctorId);
        verifyDoctorOwnerOrAdmin(doctor, currentUser);

        if (!request.getEndTime().isAfter(request.getStartTime())) {
            throw new BadRequestException("End time must be after start time.");
        }

        long totalMinutes = java.time.Duration.between(request.getStartTime(), request.getEndTime()).toMinutes();
        if (request.getSlotDurationMinutes() > totalMinutes) {
            throw new BadRequestException("Slot duration cannot be longer than the availability window.");
        }

        // Reject overlapping availability windows on the same day
        List<DoctorAvailability> existing = availabilityRepository
                .findByDoctorIdAndDayOfWeekOrderByStartTimeAsc(doctorId, request.getDayOfWeek());
        for (DoctorAvailability av : existing) {
            boolean overlaps = request.getStartTime().isBefore(av.getEndTime())
                    && request.getEndTime().isAfter(av.getStartTime());
            if (overlaps) {
                throw new BadRequestException(
                        "Availability overlaps with an existing slot on " + request.getDayOfWeek()
                                + " (" + av.getStartTime() + " - " + av.getEndTime() + ")."
                );
            }
        }

        DoctorAvailability saved = availabilityRepository.save(Objects.requireNonNull(DoctorAvailability.builder()
                .doctor(doctor)
                .dayOfWeek(request.getDayOfWeek())
                .startTime(request.getStartTime())
                .endTime(request.getEndTime())
                .slotDurationMinutes(request.getSlotDurationMinutes())
                .build()));

        return toAvailabilityResponse(saved);
    }

    @Transactional
    public void deleteAvailability(Long doctorId, Long availabilityId, CustomUserDetails currentUser) {
        Doctor doctor = findDoctor(doctorId);
        verifyDoctorOwnerOrAdmin(doctor, currentUser);

        DoctorAvailability availability = availabilityRepository.findById(Objects.requireNonNull(availabilityId, "Availability ID must not be null"))
                .orElseThrow(() -> new ResourceNotFoundException("Availability slot not found."));

        if (!availability.getDoctor().getId().equals(doctorId)) {
            throw new ForbiddenException("Availability slot does not belong to this doctor.");
        }

        availabilityRepository.delete(availability);
    }

    @Transactional
    public DoctorDetailResponse updateDoctor(Long doctorId, DoctorRequest request, CustomUserDetails currentUser) {
        Doctor doctor = findDoctor(doctorId);
        verifyDoctorOwnerOrAdmin(doctor, currentUser);

        User user = doctor.getUser();
        user.setFullName(request.getFullName().trim());
        if (request.getPhone() != null) {
            user.setPhone(request.getPhone().trim());
        }

        doctor.setSpecialization(request.getSpecialization().trim());
        doctor.setExperienceYears(request.getExperienceYears());
        doctor.setConsultationFee(request.getConsultationFee());
        doctor.setClinicAddress(request.getClinicAddress() != null ? request.getClinicAddress().trim() : null);
        doctor.setBio(request.getBio() != null ? request.getBio().trim() : null);

        return toDoctorDetailResponse(doctorRepository.save(doctor));
    }

    public boolean isSlotWithinSchedule(Long doctorId, LocalDate date, LocalTime startTime) {
        List<DoctorAvailability> schedules = availabilityRepository
                .findByDoctorIdAndDayOfWeekOrderByStartTimeAsc(doctorId, date.getDayOfWeek());

        for (DoctorAvailability schedule : schedules) {
            int duration = schedule.getSlotDurationMinutes();
            LocalTime current = schedule.getStartTime();
            while (!current.plusMinutes(duration).isAfter(schedule.getEndTime())) {
                if (current.equals(startTime)) {
                    return true;
                }
                current = current.plusMinutes(duration);
            }
        }
        return false;
    }

    public Doctor findDoctor(Long id) {
        return doctorRepository.findById(Objects.requireNonNull(id, "Doctor ID must not be null"))
                .orElseThrow(() -> new ResourceNotFoundException("Doctor not found with id: " + id));
    }

    private void verifyDoctorOwnerOrAdmin(Doctor doctor, CustomUserDetails currentUser) {
        if (currentUser.getRole() == Role.ADMIN) {
            return;
        }
        if (!doctor.getUser().getId().equals(currentUser.getId())) {
            throw new ForbiddenException("You can only manage your own doctor profile and schedule.");
        }
    }

    public DoctorResponse toDoctorResponse(Doctor d) {
        return DoctorResponse.builder()
                .id(d.getId())
                .userId(d.getUser().getId())
                .fullName(d.getUser().getFullName())
                .email(d.getUser().getEmail())
                .phone(d.getUser().getPhone())
                .specialization(d.getSpecialization())
                .experienceYears(d.getExperienceYears())
                .consultationFee(d.getConsultationFee())
                .clinicAddress(d.getClinicAddress())
                .bio(d.getBio())
                .build();
    }

    public DoctorDetailResponse toDoctorDetailResponse(Doctor d) {
        List<AvailabilityResponse> availabilities = availabilityRepository
                .findByDoctorIdOrderByDayOfWeekAscStartTimeAsc(d.getId())
                .stream()
                .map(this::toAvailabilityResponse)
                .toList();

        return DoctorDetailResponse.builder()
                .id(d.getId())
                .userId(d.getUser().getId())
                .fullName(d.getUser().getFullName())
                .email(d.getUser().getEmail())
                .phone(d.getUser().getPhone())
                .specialization(d.getSpecialization())
                .experienceYears(d.getExperienceYears())
                .consultationFee(d.getConsultationFee())
                .clinicAddress(d.getClinicAddress())
                .bio(d.getBio())
                .availabilities(availabilities)
                .build();
    }

    public AvailabilityResponse toAvailabilityResponse(DoctorAvailability av) {
        return AvailabilityResponse.builder()
                .id(av.getId())
                .dayOfWeek(av.getDayOfWeek())
                .startTime(av.getStartTime())
                .endTime(av.getEndTime())
                .slotDurationMinutes(av.getSlotDurationMinutes())
                .build();
    }
}
