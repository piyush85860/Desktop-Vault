#include "desktop_locker/backend.hpp"

#include <utility>

namespace desktop_locker {

std::optional<VaultKeyMaterial> Backend::createVaultKeyMaterial(
    std::span<const std::uint8_t> password,
    std::string_view vaultId) noexcept {
    auto vek = crypto::KeyProtection::generateVek();
    auto recoverySecret = crypto::KeyProtection::generateRecoverySecret();
    if (!vek || !recoverySecret) return std::nullopt;

    auto passwordEnvelope = crypto::KeyProtection::wrapWithPassword(vek->bytes(), password, vaultId);
    if (!passwordEnvelope) return std::nullopt;
    auto recoveryEnvelope = crypto::KeyProtection::wrapWithRecoverySecret(vek->bytes(), recoverySecret->bytes(), vaultId);
    if (!recoveryEnvelope) return std::nullopt;

    return VaultKeyMaterial{
        std::move(*vek),
        std::move(*recoverySecret),
        std::move(*passwordEnvelope),
        std::move(*recoveryEnvelope),
    };
}

std::optional<crypto::SecureBytes> Backend::unlockWithPassword(
    const crypto::KeyEnvelope& envelope,
    std::span<const std::uint8_t> password,
    std::string_view vaultId) noexcept {
    return crypto::KeyProtection::unwrapWithPassword(envelope, password, vaultId);
}

std::optional<crypto::SecureBytes> Backend::unlockWithRecoverySecret(
    const crypto::KeyEnvelope& envelope,
    std::span<const std::uint8_t> recoverySecret,
    std::string_view vaultId) noexcept {
    return crypto::KeyProtection::unwrapWithRecoverySecret(envelope, recoverySecret, vaultId);
}

} // namespace desktop_locker
