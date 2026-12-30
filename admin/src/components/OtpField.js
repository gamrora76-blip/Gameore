import {createElement as h} from "react";

export default function OtpField({busy, cooldown, remaining, input, otp, setOtp, reset, requestCode}) {
  return h("div", {className:"field"},
    h("div", {className:"demo", role:"status"}, remaining
      ? "Check your SMS for the code."
      : "Code expired. Request another OTP."),
    h("label", {htmlFor:"otp"}, "One-time password"),
    h("div", {className:"control"},
      h("input", {id:"otp", ref:input, inputMode:"numeric", autoComplete:"one-time-code",
        required:true, value:otp, pattern:"[0-9]{4,8}", placeholder:"Enter OTP",
        onChange:e => setOtp(e.target.value.replace(/\D/g,"").slice(0,8))})),
    h("div", {className:"actions"},
      h("button", {type:"button", disabled:busy, onClick:reset}, "Change number"),
      h("button", {type:"button", onClick:requestCode, disabled:busy || cooldown>0},
        cooldown ? "Resend in " + cooldown + "s" : "Resend OTP")));
}
