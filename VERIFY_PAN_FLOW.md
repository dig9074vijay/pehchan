# `verifyPanNumber` — Full Flow

## Validation

1. Load application by ID → **400** if not found
2. Assert `currentStep` is `PAN_VERIFICATION` or `EMAIL_VERIFICATION` → **400** if wrong step
3. Normalise PAN to uppercase, validate format (`ABCDE1234F`) → **400** if invalid
4. Check PAN uniqueness across accounts → **400** if already linked to another account
5. Assert applicant is 18+ → **400** if minor
6. Parse DOB (`DD/MM/YYYY` → `Date`) → **400** if unparseable
7. Derive PAN category from 4th character of PAN
8. Initialise `updatePayload` with: `pan`, `dateOfBirth`, `category`, `isPanVerified`, `panVerificationMode`

---

## Step 1 — CKYC fetch (`getCKycData`)

Calls the PAN verification provider to pull the applicant's Central KYC record.

| Outcome              | Effect                                                                                           |
| -------------------- | ------------------------------------------------------------------------------------------------ |
| Success              | `applyFromCKycData` → writes `ckycData` blob + `fatherName`, `motherName`, `gender` into payload |
| `NO_RECORD`          | Log and continue — no CKYC data, not an error                                                    |
| `PAN_DOB_MISMATCH`   | Set `panDobMismatch = true`, continue without CKYC data                                          |
| Infrastructure error | **500** Unable to verify PAN via CKYC                                                            |

---

## Step 2 — KRA fetch (`getKraData`)

Two-step CVL-KRA flow (PAN status inquiry → PAN details). Fills address/name gaps CKYC left.

| Outcome              | Effect                                                                                                                |
| -------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Success              | `applyFromKraData` → writes `cvlKraData` blob + fills `fatherName`, `motherName`, `gender` where CKYC left them empty |
| `NO_RECORD`          | Log and continue — no KRA data, not an error                                                                          |
| `PAN_DOB_MISMATCH`   | Set `panDobMismatch = true`, continue without KRA data                                                                |
| `KRA_REJECTED`       | **500** Unable to verify PAN via KRA                                                                                  |
| Infrastructure error | **500** Unable to verify PAN via KRA                                                                                  |

---

## Name resolution

Before calling OPV, the best available name is resolved in this order:

```
request.fullName → CKYC full_name → KRA name → existing DB record
```

→ **400** if name cannot be resolved from any source

---

## Step 3 — OPV (`verifyPan`)

Verifies PAN is active in the income-tax database and is Aadhaar-seeded.
Uses resolved name + fatherName (CKYC → KRA → empty string) as matching inputs.

| Outcome                   | Effect                                                      |
| ------------------------- | ----------------------------------------------------------- |
| Infrastructure error      | **500** Unable to process PAN card                          |
| `isPanValid = false`      | ⚠️ Warn only — non-blocking (mirrors Go's `&& false` guard) |
| `isAadhaarLinked = false` | **400** PAN is not linked with Aadhaar                      |
| Success                   | Continue                                                    |

---

## Finalise & Persist

- `nextStep`: `panDobMismatch` → `PAN_VERIFICATION`, otherwise `AADHAAR_VERIFICATION`
- `updatePayload.name`: OPV-returned name (most authoritative) → resolved name fallback
- Single `updateApplication` call writes: `pan`, `dateOfBirth`, `category`, `ckycData`, `cvlKraData`, `name`, `fatherName`, `motherName`, `gender`, `isPanVerified`, `panVerificationMode`, `currentStep`, `nextStep`
- Refresh Redis cache (`application:<id>`, TTL 7 days)
- **200** PAN verified successfully

---

## Error summary

| Step             | Code | Condition                                                  |
| ---------------- | ---- | ---------------------------------------------------------- |
| Load             | 400  | Application not found                                      |
| Validation       | 400  | Wrong step, invalid PAN, duplicate PAN, minor, invalid DOB |
| Name resolution  | 400  | Name empty from all sources                                |
| OPV              | 400  | PAN not linked with Aadhaar                                |
| CKYC / KRA / OPV | 500  | Infrastructure / provider failure                          |
| Persist          | 500  | DB update returned null                                    |

---

## Field precedence

| Field        | Priority                                      |
| ------------ | --------------------------------------------- |
| `name`       | OPV → request body → CKYC → KRA → existing DB |
| `fatherName` | CKYC → KRA → existing DB                      |
| `motherName` | CKYC → KRA → existing DB                      |
| `gender`     | CKYC → KRA → existing DB                      |

## `panDobMismatch` flag

Set by either CKYC or KRA returning `PAN_DOB_MISMATCH`. Keeps `nextStep` at `PAN_VERIFICATION` so the user must re-submit with the correct DOB before advancing to Aadhaar verification.

```

## Step summary

| Step        | Source        | Fatal errors                                    | Non-fatal outcomes                          |
| ----------- | ------------- | ----------------------------------------------- | ------------------------------------------- |
| Validation  | Local         | Invalid format, duplicate PAN, minor            | —                                           |
| **1. CKYC** | `getCKycData` | Infrastructure error                            | `NO_RECORD`, `PAN_DOB_MISMATCH` (sets flag) |
| **2. KRA**  | `getKraData`  | `KRA_REJECTED`, infrastructure error            | `NO_RECORD`, `PAN_DOB_MISMATCH` (sets flag) |
| **3. OPV**  | `verifyPan`   | Infrastructure error, `isAadhaarLinked = false` | `isPanValid = false` (warn only)            |
| Persist     | DB + Redis    | Update failure                                  | —                                           |

## `panDobMismatch` flag

Set by either CKYC or KRA returning `PAN_DOB_MISMATCH`. When set, `nextStep` stays at `PAN_VERIFICATION` instead of advancing to `AADHAAR_VERIFICATION`, preventing the user from progressing until they re-submit with the correct DOB.

## Field precedence (name / fatherName / motherName / gender)

```

CKYC → KRA → existing DB record

```

OPV-returned `name` overrides all of the above for the final persisted value (income-tax database is most authoritative).
```
