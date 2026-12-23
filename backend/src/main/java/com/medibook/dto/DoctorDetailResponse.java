package com.medibook.dto;

import lombok.*;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DoctorDetailResponse {
    private Long id;
    private Long userId;
    private String fullName;
    private String email;
    private String phone;
    private String specialization;
    private Integer experienceYears;
    private BigDecimal consultationFee;
    private String clinicAddress;
    private String bio;
    private List<AvailabilityResponse> availabilities;
}
