import assert from "node:assert/strict";
import test from "node:test";
import { isExpiredMailLink } from "./AuthContext";
import { translateError } from "./AuthDialog";

test("abgelaufener Link aus der Konto-Mail wird erkannt", () => {
  assert.equal(
    isExpiredMailLink("#error=access_denied&error_code=otp_expired&error_description=x"),
    true,
  );
  assert.equal(isExpiredMailLink("#access_token=a&type=recovery"), false);
  assert.equal(isExpiredMailLink(""), false);
});

test("Meldungen rund um das neue Passwort sind deutsch", () => {
  for (const message of [
    "For security purposes, you can only request this after 42 seconds.",
    "New password should be different from the old password.",
    "Password is known to be weak and easy to guess, please choose a different one.",
    "Auth session missing!",
  ])
    assert.notEqual(translateError(message), message);
});
