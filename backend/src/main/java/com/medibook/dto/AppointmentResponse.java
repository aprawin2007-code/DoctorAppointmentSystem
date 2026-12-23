package com.medibook.dto;

import com.medibook.entity.AppointmentStatus;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AppointmentResponse {
    private Long id;
    private Long patientId;
    private String patientName;
    private String patientEmail;
    private String patientPhone;
    private Long doctorId;
    private String doctorName;
    private String doctorSpecialization;
    private String clinicAddress;
    private BigDecimal consultationFee;
    private LocalDate appointmentDate;
    private LocalTime startTime;
    private AppointmentStatus status;
    private String symptoms;
    private LocalDateTime createdAt;
}
