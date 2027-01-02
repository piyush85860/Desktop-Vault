#pragma once

#include "desktop_locker/crypto/key_protection.hpp"

#include <cstdint>
#include <optional>
#include <span>
#include <string_view>

namespace desktop_locker {

struct VaultKeyMaterial final {
    crypto::SecureBytes vek;
    crypto::SecureBytes recoverySecret;
    crypto::KeyEnvelope passwordEnvelope;
    crypto::KeyEnvelope recoveryEnvelope;
};

class Backend final {
public:
    [[nodiscard]] static std::optional<VaultKeyMaterial> createVaultKeyMaterial(
        std::span<const std::uint8_t> password,
        std::string_view vaultId) noexcept;

    [[nodiscard]] static std::optional<crypto::SecureBytes> unlockWithPassword(
        const crypto::KeyEnvelope& envelope,
        std::span<const std::uint8_t> password,
        std::string_view vaultId) noexcept;

    [[nodiscard]] static std::optional<crypto::SecureBytes> unlockWithRecoverySecret(
        const crypto::KeyEnvelope& envelope,
        std::span<const std::uint8_t> recoverySecret,
        std::string_view vaultId) noexcept;
};

} // namespace desktop_locker
