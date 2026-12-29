import {createElement as h} from "react";

export default function OtpField({challenge, remaining, input, otp, setOtp, reset, requestCode}) {
  return h("div", {className:"field"},
    h("div", {className:"demo", role:"status"}, remaining
      ? "Demo OTP: " + challenge.code + " · No SMS sent"
      : "Code expired. Request another OTP."),
    h("label", {htmlFor:"otp"}, "One-time password"),
    h("div", {className:"control"},
      h("input", {id:"otp", ref:input, inputMode:"numeric", autoComplete:"one-time-code",
        required:true, value:otp, placeholder:"Enter 6-digit OTP",
        onChange:e => setOtp(e.target.value.replace(/\D/g,"").slice(0,6))})),
    h("div", {className:"actions"},
      h("button", {type:"button", onClick:reset}, "Change number"),
      h("button", {type:"button", onClick:requestCode, disabled:remaining>90},
        remaining>90 ? "Resend in " + (remaining-90) + "s" : "Resend OTP")));
}
