package com.medibook.dto;

import com.medibook.entity.Role;
import jakarta.validation.constraints.*;
import lombok.*;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class RegisterRequest {

    @NotBlank(message = "Full name is required")
    @Size(min = 2, max = 120, message = "Full name must be between 2 and 120 characters")
    private String fullName;

    @NotBlank(message = "Email is required")
    @Email(message = "Please provide a valid email address")
    private String email;

    @NotBlank(message = "Password is required")
    @Size(min = 6, max = 100, message = "Password must be at least 6 characters")
    private String password;

    @Size(max = 30, message = "Phone number is too long")
    private String phone;

    @NotNull(message = "Role is required")
    private Role role;

    // Optional fields used when registering as DOCTOR
    private String specialization;
    private Integer experienceYears;
    private BigDecimal consultationFee;
    private String clinicAddress;
    private String bio;
}
