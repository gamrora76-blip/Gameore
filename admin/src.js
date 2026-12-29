import {createElement as h, useState, useEffect, useRef} from "react";
import {createRoot} from "react-dom/client";

function AdminPage({signup}) {
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [challenge, setChallenge] = useState(null);
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [profile, setProfile] = useState(null);
  const [busy, setBusy] = useState(true);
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

  async function loadProfile() {
    const response = await fetch('/api/admin/me');
    if (response.status === 401 || response.status === 403) return null;
    if (!response.ok) throw new Error('Admin service unavailable. Try again shortly.');
    return response.json();
  }

  useEffect(() => {
    loadProfile().then(setProfile).catch(() => setError('Unable to check your session.'))
      .finally(() => setBusy(false));
  }, []);

  async function request(action, body) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/admin/auth/' + action, {
        method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)
      });
      const result = response.status === 204 ? {} : await response.json();
      if (!response.ok) return setError(result.error);
      if (action === 'otp') {
        const time = Date.now();
        setNow(time);
        setChallenge({id:result.id, end:result.expires, resend:time + 30000});
        setOtp('');
      } else {
        reset();
        if (action === 'logout') {
          setProfile(null);
          setMobile('');
          setName('');
        } else {
          const user = await loadProfile();
          if (!user?.isAdmin) return setError('Admin access unavailable.');
          setProfile(user);
        }
      }
    } catch {
      setError('Could not reach the admin service. Try again.');
    } finally {
      setBusy(false);
    }
  }

  const requestCode = () => request('otp', {phone:mobile, name, signup});
  const cooldown = challenge ? Math.max(0, Math.ceil((challenge.resend - now)/1000)) : 0;

  function reset() {
    setChallenge(null);
    setError("");
    setOtp("");
  }

  function submit(event) {
    event.preventDefault();
    if (!challenge) {
      if (signup && !name.trim()) return setError("Enter your full name.");
      if (!/^[6-9][0-9]{9}$/.test(mobile)) return setError("Enter a valid 10-digit Indian mobile number.");
      return requestCode();
    }
    if (Date.now() >= challenge.end) return setError("OTP expired. Request a new code.");
    request('verify', {id:challenge.id, code:otp});
  }

  const details = [
    signup && h("div", {className:"field", key:"name"},
      h("label", {htmlFor:"fullName"}, "Full name"),
      h("div", {className:"control"},
        h("input", {id:"fullName", autoComplete:"name", required:true, disabled:busy, value:name,
          placeholder:"Enter your full name", onChange:e => setName(e.target.value)}))),
    h("div", {className:"field", key:"mobile"},
      h("label", {htmlFor:"mobile"}, "Mobile number"),
      h("div", {className:"control"},
        h("span", {className:"prefix"}, "+91"),
        h("input", {id:"mobile", type:"tel", autoComplete:"tel-national", required:true, disabled:busy,
          placeholder:"Enter your mobile number", value:mobile, inputMode:"numeric",
          onChange:e => setMobile(e.target.value.replace(/\D/g,"").replace(/^91(?=\d{10}$)/,""))})))
  ];

  const verification = challenge && h("div", {className:"field"},
    h("div", {className:"demo", role:"status"}, remaining
      ? "Check your SMS for the verification code."
      : "Code expired. Request another OTP."),
    h("label", {htmlFor:"otp"}, "One-time password"),
    h("div", {className:"control"},
      h("input", {id:"otp", ref:input, inputMode:"numeric", autoComplete:"one-time-code",
        required:true, disabled:busy, value:otp, pattern:"[0-9]{4,8}", placeholder:"Enter OTP",
        onChange:e => setOtp(e.target.value.replace(/\D/g,"").slice(0,8))})),
    h("div", {className:"actions"},
      h("button", {type:"button", onClick:reset, disabled:busy}, "Change number"),
      h("button", {type:"button", onClick:requestCode, disabled:busy || cooldown>0},
        cooldown>0 ? "Resend in " + cooldown + "s" : "Resend OTP")));

  return h("section", null,
    h("img", {src:"logo.png", alt:"Gameora – Discover. Book. Play."}),
    h("h1", null, profile ? "Admin signed in" : challenge ? "Verify OTP" : signup ? "Admin signup" : "Admin login"),
    profile ? h("div", {role:"status"},
      "Welcome, " + profile.name,
      error && h("div", {role:"alert"}, error),
      h("button", {className:"primary", disabled:busy, onClick:()=>request('logout', {})}, "Log out"))
    : h("form", {onSubmit:submit, onInput:()=>setError("")},
      h("p", null, challenge ? "Enter the code for +91 " + mobile :
        signup ? "Use your mobile number to register." : "Sign in with your mobile number."),
      challenge ? verification : details,
      error && h("div", {role:"alert"}, error),
      h("button", {className:"primary", disabled:busy || (!!challenge && !remaining)},
        busy ? "Please wait..." : challenge ? "Verify OTP" : "Get OTP")),
    !profile && h("footer", null, signup ? "Already have an account? " : "Don’t have an account? ",
      h("a", {href:signup ? "/admin/login" : "/admin/signup"},
        signup ? "Log in" : "Sign up")));
}
const signup = location.pathname.endsWith("/signup");
document.title = signup ? "Admin signup | Gameora" : "Admin login | Gameora";
createRoot(document.getElementById("root")).render(h(AdminPage, { signup }));

