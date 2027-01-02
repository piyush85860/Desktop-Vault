#pragma once

#include <array>
#include <cstddef>
#include <cstdint>
#include <optional>
#include <span>
#include <string_view>

namespace desktop_locker::crypto {

inline constexpr std::size_t kVekBytes = 32;
inline constexpr std::size_t kPasswordSaltBytes = 16;
inline constexpr std::size_t kAeadNonceBytes = 24;
inline constexpr std::size_t kWrappedVekBytes = kVekBytes + 16;
inline constexpr std::uint32_t kKeyEnvelopeVersion = 1;

// Sensitive bytes are held in locked, guarded libsodium memory and wiped on destruction.
class SecureBytes final {
public:
    SecureBytes() noexcept = default;
    ~SecureBytes();

    SecureBytes(const SecureBytes&) = delete;
    SecureBytes& operator=(const SecureBytes&) = delete;
    SecureBytes(SecureBytes&& other) noexcept;
    SecureBytes& operator=(SecureBytes&& other) noexcept;

    [[nodiscard]] static std::optional<SecureBytes> allocate(std::size_t size) noexcept;
    [[nodiscard]] std::span<std::uint8_t> bytes() noexcept;
    [[nodiscard]] std::span<const std::uint8_t> bytes() const noexcept;
    [[nodiscard]] explicit operator bool() const noexcept;

private:
    SecureBytes(std::uint8_t* data, std::size_t size) noexcept;
    void reset() noexcept;

    std::uint8_t* data_ = nullptr;
    std::size_t size_ = 0;
};

// Serialized storage is intentionally left to the vault metadata layer. The caller
// should persist one envelope for the master password and a separate one for recovery.
struct KeyEnvelope final {
    std::uint32_t version = kKeyEnvelopeVersion;
    std::array<std::uint8_t, kPasswordSaltBytes> salt{};
    std::array<std::uint8_t, kAeadNonceBytes> nonce{};
    std::array<std::uint8_t, kWrappedVekBytes> ciphertext{};
};

class KeyProtection final {
public:
    [[nodiscard]] static std::optional<SecureBytes> generateVek() noexcept;
    [[nodiscard]] static std::optional<SecureBytes> generateRecoverySecret() noexcept;

    // Password bytes and recovery bytes are never retained after these calls.
    [[nodiscard]] static std::optional<KeyEnvelope> wrapWithPassword(
        std::span<const std::uint8_t> vek,
        std::span<const std::uint8_t> password,
        std::string_view vaultId) noexcept;

    [[nodiscard]] static std::optional<SecureBytes> unwrapWithPassword(
        const KeyEnvelope& envelope,
        std::span<const std::uint8_t> password,
        std::string_view vaultId) noexcept;

    // Recovery secrets are independently generated 32-byte random values.
    [[nodiscard]] static std::optional<KeyEnvelope> wrapWithRecoverySecret(
        std::span<const std::uint8_t> vek,
        std::span<const std::uint8_t> recoverySecret,
        std::string_view vaultId) noexcept;

    [[nodiscard]] static std::optional<SecureBytes> unwrapWithRecoverySecret(
        const KeyEnvelope& envelope,
        std::span<const std::uint8_t> recoverySecret,
        std::string_view vaultId) noexcept;
};

} // namespace desktop_locker::crypto
