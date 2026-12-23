package com.medibook.dto;

import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SettingsResponse {
    private String currencyCode;
    private String currencyName;
    private String currencySymbol;
    private BigDecimal exchangeRate;
    private boolean hasAdmin;
    private LocalDateTime updatedAt;
}
