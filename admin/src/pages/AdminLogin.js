import {createElement as h, useState, useEffect, useRef} from "react";
import OtpField from "../components/OtpField.js";

export default function AdminLogin() {
  const [mobile, setMobile] = useState("");
  const [challenge, setChallenge] = useState(null);
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [now, setNow] = useState(Date.now);
  const input = useRef(null);
  const remaining = challenge ? Math.max(0, Math.ceil((challenge.end - now)/1000)) : 0;

  useEffect(() => {
    if (!challenge || !remaining) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [challenge, remaining > 0]);

  useEffect(() => {
    if (challenge) input.current?.focus();
  }, [challenge]);

  function requestCode() {
    const time = Date.now();
    let code;
    do {
      code = String(Math.floor(100000 + Math.random()*900000));
    } while (code === challenge?.code);
    setNow(time);
    setChallenge({code, end:time + 120000});
    setOtp("");
    setError("");
  }

  function reset() {
    setChallenge(null);
    setError("");
    setOtp("");
  }

  function submit(event) {
    event.preventDefault();
    if (!challenge) {
      if (!/^[6-9][0-9]{9}$/.test(mobile)) return setError("Enter a valid 10-digit Indian mobile number.");
      return requestCode();
    }
    if (Date.now() >= challenge.end) return setError("OTP expired. Request a new code.");
    if (otp !== challenge.code) return setError("Incorrect OTP. Please try again.");
    reset();
    if (location.protocol === "file:") { location.hash = "dashboard"; location.reload(); }
    else location.assign("/dashboard");
  }

  const details = h("div", {className:"field"},
      h("label", {htmlFor:"mobile"}, "Mobile number"),
      h("div", {className:"control"},
        h("span", {className:"prefix"}, "+91"),
        h("input", {id:"mobile", type:"tel", autoComplete:"tel-national", required:true,
          placeholder:"Enter your mobile number", value:mobile, inputMode:"numeric",
          onChange:e => setMobile(e.target.value.replace(/\D/g,"").replace(/^91(?=\d{10}$)/,""))})));

  return h("section", null,
    h("img", {src:"assets/logo.png", alt:"Gameora – Discover. Book. Play."}),
    h("h1", null, challenge ? "Verify OTP" : "Admin login"),
    h("form", {onSubmit:submit, onInput:()=>setError("")},
      h("p", null, challenge ? "Enter the code for +91 " + mobile :
        "Login with your mobile number."),
      challenge ? h(OtpField, {challenge, remaining, input, otp, setOtp, reset, requestCode}) : details,
      error && h("div", {role:"alert"}, error),
      h("button", {className:"primary", disabled:!!challenge && !remaining},
        challenge ? "Verify OTP" : "Get OTP")));
}
