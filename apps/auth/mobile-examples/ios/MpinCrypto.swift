import Foundation
import Security

enum MpinCryptoError: Error {
  case keyGenerationFailed
  case keyNotFound
  case publicKeyExportFailed
  case signingFailed
}

final class MpinCrypto {
  private let tagPrefix = "com.pehchan.mpin."

  func generateDeviceKeyPair(deviceId: String) throws -> String {
    let tag = keyTag(deviceId: deviceId)
    let access = SecAccessControlCreateWithFlags(
      nil,
      kSecAttrAccessibleWhenUnlockedThisDeviceOnly,
      [.userPresence],
      nil
    )!

    let attributes: [String: Any] = [
      kSecAttrKeyType as String: kSecAttrKeyTypeRSA,
      kSecAttrKeySizeInBits as String: 2048,
      kSecPrivateKeyAttrs as String: [
        kSecAttrIsPermanent as String: true,
        kSecAttrApplicationTag as String: tag,
        kSecAttrAccessControl as String: access
      ]
    ]

    var error: Unmanaged<CFError>?
    guard let privateKey = SecKeyCreateRandomKey(attributes as CFDictionary, &error),
          let publicKey = SecKeyCopyPublicKey(privateKey) else {
      throw error?.takeRetainedValue() ?? MpinCryptoError.keyGenerationFailed
    }

    return try exportPublicKeyPem(publicKey)
  }

  func signChallenge(deviceId: String, nonce: String) throws -> String {
    let privateKey = try loadPrivateKey(deviceId: deviceId)
    let data = Data(nonce.utf8) as CFData
    var error: Unmanaged<CFError>?

    guard let signature = SecKeyCreateSignature(
      privateKey,
      .rsaSignatureMessagePKCS1v15SHA256,
      data,
      &error
    ) as Data? else {
      throw error?.takeRetainedValue() ?? MpinCryptoError.signingFailed
    }

    return signature.base64EncodedString()
      .replacingOccurrences(of: "+", with: "-")
      .replacingOccurrences(of: "/", with: "_")
      .replacingOccurrences(of: "=", with: "")
  }

  private func loadPrivateKey(deviceId: String) throws -> SecKey {
    let query: [String: Any] = [
      kSecClass as String: kSecClassKey,
      kSecAttrKeyType as String: kSecAttrKeyTypeRSA,
      kSecAttrApplicationTag as String: keyTag(deviceId: deviceId),
      kSecReturnRef as String: true
    ]

    var item: CFTypeRef?
    let status = SecItemCopyMatching(query as CFDictionary, &item)
    guard status == errSecSuccess, let key = item else {
      throw MpinCryptoError.keyNotFound
    }

    return (key as! SecKey)
  }

  private func exportPublicKeyPem(_ publicKey: SecKey) throws -> String {
    var error: Unmanaged<CFError>?
    guard let der = SecKeyCopyExternalRepresentation(publicKey, &error) as Data? else {
      throw error?.takeRetainedValue() ?? MpinCryptoError.publicKeyExportFailed
    }

    let body = der.base64EncodedString()
      .chunked(into: 64)
      .joined(separator: "\n")
    return "-----BEGIN RSA PUBLIC KEY-----\n\(body)\n-----END RSA PUBLIC KEY-----"
  }

  private func keyTag(deviceId: String) -> Data {
    return Data("\(tagPrefix)\(deviceId)".utf8)
  }
}

private extension String {
  func chunked(into size: Int) -> [String] {
    var chunks: [String] = []
    var start = startIndex
    while start < endIndex {
      let end = index(start, offsetBy: size, limitedBy: endIndex) ?? endIndex
      chunks.append(String(self[start..<end]))
      start = end
    }
    return chunks
  }
}
