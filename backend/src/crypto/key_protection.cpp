#include "desktop_locker/crypto/key_protection.hpp"

#include <sodium.h>

#include <algorithm>
#include <array>
#include <cstring>

namespace desktop_locker::crypto {
namespace {

constexpr std::size_t kMaxPasswordBytes = 1024;
constexpr std::size_t kMaxVaultIdBytes = 128;
constexpr std::string_view kAssociatedDataPrefix = "DesktopLocker:VEK:v1:";

bool sodiumReady() noexcept {
    return sodium_init() >= 0;
}

bool validVaultId(std::string_view vaultId) noexcept {
    if (vaultId.empty() || vaultId.size() > kMaxVaultIdBytes) return false;
    return std::none_of(vaultId.begin(), vaultId.end(), [](char value) { return value == '\0'; });
}

struct AssociatedData final {
    std::array<std::uint8_t, kAssociatedDataPrefix.size() + kMaxVaultIdBytes> bytes{};
    std::size_t size = 0;
};

AssociatedData makeAssociatedData(std::string_view vaultId) noexcept {
    AssociatedData result;
    result.size = kAssociatedDataPrefix.size() + vaultId.size();
    std::memcpy(result.bytes.data(), kAssociatedDataPrefix.data(), kAssociatedDataPrefix.size());
    std::memcpy(result.bytes.data() + kAssociatedDataPrefix.size(), vaultId.data(), vaultId.size());
    return result;
}

bool validEnvelope(const KeyEnvelope& envelope) noexcept {
    return envelope.version == kKeyEnvelopeVersion;
}

std::optional<KeyEnvelope> wrap(
    std::span<const std::uint8_t> vek,
    std::span<const std::uint8_t> wrappingKey,
    std::string_view vaultId,
    bool includeSalt) noexcept {
    if (!sodiumReady() || vek.size() != kVekBytes || wrappingKey.size() != kVekBytes || !validVaultId(vaultId)) return std::nullopt;

    KeyEnvelope envelope;
    const auto associatedData = makeAssociatedData(vaultId);
    if (includeSalt) randombytes_buf(envelope.salt.data(), envelope.salt.size());
    randombytes_buf(envelope.nonce.data(), envelope.nonce.size());

    unsigned long long ciphertextSize = 0;
    const auto result = crypto_aead_xchacha20poly1305_ietf_encrypt(
        envelope.ciphertext.data(),
        &ciphertextSize,
        vek.data(),
        static_cast<unsigned long long>(vek.size()),
        associatedData.bytes.data(),
        static_cast<unsigned long long>(associatedData.size),
        nullptr,
        envelope.nonce.data(),
        wrappingKey.data());
    if (result != 0 || ciphertextSize != envelope.ciphertext.size()) return std::nullopt;
    return envelope;
}

std::optional<SecureBytes> unwrap(
    const KeyEnvelope& envelope,
    std::span<const std::uint8_t> wrappingKey,
    std::string_view vaultId) noexcept {
    if (!sodiumReady() || !validEnvelope(envelope) || wrappingKey.size() != kVekBytes || !validVaultId(vaultId)) return std::nullopt;

    auto vek = SecureBytes::allocate(kVekBytes);
    if (!vek) return std::nullopt;
    const auto associatedData = makeAssociatedData(vaultId);
    unsigned long long vekSize = 0;
    const auto result = crypto_aead_xchacha20poly1305_ietf_decrypt(
        vek->bytes().data(),
        &vekSize,
        nullptr,
        envelope.ciphertext.data(),
        static_cast<unsigned long long>(envelope.ciphertext.size()),
        associatedData.bytes.data(),
        static_cast<unsigned long long>(associatedData.size),
        envelope.nonce.data(),
        wrappingKey.data());
    if (result != 0 || vekSize != kVekBytes) return std::nullopt;
    return vek;
}

} // namespace

SecureBytes::SecureBytes(std::uint8_t* data, std::size_t size) noexcept : data_(data), size_(size) {}

SecureBytes::~SecureBytes() {
    reset();
}

SecureBytes::SecureBytes(SecureBytes&& other) noexcept : data_(other.data_), size_(other.size_) {
    other.data_ = nullptr;
    other.size_ = 0;
}

SecureBytes& SecureBytes::operator=(SecureBytes&& other) noexcept {
    if (this == &other) return *this;
    reset();
    data_ = other.data_;
    size_ = other.size_;
    other.data_ = nullptr;
    other.size_ = 0;
    return *this;
}

std::optional<SecureBytes> SecureBytes::allocate(std::size_t size) noexcept {
    if (size == 0 || !sodiumReady()) return std::nullopt;
    auto* data = static_cast<std::uint8_t*>(sodium_malloc(size));
    if (data == nullptr) return std::nullopt;
    sodium_memzero(data, size);
    return SecureBytes(data, size);
}

std::span<std::uint8_t> SecureBytes::bytes() noexcept {
    return { data_, size_ };
}

std::span<const std::uint8_t> SecureBytes::bytes() const noexcept {
    return { data_, size_ };
}

SecureBytes::operator bool() const noexcept {
    return data_ != nullptr;
}

void SecureBytes::reset() noexcept {
    if (data_ == nullptr) return;
    sodium_memzero(data_, size_);
    sodium_free(data_);
    data_ = nullptr;
    size_ = 0;
}

std::optional<SecureBytes> KeyProtection::generateVek() noexcept {
    auto vek = SecureBytes::allocate(kVekBytes);
    if (!vek) return std::nullopt;
    randombytes_buf(vek->bytes().data(), vek->bytes().size());
    return vek;
}

std::optional<SecureBytes> KeyProtection::generateRecoverySecret() noexcept {
    auto secret = SecureBytes::allocate(kVekBytes);
    if (!secret) return std::nullopt;
    randombytes_buf(secret->bytes().data(), secret->bytes().size());
    return secret;
}

std::optional<KeyEnvelope> KeyProtection::wrapWithPassword(
    std::span<const std::uint8_t> vek,
    std::span<const std::uint8_t> password,
    std::string_view vaultId) noexcept {
    if (!sodiumReady() || vek.size() != kVekBytes || password.empty() || password.size() > kMaxPasswordBytes || !validVaultId(vaultId)) return std::nullopt;
    auto wrappingKey = SecureBytes::allocate(kVekBytes);
    if (!wrappingKey) return std::nullopt;

    KeyEnvelope envelope;
    randombytes_buf(envelope.salt.data(), envelope.salt.size());
    const auto deriveResult = crypto_pwhash(
        wrappingKey->bytes().data(),
        static_cast<unsigned long long>(wrappingKey->bytes().size()),
        reinterpret_cast<const char*>(password.data()),
        static_cast<unsigned long long>(password.size()),
        envelope.salt.data(),
        crypto_pwhash_OPSLIMIT_MODERATE,
        crypto_pwhash_MEMLIMIT_MODERATE,
        crypto_pwhash_ALG_ARGON2ID13);
    if (deriveResult != 0) return std::nullopt;

    const auto associatedData = makeAssociatedData(vaultId);
    randombytes_buf(envelope.nonce.data(), envelope.nonce.size());
    unsigned long long ciphertextSize = 0;
    const auto encryptResult = crypto_aead_xchacha20poly1305_ietf_encrypt(
        envelope.ciphertext.data(),
        &ciphertextSize,
        vek.data(),
        static_cast<unsigned long long>(vek.size()),
        associatedData.bytes.data(),
        static_cast<unsigned long long>(associatedData.size),
        nullptr,
        envelope.nonce.data(),
        wrappingKey->bytes().data());
    if (encryptResult != 0 || ciphertextSize != envelope.ciphertext.size()) return std::nullopt;
    return envelope;
}

std::optional<SecureBytes> KeyProtection::unwrapWithPassword(
    const KeyEnvelope& envelope,
    std::span<const std::uint8_t> password,
    std::string_view vaultId) noexcept {
    if (!sodiumReady() || !validEnvelope(envelope) || password.empty() || password.size() > kMaxPasswordBytes || !validVaultId(vaultId)) return std::nullopt;
    auto wrappingKey = SecureBytes::allocate(kVekBytes);
    if (!wrappingKey) return std::nullopt;
    const auto deriveResult = crypto_pwhash(
        wrappingKey->bytes().data(),
        static_cast<unsigned long long>(wrappingKey->bytes().size()),
        reinterpret_cast<const char*>(password.data()),
        static_cast<unsigned long long>(password.size()),
        envelope.salt.data(),
        crypto_pwhash_OPSLIMIT_MODERATE,
        crypto_pwhash_MEMLIMIT_MODERATE,
        crypto_pwhash_ALG_ARGON2ID13);
    if (deriveResult != 0) return std::nullopt;
    return unwrap(envelope, wrappingKey->bytes(), vaultId);
}

std::optional<KeyEnvelope> KeyProtection::wrapWithRecoverySecret(
    std::span<const std::uint8_t> vek,
    std::span<const std::uint8_t> recoverySecret,
    std::string_view vaultId) noexcept {
    if (!sodiumReady() || recoverySecret.size() != kVekBytes) return std::nullopt;
    return wrap(vek, recoverySecret, vaultId, true);
}

std::optional<SecureBytes> KeyProtection::unwrapWithRecoverySecret(
    const KeyEnvelope& envelope,
    std::span<const std::uint8_t> recoverySecret,
    std::string_view vaultId) noexcept {
    if (!sodiumReady() || recoverySecret.size() != kVekBytes) return std::nullopt;
    return unwrap(envelope, recoverySecret, vaultId);
}

} // namespace desktop_locker::crypto
