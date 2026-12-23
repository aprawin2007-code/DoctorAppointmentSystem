package com.medibook.service;

import com.medibook.dto.SettingsResponse;
import com.medibook.dto.SettingsUpdateRequest;
import com.medibook.entity.AppSettings;
import com.medibook.entity.Role;
import com.medibook.repository.AppSettingsRepository;
import com.medibook.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Objects;

@Service
@RequiredArgsConstructor
public class SettingsService {

    public static final Long DEFAULT_SETTINGS_ID = 1L;

    private final AppSettingsRepository settingsRepository;
    private final UserRepository userRepository;

    @Transactional
    public AppSettings getOrCreateSettings() {
        return settingsRepository.findById(Objects.requireNonNull(DEFAULT_SETTINGS_ID))
                .orElseGet(() -> settingsRepository.save(Objects.requireNonNull(AppSettings.builder()
                        .id(DEFAULT_SETTINGS_ID)
                        .currencyCode("USD")
                        .currencyName("US Dollar")
                        .currencySymbol("$")
                        .exchangeRate(BigDecimal.ONE)
                        .updatedAt(LocalDateTime.now())
                        .build())));
    }

    @Transactional
    public SettingsResponse getPublicSettings() {
        AppSettings settings = getOrCreateSettings();
        return toResponse(settings);
    }

    @Transactional
    public SettingsResponse updateSettings(SettingsUpdateRequest request) {
        AppSettings settings = getOrCreateSettings();
        settings.setCurrencyCode(request.getCurrencyCode().trim().toUpperCase());
        settings.setCurrencyName(request.getCurrencyName().trim());
        settings.setCurrencySymbol(request.getCurrencySymbol().trim());
        settings.setExchangeRate(request.getExchangeRate());
        settings.setUpdatedAt(LocalDateTime.now());
        AppSettings saved = settingsRepository.save(Objects.requireNonNull(settings));
        return toResponse(saved);
    }

    private SettingsResponse toResponse(AppSettings s) {
        boolean hasAdmin = userRepository.countByRole(Role.ADMIN) > 0;
        return SettingsResponse.builder()
                .currencyCode(s.getCurrencyCode())
                .currencyName(s.getCurrencyName())
                .currencySymbol(s.getCurrencySymbol())
                .exchangeRate(s.getExchangeRate())
                .hasAdmin(hasAdmin)
                .updatedAt(s.getUpdatedAt())
                .build();
    }
}
