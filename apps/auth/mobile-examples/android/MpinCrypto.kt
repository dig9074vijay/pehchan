package com.pehchan.auth

import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import java.security.KeyPairGenerator
import java.security.KeyStore
import java.security.PrivateKey
import java.security.Signature

class MpinCrypto(private val keyAliasPrefix: String = "pehchan_mpin_") {
  fun generateDeviceKeyPair(deviceId: String): String {
    val alias = aliasFor(deviceId)
    val generator = KeyPairGenerator.getInstance(KeyProperties.KEY_ALGORITHM_RSA, "AndroidKeyStore")
    val spec = KeyGenParameterSpec.Builder(
      alias,
      KeyProperties.PURPOSE_SIGN or KeyProperties.PURPOSE_VERIFY
    )
      .setKeySize(2048)
      .setDigests(KeyProperties.DIGEST_SHA256)
      .setSignaturePaddings(KeyProperties.SIGNATURE_PADDING_RSA_PKCS1)
      .setUserAuthenticationRequired(true)
      .setUserAuthenticationValidityDurationSeconds(30)
      .setInvalidatedByBiometricEnrollment(false)
      .build()

    generator.initialize(spec)
    val keyPair = generator.generateKeyPair()
    return toPem("PUBLIC KEY", keyPair.public.encoded)
  }

  fun signChallenge(deviceId: String, nonce: String): String {
    val privateKey = loadPrivateKey(deviceId)
    val signer = Signature.getInstance("SHA256withRSA")
    signer.initSign(privateKey)
    signer.update(nonce.toByteArray(Charsets.UTF_8))
    return Base64.encodeToString(signer.sign(), Base64.URL_SAFE or Base64.NO_WRAP or Base64.NO_PADDING)
  }

  private fun loadPrivateKey(deviceId: String): PrivateKey {
    val keyStore = KeyStore.getInstance("AndroidKeyStore")
    keyStore.load(null)
    val entry = keyStore.getEntry(aliasFor(deviceId), null) as? KeyStore.PrivateKeyEntry
      ?: throw IllegalStateException("MPIN key is not registered on this device")
    return entry.privateKey
  }

  private fun aliasFor(deviceId: String): String = "$keyAliasPrefix$deviceId"

  private fun toPem(label: String, der: ByteArray): String {
    val body = Base64.encodeToString(der, Base64.NO_WRAP)
      .chunked(64)
      .joinToString("\n")
    return "-----BEGIN $label-----\n$body\n-----END $label-----"
  }
}
