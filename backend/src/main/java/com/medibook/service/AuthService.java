package com.medibook.service;

import com.medibook.dto.AuthResponse;
import com.medibook.dto.LoginRequest;
import com.medibook.dto.RegisterRequest;
import com.medibook.entity.Doctor;
import com.medibook.entity.Role;
import com.medibook.entity.User;
import com.medibook.exception.BadRequestException;
import com.medibook.exception.ConflictException;
import com.medibook.repository.DoctorRepository;
import com.medibook.repository.UserRepository;
import com.medibook.security.CustomUserDetails;
import com.medibook.security.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Objects;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final DoctorRepository doctorRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();

        if (request.getRole() == Role.ADMIN && userRepository.countByRole(Role.ADMIN) > 0) {
            throw new BadRequestException("An admin account already exists. Admin accounts cannot be self-registered.");
        }

        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new ConflictException("An account with this email already exists.");
        }

        User user = User.builder()
                .fullName(request.getFullName().trim())
                .email(normalizedEmail)
                .password(passwordEncoder.encode(request.getPassword()))
                .phone(request.getPhone() != null ? request.getPhone().trim() : null)
                .role(request.getRole())
                .build();

        User savedUser = userRepository.save(Objects.requireNonNull(user));

        if (savedUser.getRole() == Role.DOCTOR) {
            Doctor doctor = Doctor.builder()
                    .user(savedUser)
                    .specialization(
                            hasText(request.getSpecialization()) ? request.getSpecialization().trim() : "General Medicine"
                    )
                    .experienceYears(request.getExperienceYears() != null && request.getExperienceYears() >= 0
                            ? request.getExperienceYears() : 1)
                    .consultationFee(request.getConsultationFee() != null && request.getConsultationFee().compareTo(BigDecimal.ZERO) >= 0
                            ? request.getConsultationFee() : BigDecimal.valueOf(100))
                    .clinicAddress(hasText(request.getClinicAddress()) ? request.getClinicAddress().trim() : "MediBook Main Clinic")
                    .bio(hasText(request.getBio()) ? request.getBio().trim() : "Board-certified physician dedicated to patient-centered care.")
                    .build();
            doctorRepository.save(Objects.requireNonNull(doctor));
        }

        CustomUserDetails userDetails = new CustomUserDetails(savedUser);
        String token = jwtService.generateToken(userDetails);

        return AuthResponse.builder()
                .token(token)
                .userId(savedUser.getId())
                .fullName(savedUser.getFullName())
                .email(savedUser.getEmail())
                .role(savedUser.getRole())
                .build();
    }

    public AuthResponse login(LoginRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();

        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(normalizedEmail, request.getPassword())
        );

        CustomUserDetails userDetails = (CustomUserDetails) authentication.getPrincipal();
        String token = jwtService.generateToken(userDetails);

        return AuthResponse.builder()
                .token(token)
                .userId(userDetails.getId())
                .fullName(userDetails.getFullName())
                .email(userDetails.getEmail())
                .role(userDetails.getRole())
                .build();
    }

    private boolean hasText(String value) {
        return value != null && !value.trim().isEmpty();
    }
}
