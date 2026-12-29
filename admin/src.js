import {createElement as h, useState, useEffect, useRef} from "react";
import {createRoot} from "react-dom/client";

function AdminPage({signup}) {
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [challenge, setChallenge] = useState(null);
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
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
    setDone(false);
  }

  function submit(event) {
    event.preventDefault();
    if (!challenge) {
      if (signup && !name.trim()) return setError("Enter your full name.");
      if (!/^[6-9][0-9]{9}$/.test(mobile)) return setError("Enter a valid 10-digit Indian mobile number.");
      return requestCode();
    }
    if (Date.now() >= challenge.end) return setError("OTP expired. Request a new code.");
    if (otp !== challenge.code) return setError("Incorrect OTP. Please try again.");
    reset();
    setDone(true);
  }

  const details = [
    signup && h("div", {className:"field", key:"name"},
      h("label", {htmlFor:"fullName"}, "Full name"),
      h("div", {className:"control"},
        h("input", {id:"fullName", autoComplete:"name", required:true, value:name,
          placeholder:"Enter your full name", onChange:e => setName(e.target.value)}))),
    h("div", {className:"field", key:"mobile"},
      h("label", {htmlFor:"mobile"}, "Mobile number"),
      h("div", {className:"control"},
        h("span", {className:"prefix"}, "+91"),
        h("input", {id:"mobile", type:"tel", autoComplete:"tel-national", required:true,
          placeholder:"Enter your mobile number", value:mobile, inputMode:"numeric",
          onChange:e => setMobile(e.target.value.replace(/\D/g,"").replace(/^91(?=\d{10}$)/,""))})))
  ];

  const verification = challenge && h("div", {className:"field"},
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

  return h("section", null,
    h("img", {src:"logo.png", alt:"Gameora – Discover. Book. Play."}),
    h("h1", null, done ? "Demo OTP verified" : challenge ? "Verify OTP" : signup ? "Admin signup" : "Admin login"),
    done ? h("div", {role:"status"},
      signup ? "Preview only. No account was created." : "Preview only. You have not been signed in.",
      h("button", {className:"primary", onClick:reset}, "Start again"))
    : h("form", {onSubmit:submit, onInput:()=>setError("")},
      h("p", null, challenge ? "Enter the code for +91 " + mobile :
        signup ? "Use your mobile number to register." : "Sign in with your mobile number."),
      challenge ? verification : details,
      error && h("div", {role:"alert"}, error),
      h("button", {className:"primary", disabled:!!challenge && !remaining},
        challenge ? "Verify OTP" : "Get OTP")),
    h("footer", null, signup ? "Already have an account? " : "Don’t have an account? ",
      h("a", {href:localFile ? (signup ? "index.html" : "index.html?signup") : (signup ? "/login" : "/signup")},
        signup ? "Log in" : "Sign up")));
}
const localFile = location.protocol === "file:";
const signup = localFile ? location.search === "?signup" : location.pathname.replace(/\/$/, "") === "/signup";
document.title = signup ? "Admin signup | Gameora" : "Admin login | Gameora";
createRoot(document.getElementById("root")).render(h(AdminPage, { signup }));

