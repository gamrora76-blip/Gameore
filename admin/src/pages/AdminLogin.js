import {api} from "../data.js";
﻿import {createElement as h, useState, useEffect, useRef} from "react";
import OtpField from "../components/OtpField.js";

export default function AdminLogin() {
  const signup = location.pathname === "/admin/signup";
  const [name,setName] = useState("");
  const [busy,setBusy] = useState(false);
  useEffect(() => {
    api("me").then(() => location.replace("/admin/dashboard")).catch(() => {});
  }, []);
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

  async function requestCode() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const {id, expires} = await api("auth/otp", {phone:mobile, signup, name});
      setNow(Date.now());
      setChallenge({id, end:expires, resend:Date.now()+30000});
      setOtp("");
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  function reset() {
    setChallenge(null);
    setError("");
    setOtp("");
  }

  async function submit(event) {
    event.preventDefault();
    if (!challenge) {
      if (!/^[6-9][0-9]{9}$/.test(mobile)) return setError("Enter a valid 10-digit Indian mobile number.");
      return requestCode();
    }
    if (Date.now() >= challenge.end) return setError("OTP expired. Request a new code.");
    if (busy) return;
    setBusy(true);
    try {
      await api("auth/verify", {id:challenge.id, code:otp});
      location.replace("/admin/dashboard");
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  const details = h("div", {className:"field"},
      h("label", {htmlFor:"mobile"}, "Mobile number"),
      h("div", {className:"control"},
        h("span", {className:"prefix"}, "+91"),
        h("input", {id:"mobile", type:"tel", autoComplete:"tel-national", required:true, disabled:busy,
          placeholder:"Enter your mobile number", value:mobile, inputMode:"numeric",
          onChange:e => setMobile(e.target.value.replace(/\D/g,"").replace(/^91(?=\d{10}$)/,""))})));

  return h("section", null,
    h("img", {src:"assets/logo.png", alt:"Gameora – Discover. Book. Play."}),
    h("h1", null, challenge ? "Verify OTP" : signup ? "Admin signup" : "Admin login"),
    h("form", {onSubmit:submit, onInput:()=>setError("")},
      h("p", null, challenge ? "Enter the code for +91 " + mobile :
        "Use an authorized admin number."),
      signup && !challenge && h("div",{className:"field"},
        h("label",{htmlFor:"name"},"Full name"),
        h("div",{className:"control"},h("input",{id:"name",value:name,required:true,maxLength:100,disabled:busy,onChange:e=>setName(e.target.value)}))),
      challenge ? h(OtpField, {busy, cooldown:Math.max(0,Math.ceil((challenge.resend-now)/1000)), remaining, input, otp, setOtp, reset, requestCode}) : details,
      error && h("div", {role:"alert"}, error),
      h("button", {className:"primary", disabled:busy || (!!challenge && !remaining)},
        busy ? "Please wait..." : challenge ? "Verify OTP" : "Get OTP")),
    h("footer",null,h("a",{href:signup ? "login" : "signup"},signup ? "Back to login" : "Register an authorized number")));
}
